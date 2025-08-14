//---------------------------------------------------------------------------------------------------------------------

import type { UploadType } from 'src/types';

import {
  IsArray,
  IsOptional,
  IsString,
  ValidateNested,
  IsNotEmpty,
  IsObject,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';

//---------------------------------------------------------------------------------------------------------------------

class MetadataDto {
  @IsString()
  @IsNotEmpty()
  createdAt: string;
}

class UploadItemDto {
  @IsIn(['pdf', 'link', 'number'])
  @IsNotEmpty()
  type: UploadType;

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsObject()
  @ValidateNested()
  @Type(() => MetadataDto)
  metadata: MetadataDto;

  @IsOptional()
  @IsString()
  description?: string;
}

class UploadFileDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UploadItemDto)
  data: UploadItemDto[];

  @IsOptional()
  @IsString()
  description?: string;
}

export { UploadFileDto, UploadItemDto, MetadataDto };
