import { ApiProperty } from '@nestjs/swagger';
import { MediaType, MediaEntityType } from '../../../entities/media.entity';
import {
  IsEnum,
  IsOptional,
  IsNumber,
  IsString,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';

export class CreateMediaDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Arquivo para upload',
  })
  file: any;

  @ApiProperty({ description: 'ID do produto', example: 1, required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  produto_id?: number;

  @ApiProperty({
    description: 'Tipo de entidade',
    enum: MediaEntityType,
    example: MediaEntityType.PRODUTO,
  })
  @IsEnum(MediaEntityType)
  entity_type: MediaEntityType;

  @ApiProperty({
    description: 'Tipo de media',
    enum: MediaType,
    example: MediaType.PHOTO,
  })
  @IsEnum(MediaType)
  media_type: MediaType;

  @ApiProperty({
    description: 'Se é a imagem principal',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  is_primary?: number;

  @ApiProperty({
    description: 'Legenda',
    example: 'Safari no Parque Kruger',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Max(255)
  caption?: string;

  @ApiProperty({
    description: 'Texto alternativo',
    example: 'Elefantes no safari',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Max(255)
  alt_text?: string;

  @ApiProperty({
    description: 'Ordem de exibição',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  display_order?: number;
}
