//---------------------------------------------------------------------------------------------------------------------

import type { APIResponse, APIResponseItem, ErrorItem } from '../types';
import type { UUID } from 'crypto';

import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ValidationService } from '../uploads/validation.service';
import { DatabaseService } from '../services/database.service';
import { UploadedFile } from '../entities/uploaded-file.entity';

//---------------------------------------------------------------------------------------------------------------------

interface LinkFileData {
  filename: string;
  size: number;
  mimetype: string;
  type: 'link';
  content: string;
  clientId: string;
  originalUrl: string;
}

@Injectable()
class LinkService {
  constructor(
    private readonly validationService: ValidationService,
    private readonly databaseService: DatabaseService,
  ) {}

  async downloadPdfFromLink(url: string): Promise<string | null> {
    try {
      const controller: AbortController = new AbortController();
      const timeoutId: NodeJS.Timeout = setTimeout(
        () => controller.abort(),
        30000,
      ); // 30 segundos timeout

      const response: Response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          Accept: 'application/pdf,application/octet-stream,*/*',
          'Accept-Encoding': 'gzip, deflate, br',
        },
        signal: controller.signal,
        redirect: 'follow',
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const arrayBuffer: ArrayBuffer = await response.arrayBuffer();
      const buffer: Buffer = Buffer.from(arrayBuffer);

      const contentString: string = buffer.toString(
        'utf8',
        0,
        Math.min(1000, buffer.length),
      );
      const htmlIndicators: string[] = [
        '<!DOCTYPE html>',
        '<html',
        '<head',
        '<body',
        '<title',
        '<meta',
      ];
      const isHtml: boolean = htmlIndicators.some(
        (indicator: string): boolean =>
          contentString.toLowerCase().includes(indicator.toLowerCase()),
      );

      if (isHtml) {
        return null;
      }

      const pdfHeader: string = buffer.toString('ascii', 0, 4);

      if (pdfHeader !== '%PDF') {
        return null;
      }

      const base64Content: string = buffer.toString('base64');

      return base64Content;
    } catch (error: unknown) {
      console.log(error);
      return null;
    }
  }

  async processLink(
    url: string,
    pdfBase64: string,
    clientId: string,
  ): Promise<{ url: string; isValid: boolean; uploadedAt: Date }> {
    try {
      const fileData: LinkFileData = {
        filename: `link_${Date.now()}`,
        size: Buffer.from(pdfBase64, 'base64').length,
        mimetype: 'application/pdf',
        type: 'link',
        content: pdfBase64,
        clientId,
        originalUrl: url,
      };

      const uploadedFile: UploadedFile =
        await this.databaseService.saveUploadedFile(fileData);

      return {
        url,
        isValid: this.validationService.validateLink(url),
        uploadedAt: uploadedFile.uploadedAt,
      };
    } catch (error: unknown) {
      console.log(error);
      throw new Error('Error processing link. Please try again.');
    }
  }

  async processLinkItems(
    items: { content: string; metadata?: any }[],
    clientId: string,
  ): Promise<APIResponse> {
    const results: APIResponseItem[] = [];
    const errors: ErrorItem[] = [];

    // Map para content ya procesados y sus IDs
    const contentMap: Map<string, string> = new Map<string, string>();

    for (const item of items) {
      const id: UUID = randomUUID();

      // Verificar si el content ya fue procesado
      if (contentMap.has(item.content)) {
        errors.push({
          content: item.content,
          description: 'duplicate item',
          type: 'duplicate',
        });
        continue;
      }

      // Validar que sea un link válido
      if (!this.validationService.validateLink(item.content)) {
        errors.push({
          content: item.content,
          description: 'Invalid link format provided',
          type: 'validation',
        });
        continue;
      }

      try {
        const pdfBase64: string | null = await this.downloadPdfFromLink(
          item.content,
        );

        if (!pdfBase64) {
          errors.push({
            content: item.content,
            description: 'Failed to download PDF from link',
            type: 'processing',
          });
          continue;
        }

        // Verificar si el PDF descargado ya existe en la DB
        const existingPdf: UploadedFile | null =
          await this.databaseService.findUploadedFileByContent(pdfBase64);

        if (existingPdf) {
          errors.push({
            content: item.content,
            description: 'PDF from this link already exists in database',
            type: 'duplicate',
          });
          continue;
        }

        // Si no hay duplicados, procesar y guardar el link
        const linkResult: { url: string; isValid: boolean; uploadedAt: Date } =
          await this.processLink(item.content, pdfBase64, clientId);

        // Agregar el content al map para evitar duplicados futuros
        contentMap.set(item.content, id);
        results.push({
          id,
          type: 'link',
          result: 'uploaded',
          content: item.content,
          metadata: {
            url: linkResult.url,
            mimetype: 'application/pdf', // Cambiado porque ahora guardamos el PDF
            uploadedAt: linkResult.uploadedAt,
          },
        });
      } catch (error: unknown) {
        // Error durante el procesamiento
        console.log(error);
        errors.push({
          content: item.content,
          description: 'Error processing link. Please try again.',
          type: 'processing',
        });
      }
    }

    const response: APIResponse = {
      results,
    };

    // Solo agregar el array errors si hay errores
    if (errors.length > 0) {
      response.errors = errors;
    }

    return response;
  }
}

export { LinkService };
