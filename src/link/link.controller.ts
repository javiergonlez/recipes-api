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
import type { Request } from 'express';
import { LinkService } from './link.service';
import { ValidationService } from '../uploads/validation.service';
import { TokenGuard } from '../uploads/guards/token.guard';
import { LinkUploadDto } from './link-upload.dto';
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

@Controller('api/link')
class LinkController {
  constructor(
    private readonly linkService: LinkService,
    private readonly validationService: ValidationService,
    private readonly databaseService: DatabaseService,
  ) {}

  @Post('')
  @HttpCode(HttpStatus.OK)
  @UseGuards(TokenGuard)
  async uploadLinks(
    @Body() uploadDto: LinkUploadDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<APIResponse> {
    this.validationService.validateRequest(uploadDto.data);

    return await this.linkService.processLinkItems(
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

    // Verificar que es un archivo de tipo link
    if (uploadedFile.type !== 'link') {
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

  @Post('generate-pdf')
  @UseGuards(TokenGuard)
  async generatePdfFromUrl(
    @Body() body: { url: string },
    @Req() request: AuthenticatedRequest,
  ): Promise<{ success: boolean; message: string; requiresBrowser?: boolean }> {
    try {
      const { url } = body;

      if (!url) {
        throw new Error('URL es requerida');
      }

      // Primero intentar descargar normalmente
      const pdfBase64 = await this.linkService.downloadPdfFromLink(url);

      if (pdfBase64) {
        // Si funciona normalmente, procesar y guardar
        await this.linkService.processLink(
          url,
          pdfBase64,
          request.tokenEntity.clientId,
        );
        return {
          success: true,
          message: 'PDF generado y guardado exitosamente',
        };
      }

      // Si no funciona, verificar si es una URL que podría generar PDF
      const urlLower = url.toLowerCase();
      const pdfKeywords = [
        'receta',
        'prescripcion',
        'pdf',
        'documento',
        'reporte',
        'factura',
      ];
      const hasPdfKeywords = pdfKeywords.some((keyword) =>
        urlLower.includes(keyword),
      );

      if (hasPdfKeywords) {
        return {
          success: false,
          message:
            'Esta URL requiere procesamiento especial con navegador para generar el PDF',
          requiresBrowser: true,
        };
      }

      return {
        success: false,
        message: 'No se pudo generar PDF desde esta URL',
      };
    } catch (error: unknown) {
      console.error('Error generando PDF:', error);
      return {
        success: false,
        message: `Error: ${String(error)}`,
      };
    }
  }
}

export { LinkController };
