import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog, ActivityActionType } from '../entities/activity-log.entity';
import { PaginationDto, PaginatedResponseDto, PaginationInfoDto } from '../common/dto/pagination.dto';

@Injectable()
export class ActivityLogService {
  constructor(
    @InjectRepository(ActivityLog)
    private activityLogRepository: Repository<ActivityLog>,
  ) {}

  async createLog(
    userId: number,
    actionType: ActivityActionType,
    details?: object,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<ActivityLog> {
    const activityLog = this.activityLogRepository.create({
      user_id: userId,
      action_type: actionType,
      details,
      ip_address: ipAddress,
      user_agent: userAgent,
    });
    return this.activityLogRepository.save(activityLog);
  }

  async findLogsByUserId(
    userId: number,
    paginationDto: PaginationDto,
    actionType?: ActivityActionType,
  ): Promise<PaginatedResponseDto<ActivityLog>> {
    const page = paginationDto.page ?? 1;
    const limit = paginationDto.limit ?? 10;
    const skip = (page - 1) * limit;
  
    const where: any = { user_id: userId };
    if (actionType) {
      where.action_type = actionType;
    }
  
    const [logs, total] = await this.activityLogRepository.findAndCount({
      where,
      order: { created_at: 'DESC' },
      skip: skip,
      take: limit,
    });
  
    const paginationInfo: PaginationInfoDto = {
      total: total,
      page: page,
      limit: limit,
      totalPages: Math.ceil(total / limit),
      hasPrevious: page > 1,
      hasNext: page * limit < total,
    };
  
    return new PaginatedResponseDto(logs, paginationInfo);
  }
}
