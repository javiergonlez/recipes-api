//---------------------------------------------------------------------------------------------------------------------

import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  Index,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Client } from './client.entity';
import type { UploadType } from 'src/types';

//---------------------------------------------------------------------------------------------------------------------

interface UploadedFileMetadata {
  filename: string;
  size: number;
  mimetype: string;
  uploadedAt: Date;
}

@Entity({ name: 'uploaded_files' })
class UploadedFile {
  @PrimaryGeneratedColumn('uuid')
  @Index()
  id: string;

  @Column({ type: 'varchar', length: 100 })
  mimetype: string;

  @Column({ type: 'varchar', length: 50 })
  type: UploadType;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'text', nullable: true })
  originalUrl?: string; // Para guardar la URL original cuando se procesa un link

  @CreateDateColumn()
  @Index()
  uploadedAt: Date;

  @Column({ type: 'uuid', name: 'clientId' })
  @Index()
  clientId: string;

  @ManyToOne(() => Client, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'clientId', referencedColumnName: 'id' })
  client: Client;
}

export type { UploadedFileMetadata };

export { UploadedFile };
