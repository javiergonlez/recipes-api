//---------------------------------------------------------------------------------------------------------------------

import type { APIResponse, APIResponseItem, ErrorItem } from '../types';
import type { UUID } from 'crypto';

import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DatabaseService } from '../services/database.service';
import { UploadedFile } from '../entities/uploaded-file.entity';
import { parseCuir, type Cuir } from './cuir.validator';
import { ConfigService } from '@nestjs/config';

//---------------------------------------------------------------------------------------------------------------------

@Injectable()
class CuirService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly configService: ConfigService,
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
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const arrayBuffer: ArrayBuffer = await response.arrayBuffer();
      const buffer: Buffer = Buffer.from(arrayBuffer);
      return buffer.toString('base64');
    } catch (error) {
      console.error('Error downloading PDF from link:', error);
      return null;
    }
  }

  async processCuir(
    cuir: string,
    clientId: string,
  ): Promise<{
    cuir: string;
    isValid: boolean;
    parsedCuir: Cuir;
    uploadedAt: Date;
  }> {
    try {
      console.log('Processing CUIR:', cuir);
      console.log('CUIR length:', cuir.length);

      const parsedCuir: Cuir = parseCuir(cuir);
      console.log('CUIR parsed successfully:', parsedCuir);

      const url: string = `${this.configService.get<string>('CUIR_API_URL')}?cuir=${cuir}`;

      // fetch(url, {
      //   method: 'POST',
      // })

      // fetch(url, {
      //   method: 'GET',
      // })

      console.log(url);

      const uploadedFile: UploadedFile =
        await this.databaseService.saveUploadedFile({
          filename: '',
          size: cuir.length,
          mimetype: 'text/plain',
          type: 'cuir',
          content: cuir,
          clientId,
        });

      console.log('File saved to database:', uploadedFile);

      return {
        cuir,
        isValid: true,
        parsedCuir,
        uploadedAt: uploadedFile.uploadedAt,
      };
    } catch (error: unknown) {
      console.error('Error in processCuir:', error);
      if (error instanceof Error) {
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
      throw new Error(
        `Error processing CUIR number: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }
  }

  async processCuirItems(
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

      try {
        // PRIMERO: Descargar el PDF del link y convertirlo a base64
        const pdfBase64 = await this.downloadPdfFromLink(item.content);

        if (pdfBase64) {
          // Verificar si el PDF descargado ya existe en la DB
          const existingPdf =
            await this.databaseService.findUploadedFileByContent(pdfBase64);

          if (existingPdf) {
            errors.push({
              content: item.content,
              description: 'PDF from this link already exists in database',
              type: 'duplicate',
            });
            continue;
          }
        }

        // Validar usando el validador específico de CUIR
        const cuirResult: {
          cuir: string;
          isValid: boolean;
          parsedCuir: Cuir;
          uploadedAt: Date;
        } = await this.processCuir(item.content, clientId);

        // Agregar el content al map para evitar duplicados futuros
        contentMap.set(item.content, id);
        results.push({
          id,
          type: 'cuir',
          result: 'uploaded',
          content: item.content,
          metadata: {
            cuir: cuirResult.cuir,
            mimetype: 'text/plain',
            uploadedAt: cuirResult.uploadedAt,
            parsedCuir: cuirResult.parsedCuir,
          },
        });
      } catch (error: unknown) {
        // Error durante el procesamiento o validación
        const errorMessage: string =
          error instanceof Error ? error.message : 'Processing failed';
        errors.push({
          content: item.content,
          description: `Error processing CUIR number: ${errorMessage}`,
          type: 'validation',
        });
        console.log(errorMessage);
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

export { CuirService };
