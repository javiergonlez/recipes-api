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

class CuirItemDto {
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

class CuirUploadDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CuirItemDto)
  data: CuirItemDto[];

  @IsOptional()
  @IsString()
  description?: string;
}

export { CuirUploadDto, CuirItemDto };
