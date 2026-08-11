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
  Query,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { MapsService } from './maps.service';
import { CreateHiddenPointDto } from './dto/create-hidden-point.dto';
import { UpdateHiddenPointDto } from './dto/update-hidden-point.dto';
import { HiddenPointResponseDto } from './dto/hidden-point-response.dto';
import { ProviderMapResponseDto } from './dto/provider-map-response.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserType } from '../../entities/user.entity';

@ApiTags('Maps')
@Controller('maps')
export class MapsController {
  constructor(private readonly mapsService: MapsService) {}

  // ===== ROTAS PÚBLICAS =====

  @Get('providers')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar todos os provedores para mapa',
    description: 'Retorna lista otimizada de provedores com coordenadas para exibição no mapa'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de provedores para mapa',
    type: [ProviderMapResponseDto]
  })
  async getProvidersForMap() {
    return this.mapsService.getProvidersForMap();
  }

  @Get('providers/clusters')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obter clusters de provedores',
    description: 'Retorna dados agrupados de provedores para clustering no mapa'
  })
  @ApiQuery({
    name: 'zoom',
    required: false,
    description: 'Nível de zoom do mapa',
    type: Number
  })
  @ApiQuery({
    name: 'bounds',
    required: false,
    description: 'Limites do mapa (north,south,east,west)',
    type: String
  })
  async getProviderClusters(
    @Query('zoom') zoom?: number,
    @Query('bounds') bounds?: string
  ) {
    return this.mapsService.getProviderClusters(zoom, bounds);
  }

  @Get('providers/nearby')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Buscar provedores próximos',
    description: 'Retorna provedores próximos a uma coordenada específica'
  })
  @ApiQuery({
    name: 'lat',
    required: true,
    description: 'Latitude',
    type: Number
  })
  @ApiQuery({
    name: 'lng',
    required: true,
    description: 'Longitude',
    type: Number
  })
  @ApiQuery({
    name: 'radius',
    required: false,
    description: 'Raio de busca em km (padrão: 10)',
    type: Number
  })
  async getNearbyProviders(
    @Query('lat') lat: number,
    @Query('lng') lng: number,
    @Query('radius') radius?: number
  ) {
    return this.mapsService.getNearbyProviders(lat, lng, radius);
  }

  // ===== ROTAS PROTEGIDAS (SUPERADMIN) =====

  @Get('hidden-points')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar pontos ocultos',
    description: 'Lista todos os pontos ocultos do mapa (apenas superadmin)'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de pontos ocultos',
    type: [HiddenPointResponseDto]
  })
  async getHiddenPoints() {
    return this.mapsService.getHiddenPoints();
  }

  @Post('hidden-points')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Criar ponto oculto',
    description: 'Cria um novo ponto oculto no mapa (apenas superadmin)'
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Ponto oculto criado com sucesso',
    type: HiddenPointResponseDto
  })
  async createHiddenPoint(@Body() createHiddenPointDto: CreateHiddenPointDto) {
    return this.mapsService.createHiddenPoint(createHiddenPointDto);
  }

  @Get('hidden-points/:id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Buscar ponto oculto por ID',
    description: 'Retorna detalhes de um ponto oculto específico'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do ponto oculto',
    type: Number
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ponto oculto encontrado',
    type: HiddenPointResponseDto
  })
  async getHiddenPoint(@Param('id') id: string) {
    return this.mapsService.getHiddenPoint(+id);
  }

  @Patch('hidden-points/:id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Atualizar ponto oculto',
    description: 'Atualiza um ponto oculto existente'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do ponto oculto',
    type: Number
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ponto oculto atualizado com sucesso',
    type: HiddenPointResponseDto
  })
  async updateHiddenPoint(
    @Param('id') id: string,
    @Body() updateHiddenPointDto: UpdateHiddenPointDto
  ) {
    return this.mapsService.updateHiddenPoint(+id, updateHiddenPointDto);
  }

  @Delete('hidden-points/:id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Deletar ponto oculto',
    description: 'Remove um ponto oculto do mapa'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do ponto oculto',
    type: Number
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Ponto oculto deletado com sucesso'
  })
  async deleteHiddenPoint(@Param('id') id: string) {
    return this.mapsService.deleteHiddenPoint(+id);
  }

  // ===== ROTAS PARA PONTOS TURÍSTICOS E SERVIÇOS AUXILIARES =====

  @Get('tourist-points')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar pontos turísticos',
    description: 'Retorna lista de pontos turísticos para o mapa'
  })
  @ApiQuery({
    name: 'category',
    required: false,
    description: 'Categoria do ponto turístico',
    type: String
  })
  async getTouristPoints(@Query('category') category?: string) {
    return this.mapsService.getTouristPoints(category);
  }

  @Get('auxiliary-services')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar serviços auxiliares',
    description: 'Retorna lista de serviços auxiliares (hospitais, polícia, etc.)'
  })
  @ApiQuery({
    name: 'type',
    required: false,
    description: 'Tipo de serviço (hospital, police, pharmacy, etc.)',
    type: String
  })
  async getAuxiliaryServices(@Query('type') type?: string) {
    return this.mapsService.getAuxiliaryServices(type);
  }

  @Get('search')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Buscar pontos no mapa',
    description: 'Busca pontos por nome ou descrição'
  })
  @ApiQuery({
    name: 'q',
    required: true,
    description: 'Termo de busca',
    type: String
  })
  @ApiQuery({
    name: 'type',
    required: false,
    description: 'Tipo de ponto (provider, tourist, auxiliary)',
    type: String
  })
  async searchMapPoints(
    @Query('q') query: string,
    @Query('type') type?: string
  ) {
    return this.mapsService.searchMapPoints(query, type);
  }


}
