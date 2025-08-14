//---------------------------------------------------------------------------------------------------------------------

import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import {
  isAllowedFileType,
  MAX_FILE_SIZE,
} from '../../config/file-types.config';
import { Request } from 'express';

//---------------------------------------------------------------------------------------------------------------------

interface FileRequest extends Request {
  file?: Express.Multer.File;
}

@Injectable()
class FileValidationInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request: FileRequest = context.switchToHttp().getRequest();
    const file: Express.Multer.File | undefined = request.file;
    console.log(request);
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    // Verificar el tipo de archivo
    if (!isAllowedFileType(file.mimetype)) {
      throw new BadRequestException(
        `File type not allowed. Allowed types: ${Object.keys(isAllowedFileType).join(', ')}`,
      );
    }

    // Tamaño del archivo
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(
        `File too large. Maximum size: ${MAX_FILE_SIZE / (1024 * 1024)}MB`,
      );
    }

    return next.handle();
  }
}

export { FileValidationInterceptor };
