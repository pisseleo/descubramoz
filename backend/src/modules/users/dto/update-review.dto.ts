import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, Min, Max, MinLength, MaxLength } from 'class-validator';

export class UpdateUserReviewDto {
  @ApiProperty({
    description: 'Título da avaliação',
    example: 'Excelente experiência!',
    required: false,
    minLength: 5,
    maxLength: 100
  })
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(100)
  title?: string;

  @ApiProperty({
    description: 'Conteúdo da avaliação',
    example: 'Foi uma experiência incrível, super recomendo!',
    required: false,
    minLength: 10,
    maxLength: 1000
  })
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  content?: string;

  @ApiProperty({
    description: 'Nota da avaliação (1-5)',
    example: 5,
    required: false,
    minimum: 1,
    maximum: 5
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  rating?: number;
}
