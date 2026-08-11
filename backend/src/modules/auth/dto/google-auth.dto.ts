import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class GoogleAuthDto {
  @ApiProperty({
    description: 'Authorization code received from Google OAuth',
    example: '4/0AX4XfWjYZ1234567890abcdefghijklmnopqrstuvwxyz',
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: 'Redirect URI used to obtain the authorization code (must match one of the allowed URIs)',
    example: 'http://localhost:3000/auth/callback',
    required: false,
  })
  @IsString()
  @IsOptional()
  redirect_uri?: string;
}