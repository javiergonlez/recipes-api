//---------------------------------------------------------------------------------------------------------------------

import type { APIResponse } from '../types';

import {
  Controller,
  Post,
  UseGuards,
  HttpStatus,
  HttpCode,
  Body,
  Req,
} from '@nestjs/common';
import { CuirService } from './cuir.service';
import { ValidationService } from '../uploads/validation.service';
import { TokenGuard } from '../uploads/guards/token.guard';
import { CuirUploadDto } from './cuir-upload.dto';
import { Request } from 'express';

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
}

export { CuirController };
