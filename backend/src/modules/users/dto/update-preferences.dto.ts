import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsBoolean, IsArray, IsString, IsEnum } from 'class-validator';
import { PreferredLanguage } from '../../../entities/user.entity';

export class UpdatePreferencesDto {
  @ApiProperty({
    description: 'Idioma preferido',
    enum: PreferredLanguage,
    example: PreferredLanguage.PT,
    required: false
  })
  @IsOptional()
  @IsEnum(PreferredLanguage)
  preferred_language?: PreferredLanguage;

  @ApiProperty({
    description: 'Receber notificações por email',
    example: true,
    required: false
  })
  @IsOptional()
  @IsBoolean()
  email_notifications?: boolean;

  @ApiProperty({
    description: 'Receber notificações push',
    example: true,
    required: false
  })
  @IsOptional()
  @IsBoolean()
  push_notifications?: boolean;

  @ApiProperty({
    description: 'Receber notificações SMS',
    example: false,
    required: false
  })
  @IsOptional()
  @IsBoolean()
  sms_notifications?: boolean;

  @ApiProperty({
    description: 'Categorias de interesse',
    example: ['hospedagem', 'praias', 'cultura'],
    required: false
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  interested_categories?: string[];

  @ApiProperty({
    description: 'Preferência de preço (baixo, médio, alto)',
    example: 'médio',
    required: false
  })
  @IsOptional()
  @IsString()
  price_preference?: string;

  @ApiProperty({
    description: 'Preferência de tipo de viagem (aventura, relaxamento, cultural)',
    example: 'aventura',
    required: false
  })
  @IsOptional()
  @IsString()
  travel_style?: string;
}
