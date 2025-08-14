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

class LinkItemDto {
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

class LinkUploadDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LinkItemDto)
  data: LinkItemDto[];

  @IsOptional()
  @IsString()
  description?: string;
}

export { LinkUploadDto, LinkItemDto };
