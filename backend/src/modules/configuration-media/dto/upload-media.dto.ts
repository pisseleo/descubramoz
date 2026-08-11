import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';

export class UploadMediaDto {
  @ApiProperty({
    description: 'ID da configuração',
    example: 1,
  })
  @IsNumber()
  @IsNotEmpty()
  @Type(() => Number)
  configuration_type_id: number;

  @ApiProperty({
    description: 'Arquivo de imagem',
    type: 'string',
    format: 'binary',
  })
  media: any;
}

