import { Controller, Get, Param, ParseIntPipe, Query, ParseEnumPipe, ValidationPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ActivityLogService } from './activity-log.service';
import { ActivityLog, ActivityActionType } from '../entities/activity-log.entity';
import { PaginationDto, PaginatedResponseDto } from '../common/dto/pagination.dto';

@Controller('activity-log')
export class ActivityLogController {
  constructor(private readonly activityLogService: ActivityLogService) {}

  @Get('user/:userId')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiQuery({ name: 'action_type', required: false, enum: ActivityActionType, description: 'Filtrar por tipo de atividade' })
  async findLogsByUserId(
    @Param('userId', ParseIntPipe) userId: number,
    @Query(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: false })) paginationDto: PaginationDto,
    @Query('action_type', new ParseEnumPipe(ActivityActionType, { optional: true })) actionType?: ActivityActionType,
  ): Promise<PaginatedResponseDto<ActivityLog>> {
    return this.activityLogService.findLogsByUserId(userId, paginationDto, actionType);
  }
}
