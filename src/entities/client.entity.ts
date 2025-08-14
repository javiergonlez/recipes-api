//---------------------------------------------------------------------------------------------------------------------

import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  Index,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { UploadedFile } from './uploaded-file.entity';

//---------------------------------------------------------------------------------------------------------------------

@Entity({ name: 'clients' })
class Client {
  @PrimaryGeneratedColumn('uuid')
  @Index()
  id: string;

  @Column({ type: 'varchar', length: '100' })
  name: string;

  @Column({ type: 'varchar', length: '255', unique: true })
  @Index()
  email: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => UploadedFile, (uploadedFile) => uploadedFile.client)
  uploadedFiles: UploadedFile[];
}

export { Client };
