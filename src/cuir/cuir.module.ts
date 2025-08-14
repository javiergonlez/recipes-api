//---------------------------------------------------------------------------------------------------------------------

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CuirController } from './cuir.controller';
import { CuirService } from './cuir.service';
import { ValidationService } from '../uploads/validation.service';
import { TokenGuard } from '../uploads/guards/token.guard';
import { DatabaseService } from '../services/database.service';
import { Token } from '../entities/token.entity';
import { Client } from '../entities/client.entity';
import { UploadedFile } from '../entities/uploaded-file.entity';

//---------------------------------------------------------------------------------------------------------------------

@Module({
  imports: [TypeOrmModule.forFeature([Token, Client, UploadedFile])],
  controllers: [CuirController],
  providers: [CuirService, ValidationService, TokenGuard, DatabaseService],
  exports: [CuirService],
})
export class CuirModule {}
