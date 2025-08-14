//---------------------------------------------------------------------------------------------------------------------

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UploadedFile } from '../entities/uploaded-file.entity';
import { Client } from '../entities/client.entity';
import { Token } from '../entities/token.entity';
import type { UploadType } from 'src/types';

//---------------------------------------------------------------------------------------------------------------------

@Injectable()
class DatabaseService {
  constructor(
    @InjectRepository(UploadedFile)
    private readonly uploadedFileRepository: Repository<UploadedFile>,
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
    @InjectRepository(Token)
    private readonly tokenRepository: Repository<Token>,
  ) {}

  async saveUploadedFile(fileData: {
    filename: string;
    size: number;
    mimetype: string;
    type: UploadType;
    content: string;
    clientId: string;
    originalUrl?: string; // Campo opcional para la URL original
  }): Promise<UploadedFile> {
    const uploadedFile: UploadedFile = this.uploadedFileRepository.create({
      ...fileData,
      uploadedAt: new Date(),
    });

    return await this.uploadedFileRepository.save(uploadedFile);
  }

  async findTokenByValue(tokenValue: string): Promise<Token | null> {
    return await this.tokenRepository.findOne({
      where: { token: tokenValue },
      relations: ['client'],
    });
  }

  async findClientById(clientId: string): Promise<Client | null> {
    return await this.clientRepository.findOne({
      where: { id: clientId },
    });
  }

  async findUploadedFileById(id: string): Promise<UploadedFile | null> {
    return await this.uploadedFileRepository.findOne({
      where: { id },
      relations: ['client'],
    });
  }

  async findUploadedFileByContent(
    content: string,
  ): Promise<UploadedFile | null> {
    return await this.uploadedFileRepository.findOne({
      where: { content },
      relations: ['client'],
    });
  }

  async findUploadedFilesByClientId(clientId: string): Promise<UploadedFile[]> {
    return await this.uploadedFileRepository.find({
      where: { clientId },
      order: { uploadedAt: 'DESC' },
    });
  }
}
export { DatabaseService };
