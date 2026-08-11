import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class UpdateAvatarDto {
  @ApiProperty({
    description: 'URL da imagem do avatar (base64 ou URL)',
    example: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...',
    required: true
  })
  @IsString()
  @IsNotEmpty()
  avatar: string;
}
