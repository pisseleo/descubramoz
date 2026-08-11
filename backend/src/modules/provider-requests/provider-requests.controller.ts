import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { ProviderRequestsService } from './provider-requests.service';
import { CreateProviderRequestDto } from './dto/create-provider-request.dto';
import { UpdateProviderRequestDto } from './dto/update-provider-request.dto';
import { FilterProviderRequestDto } from './dto/filter-provider-request.dto';
import { ProviderRequestResponseDto, ProviderRequestStatisticsDto } from './dto/provider-request-response.dto';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserType } from '../../entities/user.entity';

@ApiTags('Provider Requests')
@Controller('provider-requests')
export class ProviderRequestsController {
  constructor(private readonly providerRequestsService: ProviderRequestsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar nova solicitação de provedor' })
  @ApiResponse({
    status: 201,
    description: 'Solicitação criada com sucesso',
    type: ProviderRequestResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Já existe uma solicitação com este email',
  })
  async create(@Body() createProviderRequestDto: CreateProviderRequestDto) {
    return await this.providerRequestsService.create(createProviderRequestDto);
  }

  @Get()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Listar solicitações de provedor (Admin)' })
  @ApiResponse({
    status: 200,
    description: 'Lista de solicitações retornada com sucesso',
    type: PaginatedResponseDto<ProviderRequestResponseDto>,
  })
  async findAll(@Query() filterDto: FilterProviderRequestDto) {
    return await this.providerRequestsService.findAll(filterDto);
  }

  @Get('statistics')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obter estatísticas das solicitações (Admin)' })
  @ApiResponse({
    status: 200,
    description: 'Estatísticas retornadas com sucesso',
    type: ProviderRequestStatisticsDto,
  })
  async getStatistics() {
    return await this.providerRequestsService.getStatistics();
  }

  @Get(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obter solicitação específica (Admin)' })
  @ApiResponse({
    status: 200,
    description: 'Solicitação retornada com sucesso',
    type: ProviderRequestResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Solicitação não encontrada',
  })
  async findOne(@Param('id') id: string) {
    return await this.providerRequestsService.findOne(+id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Atualizar solicitação de provedor (Admin)' })
  @ApiResponse({
    status: 200,
    description: 'Solicitação atualizada com sucesso',
    type: ProviderRequestResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Solicitação não encontrada',
  })
  async update(
    @Param('id') id: string,
    @Body() updateProviderRequestDto: UpdateProviderRequestDto,
    @Request() req,
  ) {
    // Adicionar o ID do usuário que está processando
    if (updateProviderRequestDto.status && !updateProviderRequestDto.processedBy) {
      updateProviderRequestDto.processedBy = req.user.id;
    }

    return await this.providerRequestsService.update(+id, updateProviderRequestDto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Deletar solicitação de provedor (Admin)' })
  @ApiResponse({
    status: 200,
    description: 'Solicitação deletada com sucesso',
  })
  @ApiResponse({
    status: 404,
    description: 'Solicitação não encontrada',
  })
  async remove(@Param('id') id: string) {
    await this.providerRequestsService.remove(+id);
    return { message: 'Solicitação deletada com sucesso' };
  }
}