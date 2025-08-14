//---------------------------------------------------------------------------------------------------------------------

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PdfController } from './pdf.controller';
import { PdfService } from './pdf.service';
import { ValidationService } from '../uploads/validation.service';
import { TokenGuard } from '../uploads/guards/token.guard';
import { DatabaseService } from '../services/database.service';
import { Token } from '../entities/token.entity';
import { Client } from '../entities/client.entity';
import { UploadedFile } from '../entities/uploaded-file.entity';

//---------------------------------------------------------------------------------------------------------------------

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([Token, Client, UploadedFile]),
  ],
  controllers: [PdfController],
  providers: [PdfService, ValidationService, TokenGuard, DatabaseService],
  exports: [PdfService],
})
export class PdfModule {}
