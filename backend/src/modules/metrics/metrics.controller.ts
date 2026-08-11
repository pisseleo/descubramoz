import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { MetricsService } from './metrics.service';

@ApiTags('metrics')
@Controller('metrics')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth('JWT-auth')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get('dashboard')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Dashboard geral de métricas',
    description: 'Retorna métricas consolidadas para o período especificado',
  })
  @ApiQuery({ name: 'start_date', required: false, example: '2024-01-01' })
  @ApiQuery({ name: 'end_date', required: false, example: '2024-12-31' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Métricas consolidadas do dashboard',
  })
  async getDashboard(
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : new Date(new Date().setDate(new Date().getDate() - 30));
    const end = endDate ? new Date(endDate) : new Date();

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Formato de data inválido. Use YYYY-MM-DD');
    }

    return await this.metricsService.getDashboardMetrics(start, end);
  }

  @Get('top-attractions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Top atrações mais populares',
    description: 'Retorna as atrações com mais interações (visualizações + reservas + favoritos)',
  })
  @ApiQuery({ name: 'start_date', required: false })
  @ApiQuery({ name: 'end_date', required: false })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista das atrações mais populares',
  })
  async getTopAttractions(
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
    @Query('limit') limit?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    const limitNum = limit ? parseInt(limit, 10) : 10;

    return await this.metricsService.getTopAttractions(start, end, limitNum);
  }

  @Get('bookings-by-period')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reservas por período',
    description: 'Retorna o número de reservas agrupadas por período (dia, semana ou mês)',
  })
  @ApiQuery({ name: 'start_date', required: true, example: '2024-01-01' })
  @ApiQuery({ name: 'end_date', required: true, example: '2024-12-31' })
  @ApiQuery({ name: 'group_by', required: false, enum: ['day', 'week', 'month'], example: 'day' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Reservas agrupadas por período',
  })
  async getBookingsByPeriod(
    @Query('start_date') startDate: string,
    @Query('end_date') endDate: string,
    @Query('group_by') groupBy?: 'day' | 'week' | 'month',
  ) {
    if (!startDate || !endDate) {
      throw new BadRequestException('start_date e end_date são obrigatórios');
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Formato de data inválido. Use YYYY-MM-DD');
    }

    return await this.metricsService.getBookingsByPeriod(start, end, groupBy || 'day');
  }

  @Get('satisfaction')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Satisfação dos usuários',
    description: 'Retorna a média de avaliações e estatísticas de satisfação',
  })
  @ApiQuery({ name: 'produto_id', required: false })
  @ApiQuery({ name: 'provider_id', required: false })
  @ApiQuery({ name: 'start_date', required: false })
  @ApiQuery({ name: 'end_date', required: false })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Métricas de satisfação',
  })
  async getSatisfaction(
    @Query('produto_id') produtoId?: string,
    @Query('provider_id') providerId?: string,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    const produto = produtoId ? parseInt(produtoId, 10) : undefined;
    const provider = providerId ? parseInt(providerId, 10) : undefined;

    return await this.metricsService.getUserSatisfaction(produto, provider, start, end);
  }

  @Get('conversion-rate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Taxa de conversão',
    description: 'Retorna a taxa de conversão de visualizações em reservas',
  })
  @ApiQuery({ name: 'produto_id', required: false })
  @ApiQuery({ name: 'provider_id', required: false })
  @ApiQuery({ name: 'start_date', required: false })
  @ApiQuery({ name: 'end_date', required: false })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Taxa de conversão por produto',
  })
  async getConversionRate(
    @Query('produto_id') produtoId?: string,
    @Query('provider_id') providerId?: string,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    const produto = produtoId ? parseInt(produtoId, 10) : undefined;
    const provider = providerId ? parseInt(providerId, 10) : undefined;

    return await this.metricsService.getConversionRate(produto, provider, start, end);
  }

  @Get('visits-by-location')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Visitas por local turístico',
    description: 'Retorna os locais com mais visualizações',
  })
  @ApiQuery({ name: 'start_date', required: false })
  @ApiQuery({ name: 'end_date', required: false })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Locais mais visitados',
  })
  async getVisitsByLocation(
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
    @Query('limit') limit?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    const limitNum = limit ? parseInt(limit, 10) : 10;

    return await this.metricsService.getVisitsByLocation(start, end, limitNum);
  }

  
}

