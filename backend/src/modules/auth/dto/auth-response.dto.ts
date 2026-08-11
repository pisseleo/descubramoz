import { ApiProperty } from '@nestjs/swagger';
import { User } from '../../../entities/user.entity';
import { ProviderStatus } from '../../../entities/provider.entity';

export class RoleInfo {
  @ApiProperty({ description: 'Role ID' })
  id: number;

  @ApiProperty({ description: 'Role type' })
  type: string;

  @ApiProperty({ description: 'Role designation' })
  designation: string;
}

export class PermissionInfo {
  @ApiProperty({ description: 'Permission ID' })
  id: number;

  @ApiProperty({ description: 'Permission name' })
  name: string;

  @ApiProperty({ description: 'Permission description', required: false })
  description?: string;

  @ApiProperty({ description: 'Role ID that grants this permission' })
  role_id: number;
}

export class ProviderInfo {
  @ApiProperty({ description: 'Provider ID' })
  id: number;

  @ApiProperty({ description: 'Company name' })
  company_name: string;

  @ApiProperty({ description: 'Provider description', required: false })
  description?: string;

  @ApiProperty({ description: 'Provider address', required: false })
  address?: string;

  @ApiProperty({ description: 'Company phone', required: false })
  company_phone?: string;

  @ApiProperty({ description: 'Company email', required: false })
  company_email?: string;

  @ApiProperty({ description: 'Provider website', required: false })
  website?: string;

  @ApiProperty({ description: 'Provider logo', required: false })
  logo?: string;

  @ApiProperty({ description: 'Provider verification status' })
  is_verified: boolean;

  @ApiProperty({ description: 'Provider status', enum: ProviderStatus })
  status: ProviderStatus;

  @ApiProperty({ description: 'User role in the provider' })
  role: string;
}

export class AuthResponse {
  @ApiProperty({
    description: 'User information (without sensitive data)',
  })
  user: Omit<User, 'password' | 'refresh_token' | 'reset_password_token'>;

  @ApiProperty({
    description: 'Provider information (only for provider users)',
    required: false,
  })
  provider_info?: ProviderInfo;

  @ApiProperty({
    description: 'Whether the user has an associated provider',
    example: false,
    required: false,
  })
  has_provider_associated?: boolean;

  @ApiProperty({
    description: 'User roles',
    type: [RoleInfo],
    required: false,
  })
  roles?: RoleInfo[];

  @ApiProperty({
    description: 'User permissions based on roles',
    type: [PermissionInfo],
    required: false,
  })
  permissions?: PermissionInfo[];

  @ApiProperty({
    description: 'JWT access token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  access_token: string;

  @ApiProperty({
    description: 'JWT refresh token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  refresh_token: string;
}
