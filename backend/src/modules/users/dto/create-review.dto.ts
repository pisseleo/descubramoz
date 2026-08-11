import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString, Min, Max, MinLength, MaxLength } from 'class-validator';

export class CreateUserReviewDto {
  @ApiProperty({
    description: 'ID do produto avaliado',
    example: 1,
    required: true
  })
  @IsNotEmpty()
  @IsNumber()
  produto_id: number;

  @ApiProperty({
    description: 'Título da avaliação',
    example: 'Excelente experiência!',
    required: true,
    minLength: 5,
    maxLength: 100
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(5)
  @MaxLength(100)
  title: string;

  @ApiProperty({
    description: 'Conteúdo da avaliação',
    example: 'Foi uma experiência incrível, super recomendo!',
    required: true,
    minLength: 10,
    maxLength: 1000
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  content: string;

  @ApiProperty({
    description: 'Nota da avaliação (1-5)',
    example: 5,
    required: true,
    minimum: 1,
    maximum: 5
  })
  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;
}
