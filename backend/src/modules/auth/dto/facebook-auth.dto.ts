import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class FacebookAuthDto {
  @ApiProperty({
    description: 'Authorization code received from Facebook OAuth',
    example: 'AQBhAGVsbG8gd29ybGQhIVRoaXMgaXMgYSBzYW1wbGUgRmFjZWJvb2sgYXV0aG9yaXphdGlvbiBjb2Rl',
  })
  @IsString()
  @IsNotEmpty()
  code: string;
}