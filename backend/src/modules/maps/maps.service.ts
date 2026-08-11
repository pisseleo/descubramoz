import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { HiddenPoint, HiddenPointType, HiddenPointReason } from '../../entities/hidden-point.entity';
import { Provider } from '../../entities/provider.entity';
import { Produtos } from '../../entities/produto.entity';
import { CreateHiddenPointDto } from './dto/create-hidden-point.dto';
import { UpdateHiddenPointDto } from './dto/update-hidden-point.dto';
import { HiddenPointResponseDto } from './dto/hidden-point-response.dto';
import { ProviderMapResponseDto } from './dto/provider-map-response.dto';

export interface TouristPoint {
  id: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  category: string;
  type: 'tourist_point';
  address: string;
}

export interface AuxiliaryServicePoint {
  id: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  type: string;
  address: string;
}

export type MapSearchResult =
  | (ProviderMapResponseDto & { search_type: 'provider'; distance?: number })
  | (TouristPoint & { search_type: 'tourist' })
  | (AuxiliaryServicePoint & { search_type: 'auxiliary' });

export interface MapClusterPoint {
  id: number;
  type: 'point';
  coordinates: [number, number];
  properties: {
    id: number;
    name: string;
    type: 'provider';
  };
}

export interface MapCluster {
  id: string;
  type: 'cluster';
  coordinates: [number, number];
  properties: {
    point_count: number;
    points: ProviderMapResponseDto[];
  };
}

@Injectable()
export class MapsService {
  constructor(
    @InjectRepository(HiddenPoint)
    private hiddenPointRepository: Repository<HiddenPoint>,
    @InjectRepository(Provider)
    private providerRepository: Repository<Provider>,
    @InjectRepository(Produtos)
    private produtoRepository: Repository<Produtos>,
  ) {}

  // ===== ROTAS PÚBLICAS =====

  async getProvidersForMap(): Promise<ProviderMapResponseDto[]> {
    const providers = await this.providerRepository
      .createQueryBuilder('provider')
      .select([
        'provider.id as provider_id',
        'provider.company_name as provider_company_name',
        'provider.latitude as provider_latitude',
        'provider.longitude as provider_longitude',
        'provider.address as provider_address',
        'provider.is_verified as provider_is_verified',
        'provider.created_at as provider_created_at',
      ])
      .where('provider.is_verified = :isVerified', { isVerified: true })
      .andWhere('provider.deleted_at IS NULL')
      .getRawMany();

    // Filtrar pontos ocultos
    const hiddenPoints = await this.getHiddenPointsCoordinates();
    const hiddenCoordinates = new Set(
      hiddenPoints.map(point => `${point.latitude},${point.longitude}`)
    );

    return providers
      .filter(provider => {
        // Só filtrar por pontos ocultos se tiver coordenadas
        if (!provider.provider_latitude || !provider.provider_longitude) {
          return true; // Incluir provedores sem coordenadas
        }
        const coordinate = `${provider.provider_latitude},${provider.provider_longitude}`;
        return !hiddenCoordinates.has(coordinate);
      })
      .map(provider => ({
        id: provider.provider_id,
        company_name: provider.provider_company_name,
        type: 'provider',
        latitude: provider.provider_latitude || 0, // Default para 0 se não tiver coordenadas
        longitude: provider.provider_longitude || 0, // Default para 0 se não tiver coordenadas
        address: provider.provider_address,
        city: null, // Não temos relação com city
        district: null, // Não temos relação com district
        is_active: provider.provider_is_verified === 1,
        is_approved: provider.provider_is_verified === 1,
        created_at: provider.provider_created_at,
      }));
  }

  async getProviderClusters(
    zoom?: number,
    bounds?: string,
  ): Promise<{
    clusters: Array<MapCluster | MapClusterPoint>;
    total: number;
    bounds?: { north: number; south: number; east: number; west: number };
  }> {
    const providers = await this.getProvidersForMap();
    
    if (!bounds) {
      return {
        clusters: providers.map(provider => ({
          id: provider.id,
          type: 'point',
          coordinates: [provider.longitude, provider.latitude],
          properties: {
            id: provider.id,
            name: provider.company_name,
            type: 'provider',
          },
        })),
        total: providers.length,
      };
    }

    // Implementar clustering baseado no zoom e bounds
    const [north, south, east, west] = bounds.split(',').map(Number);
    
    const filteredProviders = providers.filter(provider => 
      provider.latitude >= south &&
      provider.latitude <= north &&
      provider.longitude >= west &&
      provider.longitude <= east
    );

    // Clustering simples baseado no zoom
    const clusterRadius = zoom ? Math.max(0.01, 0.1 / Math.pow(2, zoom - 10)) : 0.01;
    const clusters = this.createClusters(filteredProviders, clusterRadius);

    return {
      clusters,
      total: filteredProviders.length,
      bounds: { north, south, east, west },
    };
  }

