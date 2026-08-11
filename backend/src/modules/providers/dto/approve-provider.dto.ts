import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export enum ApproveStatus {
  REJECTED = 'Rejected',
  APPROVED = 'Approved',
}

export class ApproveProviderDto {
  @ApiProperty({
    description: 'Novo estado do provider',
    enum: ApproveStatus,
    example: ApproveStatus.APPROVED,
  })
  @IsEnum(ApproveStatus)
  status: ApproveStatus;

  @ApiProperty({
    description: 'Notas do administrador sobre a aprovação/rejeição',
    example: 'Documentação verificada e aprovada',
    required: false,
  })
  @IsOptional()
  @IsString()
  admin_notes?: string;
}
