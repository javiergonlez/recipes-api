//---------------------------------------------------------------------------------------------------------------------

import type {
  UploadResult,
  LinkResult,
  CuirResult,
  APIResponse,
  APIResponseItem,
  UploadItem,
  ValidationResult,
  ErrorItem,
  UploadType,
} from '../types';
import type { FileTypeResult } from 'file-type';
import type { UUID } from 'crypto';

import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { fileTypeFromBuffer } from 'file-type';
import { ValidationService } from './validation.service';
import { DatabaseService } from '../services/database.service';
import { UploadedFile } from 'src/entities/uploaded-file.entity';
import { base64UrlSafeToBuffer } from '../utils/base64.utils';

//---------------------------------------------------------------------------------------------------------------------

interface FileData {
  filename: string;
  size: number;
  mimetype: string;
  type: UploadType;
  content: string;
  clientId: string;
}

@Injectable()
class UploadsService {
  constructor(
    private readonly validationService: ValidationService,
    private readonly databaseService: DatabaseService,
  ) {}

  async uploadPdfFromBase64(
    content: string,
    clientId: string,
  ): Promise<UploadResult> {
    try {
      const uniqueId: UUID = randomUUID();
      const uniqueName: string = `${uniqueId}.pdf`;

      // Decode base64
      const buffer: Buffer = base64UrlSafeToBuffer(content);

      // Detectar MIME type del buffer
      const fileType: FileTypeResult | undefined =
        await fileTypeFromBuffer(buffer);
      const mimetype: string = fileType?.mime || 'application/pdf';

      // Guardar en base de datos
      const fileData: FileData = {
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
    } catch {
      throw new Error('Error uploading PDF. Please try again.');
    }
  }

  async processLink(url: string, clientId: string): Promise<LinkResult> {
    try {
      const fileData: FileData = {
        filename: '',
        size: 0,
        mimetype: 'text/url',
        type: 'link',
        content: url,
        clientId,
      };

      const uploadedFile: UploadedFile =
        await this.databaseService.saveUploadedFile(fileData);

      return {
        url,
        isValid: this.validationService.validateLink(url),
        uploadedAt: uploadedFile.uploadedAt,
      };
    } catch {
      throw new Error('Error processing link. Please try again.');
    }
  }

  async processNumber(number: string, clientId: string): Promise<CuirResult> {
    try {
      const uploadedFile: UploadedFile =
        await this.databaseService.saveUploadedFile({
          filename: '',
          size: number.length,
          mimetype: 'text/plain',
          type: 'cuir',
          content: number,
          clientId,
        });

      return {
        cuir: number,
        isValid: this.validationService.validateNumber(number),
        uploadedAt: uploadedFile.uploadedAt,
      };
    } catch {
      throw new Error('Error processing CUIR number. Please try again.');
    }
  }

  processUploadItems(items: UploadItem[]): APIResponse {
    const results: APIResponseItem[] = [];
    const errors: ErrorItem[] = [];

    // Map para content ya procesados y sus IDs
    const contentMap: Map<string, string> = new Map<string, string>();

    for (const item of items) {
      // Verificar si el content ya fue procesado - TODO: esto obviamente hay que hacerlo con la DB tambien
      if (contentMap.has(item.content)) {
        errors.push({
          content: item.content,
          description: 'duplicate item',
          type: 'duplicate',
        });
        continue;
      }

      // Validar el item individualmente
      const validation: ValidationResult =
        this.validationService.validateItem(item);

      if (!validation.isValid) {
        // Item invalid, agregar a errores
        errors.push({
          content: item.content,
          description: validation.error || 'validation failed',
          type: 'validation',
        });
        continue;
      }

      try {
        errors.push({
          content: item.content,
          description:
            'This service is deprecated. Use specific endpoint services instead.',
          type: 'processing',
        });
      } catch {
        // Error durante el procesamiento
        errors.push({
          content: item.content,
          description: 'Error processing item. Please try again.',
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

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  uploadFiles(_files: Express.Multer.File[]): void {
    // Método para subir archivos - parámetro no utilizado
  }
}

export { UploadsService };