  async getNearbyProviders(
    lat: number,
    lng: number,
    radius: number = 10,
  ): Promise<Array<ProviderMapResponseDto & { distance: number }>> {
    const providers = await this.getProvidersForMap();
    
    return providers
      .map(provider => ({
        ...provider,
        distance: this.calculateDistance(lat, lng, provider.latitude, provider.longitude),
      }))
      .filter(provider => provider.distance <= radius)
      .sort((a, b) => a.distance - b.distance);
  }

  async getHiddenPoints(): Promise<HiddenPointResponseDto[]> {
    const hiddenPoints = await this.hiddenPointRepository.find({
      where: { deleted_at: IsNull() },
      order: { created_at: 'DESC' },
    });

    return hiddenPoints.map(point => this.mapToHiddenPointResponse(point));
  }

  async createHiddenPoint(createHiddenPointDto: CreateHiddenPointDto): Promise<HiddenPointResponseDto> {
    const hiddenPoint = this.hiddenPointRepository.create({
      ...createHiddenPointDto,
      is_active: createHiddenPointDto.is_active ?? true,
    });

    const savedPoint = await this.hiddenPointRepository.save(hiddenPoint);
    return this.mapToHiddenPointResponse(savedPoint);
  }

  async getHiddenPoint(id: number): Promise<HiddenPointResponseDto> {
    const hiddenPoint = await this.hiddenPointRepository.findOne({
      where: { id, deleted_at: IsNull() },
    });

    if (!hiddenPoint) {
      throw new NotFoundException('Ponto oculto não encontrado');
    }

    return this.mapToHiddenPointResponse(hiddenPoint);
  }

  async updateHiddenPoint(id: number, updateHiddenPointDto: UpdateHiddenPointDto): Promise<HiddenPointResponseDto> {
    const hiddenPoint = await this.hiddenPointRepository.findOne({
      where: { id, deleted_at: IsNull() },
    });

    if (!hiddenPoint) {
      throw new NotFoundException('Ponto oculto não encontrado');
    }

    Object.assign(hiddenPoint, updateHiddenPointDto);
    const updatedPoint = await this.hiddenPointRepository.save(hiddenPoint);
    
    return this.mapToHiddenPointResponse(updatedPoint);
  }

  async deleteHiddenPoint(id: number): Promise<void> {
    const hiddenPoint = await this.hiddenPointRepository.findOne({
      where: { id, deleted_at: IsNull() },
    });

    if (!hiddenPoint) {
      throw new NotFoundException('Ponto oculto não encontrado');
    }

    hiddenPoint.deleted_at = new Date();
    await this.hiddenPointRepository.save(hiddenPoint);
  }

  async getTouristPoints(category?: string): Promise<TouristPoint[]> {
    const touristPoints: TouristPoint[] = [
      {
        id: 1,
        name: 'Forte de São Sebastião',
        description: 'Fortaleza histórica do século XVI',
        latitude: -15.0389,
        longitude: 40.7344,
        category: 'historical',
        type: 'tourist_point',
        address: 'Ilha de Moçambique',
      },
      {
        id: 2,
        name: 'Praia de Tofo',
        description: 'Praia paradisíaca para mergulho',
        latitude: -23.8516,
        longitude: 35.5472,
        category: 'beach',
        type: 'tourist_point',
        address: 'Inhambane',
      },
      {
        id: 3,
        name: 'Parque Nacional da Gorongosa',
        description: 'Reserva natural com vida selvagem',
        latitude: -18.6833,
        longitude: 34.0833,
        category: 'nature',
        type: 'tourist_point',
        address: 'Sofala',
      },
    ];

    if (category) {
      return touristPoints.filter(point => point.category === category);
    }

    return touristPoints;
  }

