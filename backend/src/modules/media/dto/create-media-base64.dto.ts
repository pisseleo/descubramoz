import { ApiProperty } from '@nestjs/swagger';
import { MediaType, MediaEntityType } from '../../../entities/media.entity';
import {
  IsEnum,
  IsOptional,
  IsNumber,
  IsString,
  Min,
  Max,
  IsNotEmpty,
  Validate,
  MaxLength,
} from 'class-validator';

// Função para validar tamanho das imagens base64
function validateImageSize(value: string): boolean {
  if (!value) return true;

  // Remover o prefixo data:image/...;base64,
  const base64Data = value.replace(/^data:image\/[a-z]+;base64,/, '');

  // Calcular tamanho aproximado em bytes
  const sizeInBytes = Math.ceil((base64Data.length * 3) / 4);
  const maxSizeInBytes = 5 * 1024 * 1024; // 5MB por imagem

  return sizeInBytes <= maxSizeInBytes;
}

export class CreateMediaBase64Dto {
  @ApiProperty({
    description: 'Dados da imagem em Base64',
    example: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD...',
  })
  @IsNotEmpty({ message: 'Dados Base64 são obrigatórios' })
  @IsString()
  @Validate((value: string) => validateImageSize(value), {
    message: 'Imagem muito grande. Máximo 5MB por imagem.',
  })
  base64_data: string;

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
  @MaxLength(255, { message: 'Legenda não pode ter mais de 255 caracteres' })
  caption?: string;

  @ApiProperty({
    description: 'Texto alternativo',
    example: 'Elefantes no safari',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Texto alternativo não pode ter mais de 255 caracteres' })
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