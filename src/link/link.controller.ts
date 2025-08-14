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
import { LinkService } from './link.service';
import { ValidationService } from '../uploads/validation.service';
import { TokenGuard } from '../uploads/guards/token.guard';
import { LinkUploadDto } from './link-upload.dto';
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

@Controller('api/link')
class LinkController {
  constructor(
    private readonly linkService: LinkService,
    private readonly validationService: ValidationService,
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
}

export { LinkController };
