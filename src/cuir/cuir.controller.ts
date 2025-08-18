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
import { CuirService } from './cuir.service';
import { ValidationService } from '../uploads/validation.service';
import { TokenGuard } from '../uploads/guards/token.guard';
import { CuirUploadDto } from './cuir-upload.dto';
import { Request } from 'express';
import { DatabaseService } from '../services/database.service';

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

@Controller('api/cuir')
class CuirController {
  constructor(
    private readonly cuirService: CuirService,
    private readonly validationService: ValidationService,
    private readonly databaseService: DatabaseService,
  ) {}

  @Post('')
  @HttpCode(HttpStatus.OK)
  @UseGuards(TokenGuard)
  async uploadCuirs(
    @Body() uploadDto: CuirUploadDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<APIResponse> {
    // Solo validar que haya al menos un item
    this.validationService.validateRequest(uploadDto.data);

    // Procesar todos los items individualmente
    return await this.cuirService.processCuirItems(
      uploadDto.data,
      request.tokenEntity.clientId,
    );
  }

  @Get(':id/download')
  @UseGuards(TokenGuard)
  async downloadCuir(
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

    // Verificar que es un archivo de tipo cuir
    if (uploadedFile.type !== 'cuir') {
      throw new NotFoundException('Tipo de archivo no válido');
    }

    try {
      // Para CUIR, el contenido es texto plano, no PDF
      const content = uploadedFile.content;

      // Configurar headers de respuesta
      res.set({
        'Content-Type': 'text/plain',
        'Content-Disposition': `attachment; filename="cuir-${id}.txt"`,
        'Content-Length': content.length,
      });

      // Enviar el contenido
      res.send(content);
    } catch (error) {
      console.error('Error al procesar CUIR:', error);
      throw new NotFoundException('Error al procesar el archivo');
    }
  }
}

export { CuirController };
