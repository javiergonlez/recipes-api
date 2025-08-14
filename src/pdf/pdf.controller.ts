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
import { PdfService } from './pdf.service';
import { ValidationService } from '../uploads/validation.service';
import { TokenGuard } from '../uploads/guards/token.guard';
import { PdfUploadDto } from './pdf-upload.dto';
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

@Controller('api/pdf')
class PdfController {
  constructor(
    private readonly pdfService: PdfService,
    private readonly validationService: ValidationService,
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
}

export { PdfController };
