import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Configuration } from '../../entities/configuration.entity';
import { CreateConfigurationDto } from './dto/create-configuration.dto';
import { UpdateConfigurationDto } from './dto/update-configuration.dto';
import { ConfigurationResponseDto } from './dto/configuration-response.dto';

@Injectable()
export class ConfigurationsService {
  constructor(
    @InjectRepository(Configuration)
    private configurationRepository: Repository<Configuration>,
  ) {}

  /**
   * Criar uma nova configuração
   */
  async create(
    createConfigurationDto: CreateConfigurationDto,
    userId?: number,
  ): Promise<ConfigurationResponseDto> {
    // Verificar se já existe uma configuração com o mesmo tipo
    const existing = await this.configurationRepository.findOne({
      where: { configuration_type: createConfigurationDto.configuration_type },
    });

    if (existing) {
      throw new ConflictException(
        `Configuração com o tipo '${createConfigurationDto.configuration_type}' já existe`,
      );
    }

    const configuration = this.configurationRepository.create({
      ...createConfigurationDto,
      enabled: true,
      updated_by: userId,
    });

    const saved = await this.configurationRepository.save(configuration);
    return this.toResponseDto(saved);
  }

  /**
   * Listar todas as configurações
   */
  async findAll(): Promise<ConfigurationResponseDto[]> {
    const configurations = await this.configurationRepository.find({
      order: { configuration_type: 'ASC' },
    });

    return configurations.map((config) => this.toResponseDto(config));
  }

  /**
   * Buscar configuração por ID
   */
  async findOne(id: number): Promise<ConfigurationResponseDto> {
    const configuration = await this.configurationRepository.findOne({
      where: { id },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuração com ID ${id} não encontrada`);
    }

    return this.toResponseDto(configuration);
  }

  /**
   * Buscar configuração por tipo
   */
  async findByType(configurationType: string): Promise<ConfigurationResponseDto> {
    const configuration = await this.configurationRepository.findOne({
      where: { configuration_type: configurationType },
    });

    if (!configuration) {
      throw new NotFoundException(
        `Configuração com tipo '${configurationType}' não encontrada`,
      );
    }

    return this.toResponseDto(configuration);
  }

  /**
   * Atualizar configuração
   */
  async update(
    id: number,
    updateConfigurationDto: UpdateConfigurationDto,
    userId?: number,
  ): Promise<ConfigurationResponseDto> {
    const configuration = await this.configurationRepository.findOne({
      where: { id },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuração com ID ${id} não encontrada`);
    }

    // Atualizar apenas os campos fornecidos
    if (updateConfigurationDto.value !== undefined) {
      configuration.value = updateConfigurationDto.value;
    }

    if (userId) {
      configuration.updated_by = userId;
    }
    configuration.updated_at = new Date();

    const saved = await this.configurationRepository.save(configuration);
    return this.toResponseDto(saved);
  }

  /**
   * Atualizar configuração por tipo
   */
  async updateByType(
    configurationType: string,
    updateConfigurationDto: UpdateConfigurationDto,
    userId?: number,
  ): Promise<ConfigurationResponseDto> {
    const configuration = await this.configurationRepository.findOne({
      where: { configuration_type: configurationType },
    });

    if (!configuration) {
      throw new NotFoundException(
        `Configuração com tipo '${configurationType}' não encontrada`,
      );
    }

    if (updateConfigurationDto.value !== undefined) {
      configuration.value = updateConfigurationDto.value;
    }

    if (userId) {
      configuration.updated_by = userId;
    }
    configuration.updated_at = new Date();

    const saved = await this.configurationRepository.save(configuration);
    return this.toResponseDto(saved);
  }

  /**
   * Upsert: Criar se não existe ou atualizar se existe
   */
  async upsertByType(
    configurationType: string,
    updateConfigurationDto: UpdateConfigurationDto,
    userId?: number,
  ): Promise<ConfigurationResponseDto> {
    let configuration = await this.configurationRepository.findOne({
      where: { configuration_type: configurationType },
    });

    if (!configuration) {
      // Criar nova configuração
      configuration = this.configurationRepository.create({
        configuration_type: configurationType,
        value: updateConfigurationDto.value || '',
        enabled: true,
        updated_by: userId,
      });
    } else {
      // Atualizar configuração existente
      if (updateConfigurationDto.value !== undefined) {
        configuration.value = updateConfigurationDto.value;
      }
      if (userId) {
        configuration.updated_by = userId;
      }
      configuration.updated_at = new Date();
    }

    const saved = await this.configurationRepository.save(configuration);
    return this.toResponseDto(saved);
  }

  /**
   * Deletar configuração
   */
  async remove(id: number): Promise<void> {
    const configuration = await this.configurationRepository.findOne({
      where: { id },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuração com ID ${id} não encontrada`);
    }

    await this.configurationRepository.remove(configuration);
  }

  /**
   * Ativar configuração
   */
  async enable(id: number, userId?: number): Promise<ConfigurationResponseDto> {
    const configuration = await this.configurationRepository.findOne({
      where: { id },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuração com ID ${id} não encontrada`);
    }

    configuration.enabled = true;
    if (userId) {
      configuration.updated_by = userId;
    }
    configuration.updated_at = new Date();

    const saved = await this.configurationRepository.save(configuration);
    return this.toResponseDto(saved);
  }

  /**
   * Desativar configuração
   */
  async disable(id: number, userId?: number): Promise<ConfigurationResponseDto> {
    const configuration = await this.configurationRepository.findOne({
      where: { id },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuração com ID ${id} não encontrada`);
    }

    configuration.enabled = false;
    if (userId) {
      configuration.updated_by = userId;
    }
    configuration.updated_at = new Date();

    const saved = await this.configurationRepository.save(configuration);
    return this.toResponseDto(saved);
  }

  /**
   * Obter última data de atualização de todas as configurações
   * Útil para verificar se o cache precisa ser atualizado
   */
  async getLastUpdated(): Promise<{ last_updated: Date; total_configs: number }> {
    const result = await this.configurationRepository
      .createQueryBuilder('config')
      .select('MAX(config.updated_at)', 'last_updated')
      .addSelect('COUNT(config.id)', 'total_configs')
      .getRawOne();

    return {
      last_updated: result.last_updated,
      total_configs: parseInt(result.total_configs, 10),
    };
  }

  /**
   * Obter metadata resumido de todas as configurações
   * Retorna apenas type e updated_at para comparação
   */
  async getMetadata(): Promise<Array<{ configuration_type: string; updated_at: Date }>> {
    const configs = await this.configurationRepository.find({
      select: ['configuration_type', 'updated_at'],
      order: { configuration_type: 'ASC' },
    });

    return configs.map((config) => ({
      configuration_type: config.configuration_type,
      updated_at: config.updated_at,
    }));
  }

  /**
   * Converter entidade para DTO de resposta
   */
  private toResponseDto(configuration: Configuration): ConfigurationResponseDto {
    return {
      id: configuration.id,
      configuration_type: configuration.configuration_type,
      value: configuration.value,
      enabled: configuration.enabled,
      updated_at: configuration.updated_at,
      updated_by: configuration.updated_by,
    };
  }
}

