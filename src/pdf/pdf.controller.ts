//---------------------------------------------------------------------------------------------------------------------

import type { APIResponse } from '../types';

import {
  Controller,
  Post,
  Get,
  UseGuards,
  HttpStatus,
  HttpCode,
  Body,
  Req,
  Param,
  Res,
  NotFoundException,
} from '@nestjs/common';
import type { Response } from 'express';
import { PdfService } from './pdf.service';
import { ValidationService } from '../uploads/validation.service';
import { TokenGuard } from '../uploads/guards/token.guard';
import { PdfUploadDto } from './pdf-upload.dto';
import { Request } from 'express';
import { DatabaseService } from '../services/database.service';
import { base64UrlSafeToBuffer } from '../utils/base64.utils';

//---------------------------------------------------------------------------------------------------------------------

interface AuthenticatedRequest extends Request {
  tokenEntity: {
    id: string;
    token: string;
    clientId: string;
    client: {
      id: string;
      name: string;
      email: string;
    };
  };
}

@Controller('api/pdf')
class PdfController {
  constructor(
    private readonly pdfService: PdfService,
    private readonly validationService: ValidationService,
    private readonly databaseService: DatabaseService,
  ) {}

  @Post('')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(TokenGuard)
  async uploadPdfs(
    @Body() uploadDto: PdfUploadDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<APIResponse> {
    this.validationService.validateRequest(uploadDto.data);

    return await this.pdfService.processPdfItems(
      uploadDto.data,
      request.tokenEntity.clientId,
    );
  }

  @Get(':id/download')
  @UseGuards(TokenGuard)
  async downloadPdf(
    @Param('id') id: string,
    @Res() res: Response,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    // Buscar el archivo en la base de datos
    const uploadedFile = await this.databaseService.findUploadedFileById(id);

    if (!uploadedFile) {
      throw new NotFoundException('Archivo no encontrado');
    }

    // Verificar que el archivo pertenece al cliente autenticado
    if (uploadedFile.clientId !== request.tokenEntity.clientId) {
      throw new NotFoundException('Acceso denegado');
    }

    // Verificar que es un archivo de tipo pdf
    if (uploadedFile.type !== 'pdf') {
      throw new NotFoundException('Tipo de archivo no válido');
    }

    try {
      // Decodificar el contenido base64 URL-safe
      const pdfBuffer = base64UrlSafeToBuffer(uploadedFile.content);

      // Configurar headers de respuesta
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="document-${id}.pdf"`,
        'Content-Length': pdfBuffer.length,
      });

      // Enviar el PDF
      res.send(pdfBuffer);
    } catch (error) {
      console.error('Error al decodificar PDF:', error);
      throw new NotFoundException('Error al procesar el archivo');
    }
  }
}

export { PdfController };
