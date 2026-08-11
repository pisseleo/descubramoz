import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Media, MediaType } from '../../entities/media.entity';
import { CreateMediaDto } from './dto/create-media.dto';
import { CreateMediaBase64Dto } from './dto/create-media-base64.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
  ) {}

  async create(createMediaDto: CreateMediaDto, file: any): Promise<Media> {
    let mediaType: MediaType;
    if (file.mimetype.startsWith('image/')) {
      mediaType = MediaType.PHOTO;
    } else if (file.mimetype.startsWith('video/')) {
      mediaType = MediaType.VIDEO;
    } else {
      mediaType = MediaType.DOCUMENT;
    }

    const mediaData = {
      ...createMediaDto,
      media_type: mediaType,
      file_path: `/uploads/${file.filename}`,
      file_name: file.originalname,
      file_size: file.size,
      mime_type: file.mimetype,
    };

    const media = this.mediaRepository.create(mediaData);
    return await this.mediaRepository.save(media);
  }

  async findAll(): Promise<Media[]> {
    return await this.mediaRepository.find({
      where: { deleted_at: IsNull() },
      relations: ['produto'],
      order: { display_order: 'ASC', created_at: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Media> {
    const media = await this.mediaRepository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ['produto'],
    });

    if (!media) {
      throw new NotFoundException(`Media com ID ${id} não encontrado`);
    }

    return media;
  }

  async update(id: number, updateMediaDto: UpdateMediaDto): Promise<Media> {
    const media = await this.findOne(id);
    Object.assign(media, updateMediaDto);
    return await this.mediaRepository.save(media);
  }

  async remove(id: number): Promise<void> {
    const media = await this.findOne(id);
    media.deleted_at = new Date();
    await this.mediaRepository.save(media);
  }

  async createFromBase64(createMediaDto: CreateMediaBase64Dto): Promise<Media> {
    try {
      // Validar dados Base64
      if (!createMediaDto.base64_data || typeof createMediaDto.base64_data !== 'string') {
        throw new BadRequestException('Dados Base64 são obrigatórios e devem ser uma string válida');
      }

      // Validar formato Base64
      if (!createMediaDto.base64_data.match(/^data:image\/[a-zA-Z]*;base64,/) && 
          !createMediaDto.base64_data.match(/^[A-Za-z0-9+/]*={0,2}$/)) {
        throw new BadRequestException('Formato Base64 inválido. Use o formato: data:image/tipo;base64,dados');
      }

      // Salvar fisicamente PRIMEIRO
      const filePath = await this.saveBase64Image(
        createMediaDto.base64_data,
        createMediaDto.produto_id || 0,
        Date.now()
      );

      // Determinar tipo de media baseado no base64
      let mediaType: MediaType = MediaType.PHOTO;
      if (createMediaDto.base64_data.includes('data:video/')) {
        mediaType = MediaType.VIDEO;
      } else if (createMediaDto.base64_data.includes('data:application/')) {
        mediaType = MediaType.DOCUMENT;
      }

      // Extrair informações do arquivo
      const fileName = path.basename(filePath);
      const mimeType = this.getMimeTypeFromBase64(createMediaDto.base64_data);

      // Criar a entidade media
      const mediaEntity = this.mediaRepository.create({
        produto_id: createMediaDto.produto_id,
        entity_type: createMediaDto.entity_type,
        media_type: mediaType,
        file_path: filePath,
        file_name: fileName,
        is_primary: createMediaDto.is_primary || 0,
        caption: createMediaDto.caption,
        alt_text: createMediaDto.alt_text,
        display_order: createMediaDto.display_order || 0,
        mime_type: mimeType,
      });

      return await this.mediaRepository.save(mediaEntity);
    } catch (error) {
      console.error('Erro ao processar imagem Base64:', error);
      
      if (error instanceof BadRequestException) {
        throw error;
      }
      
      // Tratar erros específicos
      if (error.message.includes('base64')) {
        throw new BadRequestException(`Erro nos dados Base64: ${error.message}`);
      }
      
      if (error.message.includes('Buffer')) {
        throw new BadRequestException('Dados Base64 corrompidos ou inválidos');
      }
      
      if (error.message.includes('ENOENT') || error.message.includes('permission')) {
        throw new BadRequestException('Erro ao salvar arquivo. Verifique as permissões do diretório');
      }
      
      throw new BadRequestException(`Erro ao processar imagem: ${error.message}`);
    }
  }

  private async saveBase64Image(base64Data: string, entityId: number, timestamp: number): Promise<string> {
    try {
      // Validar se é base64 válido
      if (!base64Data || typeof base64Data !== 'string') {
        throw new BadRequestException('Dados base64 inválidos');
      }

      // Remover prefixo e validar formato
      const matches = base64Data.match(/^data:image\/([a-zA-Z]*);base64,(.*)$/);
      let base64Image: string;
      let imageType: string = 'jpeg';

      if (matches) {
        imageType = matches[1];
        base64Image = matches[2];

        const supportedTypes = ['jpeg', 'jpg', 'png', 'avif', 'webp'];
        if (!supportedTypes.includes(imageType.toLowerCase())) {
          throw new BadRequestException(
            `Tipo de imagem não suportado: ${imageType}. Tipos suportados: ${supportedTypes.join(', ')}`,
          );
        }
      } else {
        // Assumir que já vem sem prefixo
        base64Image = base64Data;
      }

      // Validar se o base64 não está vazio
      if (!base64Image) {
        throw new BadRequestException('Dados base64 vazios após processamento');
      }

      // Validar caracteres Base64
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Image)) {
        throw new BadRequestException('Caracteres inválidos nos dados Base64');
      }

      // Converter para buffer
      let imageBuffer: Buffer;
      try {
        imageBuffer = Buffer.from(base64Image, 'base64');
      } catch (bufferError) {
        throw new BadRequestException('Erro ao decodificar dados Base64');
      }

      // Validar se o buffer tem conteúdo
      if (imageBuffer.length === 0) {
        throw new BadRequestException('Buffer da imagem está vazio');
      }

      // Validar tamanho máximo (5MB)
      const maxSize = 5 * 1024 * 1024;
      if (imageBuffer.length > maxSize) {
        throw new BadRequestException(`Imagem muito grande. Tamanho: ${Math.round(imageBuffer.length / 1024 / 1024)}MB. Máximo: 5MB`);
      }

      // Gerar nome do ficheiro
      const fileName = `media_${entityId}_${timestamp}.${imageType}`;

      // Definir directório (usar path absoluto para a raiz do projeto)
      const uploadDir = path.resolve(process.cwd(), 'uploads');

      // Criar directório se não existir
      if (!fs.existsSync(uploadDir)) {
        try {
          fs.mkdirSync(uploadDir, { recursive: true });
        } catch (mkdirError) {
          throw new BadRequestException('Erro ao criar diretório de upload. Verifique as permissões');
        }
      }

      // Caminho completo do ficheiro
      const fullPath = path.join(uploadDir, fileName);

      // Escrever ficheiro
      try {
        fs.writeFileSync(fullPath, imageBuffer);
      } catch (writeError) {
        throw new BadRequestException('Erro ao escrever arquivo. Verifique as permissões do diretório');
      }

      // Retornar caminho relativo para armazenar na base de dados
      return `/uploads/${fileName}`;
    } catch (error) {
      console.error('Erro detalhado ao salvar imagem:', error);
      
      if (error instanceof BadRequestException) {
        throw error;
      }
      
      throw new BadRequestException(`Erro ao salvar imagem: ${error.message}`);
    }
  }

  private getMimeTypeFromBase64(base64Data: string): string {
    const matches = base64Data.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,/);
    return matches ? matches[1] : 'image/jpeg';
  }
}
