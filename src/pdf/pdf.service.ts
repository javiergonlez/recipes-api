//---------------------------------------------------------------------------------------------------------------------

import type {
  UploadResult,
  APIResponse,
  APIResponseItem,
  ErrorItem,
} from '../types';
import type { UUID } from 'crypto';

import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { fileTypeFromBuffer } from 'file-type';
import { ValidationService } from '../uploads/validation.service';
import { DatabaseService } from '../services/database.service';
import { UploadedFile } from '../entities/uploaded-file.entity';

//---------------------------------------------------------------------------------------------------------------------

interface PdfFileData {
  filename: string;
  size: number;
  mimetype: string;
  type: 'pdf';
  content: string;
  clientId: string;
}

@Injectable()
class PdfService {
  constructor(
    private readonly validationService: ValidationService,
    private readonly databaseService: DatabaseService,
  ) {}

  async uploadPdfFromBase64(
    content: string,
    clientId: string,
  ): Promise<UploadResult> {
    try {
      const randomID: UUID = randomUUID();
      const uniqueName: string = randomID;

      const buffer: Buffer = Buffer.from(content, 'base64');
      const fileType = await fileTypeFromBuffer(buffer);
      const mimetype: string = fileType?.mime || 'application/pdf';

      const fileData: PdfFileData = {
        filename: uniqueName,
        size: buffer.length,
        mimetype,
        type: 'pdf',
        content,
        clientId,
      };

      const uploadedFile: UploadedFile =
        await this.databaseService.saveUploadedFile(fileData);

      return {
        id: uploadedFile.id,
        filename: uniqueName,
        mimetype,
        uploadedAt: uploadedFile.uploadedAt,
      };
    } catch (error: unknown) {
      console.log(error);
      throw new Error('Error uploading PDF. Please try again.');
    }
  }

  async processPdfItems(
    items: { content: string; metadata?: any }[],
    clientId: string,
  ): Promise<APIResponse> {
    const results: APIResponseItem[] = [];
    const errors: ErrorItem[] = [];

    // Map para content ya procesados y sus IDs
    const contentMap: Map<string, string> = new Map<string, string>();

    for (const item of items) {
      if (contentMap.has(item.content)) {
        errors.push({
          content: item.content,
          description: 'item duplicated',
          type: 'duplicate',
        });
        continue;
      }

      // Validar que sea un PDF válido
      if (!this.validationService.validatePdfContent(item.content)) {
        errors.push({
          content: item.content,
          description: 'Invalid PDF content provided',
          type: 'validation',
        });
        continue;
      }

      // Verificar si el content ya fue procesado en la DB
      const uploadedFile: UploadedFile | null =
        await this.databaseService.findUploadedFileByContent(item.content);

      try {
        console.log('---------------------------------------------');
        if (uploadedFile) {
          console.log('COINCIDENCIA EN LA DB');
          console.log(uploadedFile);
          errors.push({
            content: item.content,
            description: 'PDF already exists in database',
            type: 'duplicate',
          });
        } else {
          console.log('x NO ESTA EN LA DB');
          const newPdf: UploadResult = await this.uploadPdfFromBase64(
            item.content,
            clientId,
          );
          results.push({
            id: newPdf.id,
            result: 'uploaded',
            content: item.content,
            type: 'pdf',
            metadata: {
              filename: newPdf.filename,
              mimetype: newPdf.mimetype,
              uploadedAt: newPdf.uploadedAt,
            },
          });
        }
      } catch (error: unknown) {
        // Error durante el procesamiento
        const errorMessage: string =
          error instanceof Error ? error.message : 'Processing failed';
        errors.push({
          content: item.content,
          description: 'Error processing PDF. Please try again.',
          type: 'processing',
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

export { PdfService };
