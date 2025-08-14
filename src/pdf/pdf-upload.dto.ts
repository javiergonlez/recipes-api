//---------------------------------------------------------------------------------------------------------------------

import {
  IsString,
  IsNotEmpty,
  IsArray,
  ValidateNested,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';

//---------------------------------------------------------------------------------------------------------------------

class PdfItemDto {
  @IsString()
  @IsNotEmpty()
  content: string;

  @IsOptional()
  metadata?: {
    createdAt?: string;
  };

  @IsOptional()
  @IsString()
  description?: string;
}

class PdfUploadDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PdfItemDto)
  data: PdfItemDto[];

  @IsOptional()
  @IsString()
  description?: string;
}

export { PdfUploadDto, PdfItemDto };
