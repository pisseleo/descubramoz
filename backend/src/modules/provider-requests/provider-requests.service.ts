import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, Between } from 'typeorm';
import { ProviderRequest, ProviderRequestStatus } from '../../entities/provider-request.entity';
import { CreateProviderRequestDto } from './dto/create-provider-request.dto';
import { UpdateProviderRequestDto } from './dto/update-provider-request.dto';
import { FilterProviderRequestDto } from './dto/filter-provider-request.dto';

@Injectable()
export class ProviderRequestsService {
  constructor(
    @InjectRepository(ProviderRequest)
    private readonly providerRequestRepository: Repository<ProviderRequest>,
  ) {}

  async create(createProviderRequestDto: CreateProviderRequestDto): Promise<ProviderRequest> {
    // Verificar se já existe uma solicitação com o mesmo email
    const existingRequest = await this.providerRequestRepository.findOne({
      where: { email: createProviderRequestDto.email },
    });

    if (existingRequest) {
      throw new ConflictException('Já existe uma solicitação com este email');
    }

    const providerRequest = this.providerRequestRepository.create(createProviderRequestDto);
    return await this.providerRequestRepository.save(providerRequest);
  }

  async findAll(filterDto: FilterProviderRequestDto) {
    const {
      status,
      search,
      startDate,
      endDate,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = filterDto;

    const queryBuilder = this.providerRequestRepository.createQueryBuilder('request');

    // Filtros
    if (status) {
      queryBuilder.andWhere('request.status = :status', { status });
    }

    if (search) {
      queryBuilder.andWhere(
        '(request.fullName LIKE :search OR request.companyName LIKE :search OR request.email LIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (startDate && endDate) {
      queryBuilder.andWhere('request.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    } else if (startDate) {
      queryBuilder.andWhere('request.createdAt >= :startDate', { startDate });
    } else if (endDate) {
      queryBuilder.andWhere('request.createdAt <= :endDate', { endDate });
    }

    // Ordenação
    queryBuilder.orderBy(`request.${sortBy}`, sortOrder);

    // Paginação
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [requests, total] = await queryBuilder.getManyAndCount();

    return {
      data: requests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number): Promise<ProviderRequest> {
    const providerRequest = await this.providerRequestRepository.findOne({
      where: { id },
    });

    if (!providerRequest) {
      throw new NotFoundException('Solicitação não encontrada');
    }

    return providerRequest;
  }

  async update(
    id: number,
    updateProviderRequestDto: UpdateProviderRequestDto,
  ): Promise<ProviderRequest> {
    const providerRequest = await this.findOne(id);

    if (
      updateProviderRequestDto.status &&
      updateProviderRequestDto.status !== ProviderRequestStatus.PENDING &&
      !providerRequest.processedAt
    ) {
      updateProviderRequestDto['processedAt'] = new Date();
    }

    Object.assign(providerRequest, updateProviderRequestDto);
    return await this.providerRequestRepository.save(providerRequest);
  }

  async remove(id: number): Promise<void> {
    const providerRequest = await this.findOne(id);
    await this.providerRequestRepository.remove(providerRequest);
  }

  async getStatistics() {
    const total = await this.providerRequestRepository.count();
    const pending = await this.providerRequestRepository.count({
      where: { status: ProviderRequestStatus.PENDING },
    });
    const approved = await this.providerRequestRepository.count({
      where: { status: ProviderRequestStatus.APPROVED },
    });
    const rejected = await this.providerRequestRepository.count({
      where: { status: ProviderRequestStatus.REJECTED },
    });

    return {
      total,
      pending,
      approved,
      rejected,
    };
  }
}