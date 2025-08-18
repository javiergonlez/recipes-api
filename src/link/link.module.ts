//---------------------------------------------------------------------------------------------------------------------

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LinkController } from './link.controller';
import { LinkService } from './link.service';
import { ValidationService } from '../uploads/validation.service';
import { TokenGuard } from '../uploads/guards/token.guard';
import { DatabaseService } from '../services/database.service';
import { BrowserService } from '../services/browser.service';
import { Token } from '../entities/token.entity';
import { Client } from '../entities/client.entity';
import { UploadedFile } from '../entities/uploaded-file.entity';

//---------------------------------------------------------------------------------------------------------------------

@Module({
  imports: [TypeOrmModule.forFeature([Token, Client, UploadedFile])],
  controllers: [LinkController],
  providers: [
    LinkService,
    ValidationService,
    TokenGuard,
    DatabaseService,
    BrowserService,
  ],
  exports: [LinkService],
})
export class LinkModule {}
