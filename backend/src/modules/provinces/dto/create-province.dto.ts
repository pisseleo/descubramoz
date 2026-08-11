import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, IsOptional, IsBoolean, Min, Length, Validate } from 'class-validator';

export class CreateProvinceDto {
  @ApiProperty({ description: 'ID do país', example: 1 })
  @IsNumber()
  @Min(1)
  country_id: number;

  @ApiProperty({ description: 'Nome da província', example: 'Maputo' })
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({
    description: 'Imagem da província em Base64. O backend fará upload e armazenará o caminho/URL.',
    example: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD...',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Validate((value: string) => {
    if (!value) return true;
    const base64Data = value.replace(/^data:image\/[a-z]+;base64,/, '');
    const sizeInBytes = Math.ceil((base64Data.length * 3) / 4);
    const maxSizeInBytes = 5 * 1024 * 1024;
    return sizeInBytes <= maxSizeInBytes;
  }, { message: 'Imagem muito grande. Máximo 5MB.' })
  image?: string;

  @ApiProperty({
    description: 'Se a província está ativa',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
