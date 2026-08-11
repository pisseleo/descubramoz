import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
  Put,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ConfigurationsService } from './configurations.service';
import { CreateConfigurationDto } from './dto/create-configuration.dto';
import { UpdateConfigurationDto } from './dto/update-configuration.dto';
import { ConfigurationResponseDto } from './dto/configuration-response.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../../entities/user.entity';

@ApiTags('Configurations')
@Controller('configurations')
export class ConfigurationsController {
  constructor(private readonly configurationsService: ConfigurationsService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar uma nova configuração (requer autenticação)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Configuração criada com sucesso',
    type: ConfigurationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Configuração com este tipo já existe',
  })
  create(
    @Body() createConfigurationDto: CreateConfigurationDto,
    @GetUser() user: User,
  ) {
    return this.configurationsService.create(createConfigurationDto, user?.id);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Listar todas as configurações (público)',
    description: 'Rota pública. Use na primeira carga do site.'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de configurações',
    type: [ConfigurationResponseDto],
  })
  findAll() {
    return this.configurationsService.findAll();
  }

  @Get('metadata/last-updated')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Obter última data de atualização (público)',
    description: 'Rota pública. Use para verificar se precisa atualizar o cache. Super leve (~100 bytes).'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Última data de atualização',
    schema: {
      type: 'object',
      properties: {
        last_updated: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-21T13:30:00.000Z'
        },
        total_configs: {
          type: 'number',
          example: 24
        }
      }
    }
  })
  getLastUpdated() {
    return this.configurationsService.getLastUpdated();
  }

  @Get('metadata/summary')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Obter resumo (metadata) de todas as configurações (público)',
    description: 'Rota pública. Retorna apenas configuration_type e updated_at. Leve e rápido para comparação.'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Metadata de todas as configurações',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          configuration_type: {
            type: 'string',
            example: 'homepage_slides'
          },
          updated_at: {
            type: 'string',
            format: 'date-time',
            example: '2025-11-21T13:30:00.000Z'
          }
        }
      }
    }
  })
  getMetadata() {
    return this.configurationsService.getMetadata();
  }

  @Get('type/:type')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Buscar configuração por tipo (público)',
    description: 'Rota pública. Use para buscar uma configuração específica.'
  })
  @ApiParam({
    name: 'type',
    description: 'Tipo da configuração',
    example: 'site_title',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configuração encontrada',
    type: ConfigurationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Configuração não encontrada',
  })
  findByType(@Param('type') type: string) {
    return this.configurationsService.findByType(type);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Buscar configuração por ID (público)',
    description: 'Rota pública.'
  })
  @ApiParam({ name: 'id', description: 'ID da configuração', type: 'number' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configuração encontrada',
    type: ConfigurationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Configuração não encontrada',
  })
  findOne(@Param('id') id: string) {
    return this.configurationsService.findOne(+id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Atualizar configuração por ID (requer autenticação)' })
  @ApiParam({ name: 'id', description: 'ID da configuração', type: 'number' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configuração atualizada com sucesso',
    type: ConfigurationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Configuração não encontrada',
  })
  update(
    @Param('id') id: string,
    @Body() updateConfigurationDto: UpdateConfigurationDto,
    @GetUser() user: User,
  ) {
    return this.configurationsService.update(
      +id,
      updateConfigurationDto,
      user?.id,
    );
  }

  @Patch('type/:type')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Atualizar configuração por tipo (requer autenticação)',
    description: 'Retorna 404 se a configuração não existir. Use PUT para criar/atualizar.'
  })
  @ApiParam({
    name: 'type',
    description: 'Tipo da configuração',
    example: 'site_title',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configuração atualizada com sucesso',
    type: ConfigurationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Configuração não encontrada',
  })
  updateByType(
    @Param('type') type: string,
    @Body() updateConfigurationDto: UpdateConfigurationDto,
    @GetUser() user: User,
  ) {
    return this.configurationsService.updateByType(
      type,
      updateConfigurationDto,
      user?.id,
    );
  }

  @Put('type/:type')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Criar ou atualizar configuração por tipo (requer autenticação)',
    description: 'Cria a configuração se não existir, ou atualiza se já existir'
  })
  @ApiParam({
    name: 'type',
    description: 'Tipo da configuração',
    example: 'homepage_slides',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configuração criada/atualizada com sucesso',
    type: ConfigurationResponseDto,
  })
  upsertByType(
    @Param('type') type: string,
    @Body() updateConfigurationDto: UpdateConfigurationDto,
    @GetUser() user: User,
  ) {
    return this.configurationsService.upsertByType(
      type,
      updateConfigurationDto,
      user?.id,
    );
  }

  @Put(':id/enable')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ativar configuração (requer autenticação)' })
  @ApiParam({ name: 'id', description: 'ID da configuração', type: 'number' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configuração ativada com sucesso',
    type: ConfigurationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Configuração não encontrada',
  })
  enable(@Param('id') id: string, @GetUser() user: User) {
    return this.configurationsService.enable(+id, user?.id);
  }

  @Put(':id/disable')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Desativar configuração (requer autenticação)' })
  @ApiParam({ name: 'id', description: 'ID da configuração', type: 'number' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Configuração desativada com sucesso',
    type: ConfigurationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Configuração não encontrada',
  })
  disable(@Param('id') id: string, @GetUser() user: User) {
    return this.configurationsService.disable(+id, user?.id);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar configuração (requer autenticação)' })
  @ApiParam({ name: 'id', description: 'ID da configuração', type: 'number' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Configuração deletada com sucesso',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Configuração não encontrada',
  })
  remove(@Param('id') id: string) {
    return this.configurationsService.remove(+id);
  }
}

