import { ApiProperty } from '@nestjs/swagger';

export class AccessRequestsStatsDto {
	@ApiProperty({ description: 'Total de solicitações' })
	total: number;

	@ApiProperty({ description: 'Total de solicitações pendentes' })
	pending: number;

	@ApiProperty({ description: 'Total de solicitações aprovadas' })
	approved: number;

	@ApiProperty({ description: 'Total de solicitações rejeitadas' })
	rejected: number;

	@ApiProperty({ description: 'Total de solicitações canceladas' })
	cancelled: number;
}
