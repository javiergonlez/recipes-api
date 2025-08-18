//---------------------------------------------------------------------------------------------------------------------

import { Injectable, Logger } from '@nestjs/common';
import puppeteer, { Browser, ElementHandle, Page } from 'puppeteer';

//---------------------------------------------------------------------------------------------------------------------

@Injectable()
class BrowserService {
  private readonly logger = new Logger(BrowserService.name);
  private browser: Browser | null = null;

  async initializeBrowser(): Promise<void> {
    try {
      if (!this.browser) {
        this.browser = await puppeteer.launch({
          headless: true,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu',
            '--disable-background-timer-init',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
          ],
        });

        this.logger.log('Navegador inicializado');
      }
    } catch (error) {
      this.logger.error('Error:', error);
      throw error;
    }
  }

  async generatePdfFromUrl(url: string): Promise<Buffer | null> {
    let page: Page | null = null;

    try {
      if (!this.browser) {
        await this.initializeBrowser();
      }

      this.logger.log(`Abriendo URL: ${url}`);

      page = await this.browser!.newPage();

      await page.setViewport({ width: 1200, height: 800 });
      await page.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      );

      await page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: 30000,
      });

      this.logger.log('Cargando contenido...');

      // Esperar a que se cargue JavaScript y Angular/Ionic
      await new Promise((resolve) => setTimeout(resolve, 5000));

      const isAngularApp = await page.evaluate(() => {
        return (
          document.querySelector('app-root') !== null ||
          document.querySelector('[ng-version]') !== null ||
          document.querySelector('ion-app') !== null
        );
      });

      if (isAngularApp) {
        this.logger.log('Aplicación Angular/Ionic detectada...');

        // Esperar a que Angular se hidrate completamente
        await page.waitForFunction(
          () => {
            return (
              document.body.classList.contains('hydrated') ||
              document.querySelector('ion-content') !== null ||
              document.querySelector('[ng-version]') !== null
            );
          },
          { timeout: 15000 },
        );

        this.logger.log('Aplicacion cargada');

        // Esperar un poco más para que se cargue todo el contenido
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }

      // Verificar si hay indicadores de que es una página de receta/prescripción
      const hasPdfIndicators = await page.evaluate(() => {
        const bodyText = document.body.innerText.toLowerCase();
        const keywords = [
          'receta',
          'prescripcion',
          'medicamento',
          'farmacia',
          'doctor',
          'paciente',
          'valium',
          'diazepam',
        ];
        return keywords.some((keyword) => bodyText.includes(keyword));
      });

      if (hasPdfIndicators) {
        this.logger.log('Receta detectada, buscando boton...');

        // Buscar y hacer click en el botón de PDF
        try {
          // Buscar diferentes tipos de botones de PDF
          const pdfButtonSelectors: string[] = [
            'ion-fab-button ion-icon[name="pdf-file"]',
            'ion-fab-button ion-icon[name="document"]',
            'ion-fab-button ion-icon[name="download"]',
            'ion-button[color="light"] ion-icon[name="pdf-file"]',
            'ion-button ion-icon[name="pdf-file"]',
            'button ion-icon[name="pdf-file"]',
            'button:contains("PDF")',
            'a:contains("PDF")',
            '[data-testid*="pdf"]',
            '[aria-label*="pdf"]',
          ];

          let pdfButtonFound: boolean = false;
          let selectedSelector: string = '';

          for (const selector of pdfButtonSelectors) {
            try {
              const button: ElementHandle<Element> | null =
                await page.$(selector);
              if (button) {
                pdfButtonFound = true;
                selectedSelector = selector;
                break;
              }
            } catch {
              // Continuar con el siguiente selector
            }
          }

          if (!pdfButtonFound) {
            // Buscar botones por texto o atributos
            const buttonByText: Element | undefined = await page.evaluate(
              () => {
                const buttons: Element[] = Array.from(
                  document.querySelectorAll('button, ion-button, a'),
                );
                return buttons.find((btn: Element) => {
                  const text: string = btn.textContent?.toLowerCase() || '';
                  const ariaLabel: string | null =
                    btn.getAttribute('aria-label')?.toLowerCase() || '';
                  return (
                    text.includes('pdf') ||
                    ariaLabel.includes('pdf') ||
                    text.includes('descargar') ||
                    ariaLabel.includes('descargar')
                  );
                });
              },
            );

            if (buttonByText) {
              pdfButtonFound = true;
              selectedSelector = 'button-by-text';
            }
          }

          if (pdfButtonFound) {
            this.logger.log(`Boton de PDF encontrado... ${selectedSelector}`);

            if (selectedSelector === 'button-by-text') {
              // Hacer click en el botón encontrado por texto
              await page.evaluate(() => {
                const buttons: Element[] = Array.from(
                  document.querySelectorAll('button, ion-button, a'),
                );
                const pdfButton = buttons.find((btn) => {
                  const text: string = btn.textContent?.toLowerCase() || '';
                  const ariaLabel: string =
                    btn.getAttribute('aria-label')?.toLowerCase() || '';
                  return (
                    text.includes('pdf') ||
                    ariaLabel.includes('pdf') ||
                    text.includes('descargar') ||
                    ariaLabel.includes('descargar')
                  );
                });
                if (pdfButton) {
                  (pdfButton as HTMLElement).click();
                }
              });
            } else {
              await page.click(selectedSelector);
            }

            this.logger.log('Esperando a que se genere el PDF...');

            await new Promise((resolve) => setTimeout(resolve, 8000));

            const pages = await this.browser!.pages();

            if (pages.length > 1) {
              // Nueva pestaña abierta
              this.logger.log('Nueva pestana, verificando contenido...');
              const newPage = pages[pages.length - 1];

              if (newPage) {
                // Esperar a que se cargue
                await new Promise((resolve) => setTimeout(resolve, 3000));

                // Verificar si es un PDF
                const contentType = await newPage.evaluate(() => {
                  const meta = document.querySelector(
                    'meta[http-equiv="Content-Type"]',
                  );
                  return meta ? meta.getAttribute('content') : null;
                });

                if (contentType && contentType.includes('application/pdf')) {
                  this.logger.log(
                    'PDF detectado en nueva pestaña, descargando...',
                  );
                  const pdfBuffer = await newPage.pdf({
                    format: 'A4',
                    printBackground: true,
                    margin: {
                      top: '20px',
                      right: '20px',
                      bottom: '20px',
                      left: '20px',
                    },
                    timeout: 30000,
                  });
                  await newPage.close();
                  return Buffer.from(pdfBuffer);
                }

                await newPage.close();
              }
            }

            const downloadLink: string | null = await page.evaluate(() => {
              const links: HTMLAnchorElement[] = Array.from(
                document.querySelectorAll('a'),
              );
              const pdfLink: HTMLAnchorElement | undefined = links.find(
                (link: HTMLAnchorElement) =>
                  link.href.includes('pdf') ||
                  link.href.includes('blob') ||
                  link.download,
              );
              return pdfLink ? pdfLink.href : null;
            });

            if (downloadLink) {
              // Navegar al enlace de descarga
              await page.goto(downloadLink, {
                waitUntil: 'networkidle2',
                timeout: 15000,
              });

              // Verificar si es un PDF
              const pdfHeader: string = await page.evaluate(() => {
                const text: string = document.body.innerText;
                return text.substring(0, 4);
              });

              if (pdfHeader === '%PDF') {
                const pdfBuffer = await page.pdf({
                  format: 'A4',
                  printBackground: true,
                  margin: {
                    top: '20px',
                    right: '20px',
                    bottom: '20px',
                    left: '20px',
                  },
                  timeout: 30000,
                });
                return Buffer.from(pdfBuffer);
              }
            }
          }
        } catch (clickError) {
          this.logger.warn(clickError);
        }
      }

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20px',
          right: '20px',
          bottom: '20px',
          left: '20px',
        },
        timeout: 30000,
      });

      return Buffer.from(pdfBuffer);
    } catch (error) {
      this.logger.error(error);
      return null;
    } finally {
      if (page) {
        try {
          await page.close();
        } catch (closeError) {
          this.logger.warn(closeError);
        }
      }
    }
  }

  async closeBrowser(): Promise<void> {
    if (this.browser) {
      try {
        await this.browser.close();
        this.browser = null;
      } catch (error) {
        this.logger.error(error);
      }
    }
  }

  isBrowserAvailable(): boolean {
    return this.browser !== null;
  }
}

export { BrowserService };