  async getAuxiliaryServices(type?: string): Promise<AuxiliaryServicePoint[]> {
    const auxiliaryServices: AuxiliaryServicePoint[] = [
      {
        id: 1,
        name: 'Hospital Central de Maputo',
        description: 'Hospital público principal',
        latitude: -25.9692,
        longitude: 32.5732,
        type: 'hospital',
        address: 'Av. Eduardo Mondlane, Maputo',
      },
      {
        id: 2,
        name: 'Delegação da Polícia',
        description: 'Esquadra da polícia',
        latitude: -25.9667,
        longitude: 32.5833,
        type: 'police',
        address: 'Rua da Polícia, Maputo',
      },
      {
        id: 3,
        name: 'Farmácia Popular',
        description: 'Farmácia 24 horas',
        latitude: -25.9700,
        longitude: 32.5700,
        type: 'pharmacy',
        address: 'Rua da Farmácia, Maputo',
      },
      {
        id: 4,
        name: 'Posto de Combustível',
        description: 'Posto de gasolina',
        latitude: -25.9650,
        longitude: 32.5750,
        type: 'gas_station',
        address: 'Av. 25 de Setembro, Maputo',
      },
    ];

    if (type) {
      return auxiliaryServices.filter(service => service.type === type);
    }

    return auxiliaryServices;
  }

  async searchMapPoints(query: string, type?: string): Promise<MapSearchResult[]> {
    const results: MapSearchResult[] = [];

    // Buscar em provedores
    if (!type || type === 'provider') {
      const providers = await this.getProvidersForMap();
      const providerResults = providers
        .filter(provider => 
          provider.company_name.toLowerCase().includes(query.toLowerCase()) ||
          provider.address?.toLowerCase().includes(query.toLowerCase())
        )
        .map(provider => ({
          ...provider,
          search_type: 'provider' as const,
        }));
      results.push(...providerResults);
    }

    // Buscar em pontos turísticos
    if (!type || type === 'tourist') {
      const touristPoints = await this.getTouristPoints();
      const touristResults = touristPoints
        .filter(point => 
          point.name.toLowerCase().includes(query.toLowerCase()) ||
          point.description.toLowerCase().includes(query.toLowerCase())
        )
        .map(point => ({
          ...point,
          search_type: 'tourist' as const,
        }));
      results.push(...touristResults);
    }

    // Buscar em serviços auxiliares
    if (!type || type === 'auxiliary') {
      const auxiliaryServices = await this.getAuxiliaryServices();
      const auxiliaryResults = auxiliaryServices
        .filter(service => 
          service.name.toLowerCase().includes(query.toLowerCase()) ||
          service.description.toLowerCase().includes(query.toLowerCase())
        )
        .map(service => ({
          ...service,
          search_type: 'auxiliary' as const,
        }));
      results.push(...auxiliaryResults);
    }

    return results.slice(0, 20); // Limitar a 20 resultados
  }



  private async getHiddenPointsCoordinates(): Promise<{ latitude: number; longitude: number }[]> {
    const hiddenPoints = await this.hiddenPointRepository.find({
      where: { is_active: true, deleted_at: IsNull() },
      select: ['latitude', 'longitude'],
    });

    return hiddenPoints;
  }

  private mapToHiddenPointResponse(hiddenPoint: HiddenPoint): HiddenPointResponseDto {
    return {
      id: hiddenPoint.id,
      type: hiddenPoint.type,
      name: hiddenPoint.name,
      description: hiddenPoint.description,
      latitude: hiddenPoint.latitude,
      longitude: hiddenPoint.longitude,
      reason: hiddenPoint.reason,
      notes: hiddenPoint.notes,
      original_provider_id: hiddenPoint.original_provider_id,
      original_produto_id: hiddenPoint.original_produto_id,
      metadata: hiddenPoint.metadata,
      is_active: Boolean(hiddenPoint.is_active),
      created_at: hiddenPoint.created_at,
      updated_at: hiddenPoint.updated_at,
    };
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Raio da Terra em km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    return Math.round(distance * 100) / 100;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }

  private createClusters(
    providers: ProviderMapResponseDto[],
    radius: number,
  ): MapCluster[] {
    const clusters: MapCluster[] = [];
    const used = new Set();

    for (let i = 0; i < providers.length; i++) {
      if (used.has(i)) continue;

      const cluster: MapCluster = {
        id: `cluster_${i}`,
        type: 'cluster',
        coordinates: [providers[i].longitude, providers[i].latitude],
        properties: {
          point_count: 1,
          points: [providers[i]],
        },
      };

      used.add(i);

      // Agrupar pontos próximos
      for (let j = i + 1; j < providers.length; j++) {
        if (used.has(j)) continue;

        const distance = this.calculateDistance(
          providers[i].latitude,
          providers[i].longitude,
          providers[j].latitude,
          providers[j].longitude
        );

        if (distance <= radius) {
          cluster.properties.point_count++;
          cluster.properties.points.push(providers[j]);
          used.add(j);
        }
      }

      clusters.push(cluster);
    }

    return clusters;
  }
}
