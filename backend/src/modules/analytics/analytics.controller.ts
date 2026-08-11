import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserType } from '../../entities/user.entity';
import { AnalyticsService } from './analytics.service';
import { AnalyticsPeriodDto, AnalyticsPeriod } from './dto/analytics-period.dto';
import { ViewsAnalyticsResponseDto } from './dto/views-analytics.dto';
import { BookingsAnalyticsResponseDto } from './dto/bookings-analytics.dto';
import { RevenueAnalyticsResponseDto } from './dto/revenue-analytics.dto';
import { ReviewsAnalyticsResponseDto } from './dto/reviews-analytics.dto';
import { GeneralMetricsResponseDto } from './dto/general-metrics.dto';
import { UpdateCommissionDto } from './dto/update-commission.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../../entities/user.entity';

@ApiTags('Analytics')
@Controller('analytics')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserType.ADMIN, UserType.SUPERADMIN)
@ApiBearerAuth('JWT-auth')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('views')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obter analytics de visualizações',
    description: 'Retorna dados detalhados sobre visualizações de produtos no período especificado',
  })
  @ApiQuery({ name: 'period', enum: AnalyticsPeriod, description: 'Período de análise' })
  @ApiQuery({ name: 'start_date', required: false, description: 'Data de início (se period = custom)' })
  @ApiQuery({ name: 'end_date', required: false, description: 'Data de fim (se period = custom)' })
  @ApiResponse({ status: HttpStatus.OK, type: ViewsAnalyticsResponseDto })
  async getViewsAnalytics(@Query() periodDto: AnalyticsPeriodDto): Promise<ViewsAnalyticsResponseDto> {
    return this.analyticsService.getViewsAnalytics(periodDto);
  }

  @Get('bookings')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obter analytics de reservas',
    description: 'Retorna dados detalhados sobre reservas no período especificado',
  })
  @ApiQuery({ name: 'period', enum: AnalyticsPeriod, description: 'Período de análise' })
  @ApiQuery({ name: 'start_date', required: false, description: 'Data de início (se period = custom)' })
  @ApiQuery({ name: 'end_date', required: false, description: 'Data de fim (se period = custom)' })
  @ApiResponse({ status: HttpStatus.OK, type: BookingsAnalyticsResponseDto })
  async getBookingsAnalytics(@Query() periodDto: AnalyticsPeriodDto): Promise<BookingsAnalyticsResponseDto> {
    return this.analyticsService.getBookingsAnalytics(periodDto);
  }

  @Get('revenue')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obter analytics de receita e comissões',
    description: 'Retorna dados detalhados sobre receita e comissões no período especificado',
  })
  @ApiQuery({ name: 'period', enum: AnalyticsPeriod, description: 'Período de análise' })
  @ApiQuery({ name: 'start_date', required: false, description: 'Data de início (se period = custom)' })
  @ApiQuery({ name: 'end_date', required: false, description: 'Data de fim (se period = custom)' })
  @ApiResponse({ status: HttpStatus.OK, type: RevenueAnalyticsResponseDto })
  async getRevenueAnalytics(@Query() periodDto: AnalyticsPeriodDto): Promise<RevenueAnalyticsResponseDto> {
    return this.analyticsService.getRevenueAnalytics(periodDto);
  }

  @Get('reviews')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obter analytics de avaliações',
    description: 'Retorna dados detalhados sobre avaliações no período especificado',
  })
  @ApiQuery({ name: 'period', enum: AnalyticsPeriod, description: 'Período de análise' })
  @ApiQuery({ name: 'start_date', required: false, description: 'Data de início (se period = custom)' })
  @ApiQuery({ name: 'end_date', required: false, description: 'Data de fim (se period = custom)' })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewsAnalyticsResponseDto })
  async getReviewsAnalytics(@Query() periodDto: AnalyticsPeriodDto): Promise<ReviewsAnalyticsResponseDto> {
    return this.analyticsService.getReviewsAnalytics(periodDto);
  }

  @Get('general')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obter métricas gerais',
    description: 'Retorna métricas gerais: taxa de conversão, visitas totais, fontes de tráfego, taxa de rejeição e experiência do usuário',
  })
  @ApiQuery({ name: 'period', enum: AnalyticsPeriod, description: 'Período de análise' })
  @ApiQuery({ name: 'start_date', required: false, description: 'Data de início (se period = custom)' })
  @ApiQuery({ name: 'end_date', required: false, description: 'Data de fim (se period = custom)' })
  @ApiResponse({ status: HttpStatus.OK, type: GeneralMetricsResponseDto })
  async getGeneralMetrics(@Query() periodDto: AnalyticsPeriodDto): Promise<GeneralMetricsResponseDto> {
    return this.analyticsService.getGeneralMetrics(periodDto);
  }

  @Patch('providers/:providerId/commission')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Atualizar taxa de comissão de um provedor',
    description: 'Define a taxa de comissão (em percentagem) a ser aplicada sobre as reservas de um provedor',
  })
  @ApiParam({ name: 'providerId', description: 'ID do provedor' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Taxa de comissão atualizada com sucesso' })
  async updateProviderCommission(
    @Param('providerId') providerId: string,
    @Body() dto: UpdateCommissionDto,
    @GetUser() user: User,
  ) {
    return this.analyticsService.updateProviderCommission(+providerId, dto, user.id);
  }

  @Get('providers/:providerId/commission')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obter taxa de comissão atual de um provedor',
    description: 'Retorna a taxa de comissão ativa de um provedor',
  })
  @ApiParam({ name: 'providerId', description: 'ID do provedor' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Taxa de comissão do provedor' })
  async getProviderCommission(@Param('providerId') providerId: string) {
    return this.analyticsService.getProviderCommission(+providerId);
  }


}

