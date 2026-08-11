import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigurationMedia } from '../../entities/configuration-media.entity';
import { Configuration } from '../../entities/configuration.entity';
import { ConfigurationMediaResponseDto } from './dto/configuration-media-response.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ConfigurationMediaService {
  private readonly uploadDir = 'uploads/configs/images';

  constructor(
    @InjectRepository(ConfigurationMedia)
    private configMediaRepository: Repository<ConfigurationMedia>,
    @InjectRepository(Configuration)
    private configurationRepository: Repository<Configuration>,
  ) {
    // Garantir que o diretório existe
    this.ensureUploadDirExists();
  }

  private ensureUploadDirExists() {
    const fullPath = path.join(process.cwd(), this.uploadDir);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
  }

  /**
   * Upload de mídia para uma configuração
   */
  async uploadMedia(
    configurationTypeId: number,
    file: Express.Multer.File,
  ): Promise<ConfigurationMediaResponseDto> {
    // Verificar se a configuração existe
    const configuration = await this.configurationRepository.findOne({
      where: { id: configurationTypeId },
    });

    if (!configuration) {
      throw new NotFoundException(
        `Configuração com ID ${configurationTypeId} não encontrada`,
      );
    }

    const allowedMimes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/avif',
      'image/webp',
    ];
    if (!allowedMimes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Tipo de arquivo não permitido. Tipos permitidos: ${allowedMimes.join(', ')}`,
      );
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new BadRequestException('Arquivo muito grande. Máximo 5MB');
    }

    // Gerar nome único para o arquivo
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const fileName = `${configuration.configuration_type}-${timestamp}${ext}`;
    const relativePath = `${this.uploadDir}/${fileName}`;
    const fullPath = path.join(process.cwd(), relativePath);

    try {
      // Salvar arquivo
      fs.writeFileSync(fullPath, file.buffer);

      const existingMedia = await this.configMediaRepository.findOne({
        where: { configuration_type_id: configurationTypeId },
      });

      if (existingMedia) {
        existingMedia.media_path = relativePath;
        existingMedia.updated_at = new Date();
        const saved = await this.configMediaRepository.save(existingMedia);
        return this.toResponseDto(saved);
      } else {
        // Criar novo registro
        const configMedia = this.configMediaRepository.create({
          configuration_type_id: configurationTypeId,
          media_path: relativePath,
        });

        const saved = await this.configMediaRepository.save(configMedia);
        return this.toResponseDto(saved);
      }
    } catch (error) {
      // Limpar arquivo se houver erro
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
      throw new BadRequestException(`Erro ao salvar arquivo: ${error.message}`);
    }
  }

  /**
   * Listar todas as mídias de configuração
   */
  async findAll(): Promise<ConfigurationMediaResponseDto[]> {
    const medias = await this.configMediaRepository.find({
      relations: ['configuration'],
      order: { created_at: 'DESC' },
    });

    return medias.map((media) => this.toResponseDto(media));
  }

  /**
   * Buscar mídia por ID
   */
  async findOne(id: number): Promise<ConfigurationMediaResponseDto> {
    const media = await this.configMediaRepository.findOne({
      where: { id },
      relations: ['configuration'],
    });

    if (!media) {
      throw new NotFoundException(`Mídia com ID ${id} não encontrada`);
    }

    return this.toResponseDto(media);
  }

  /**
   * Buscar mídia por ID de configuração
   */
  async findByConfigurationId(
    configurationTypeId: number,
  ): Promise<ConfigurationMediaResponseDto> {
    const media = await this.configMediaRepository.findOne({
      where: { configuration_type_id: configurationTypeId },
      relations: ['configuration'],
    });

    if (!media) {
      throw new NotFoundException(
        `Mídia para configuração ${configurationTypeId} não encontrada`,
      );
    }

    return this.toResponseDto(media);
  }

  /**
   * Deletar mídia
   */
  async remove(id: number): Promise<void> {
    const media = await this.configMediaRepository.findOne({
      where: { id },
    });

    if (!media) {
      throw new NotFoundException(`Mídia com ID ${id} não encontrada`);
    }

    // Deletar arquivo físico
    const filePath = path.join(process.cwd(), media.media_path);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Deletar registro do banco
    await this.configMediaRepository.remove(media);
  }

  /**
   * Converter entidade para DTO de resposta
   */
  private toResponseDto(media: ConfigurationMedia): ConfigurationMediaResponseDto {
    return {
      id: media.id,
      configuration_type_id: media.configuration_type_id,
      media_path: media.media_path,
      created_at: media.created_at,
      updated_at: media.updated_at,
    };
  }
}

