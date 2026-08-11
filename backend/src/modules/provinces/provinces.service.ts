import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Province } from '../../entities/province.entity';
import { CreateProvinceDto } from './dto/create-province.dto';
import { UpdateProvinceDto } from './dto/update-province.dto';
import { ImageUtils } from '../produtos/utils/image-utils';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ProvincesService {
  constructor(
    @InjectRepository(Province)
    private provinceRepository: Repository<Province>,
  ) {}

  async create(createProvinceDto: CreateProvinceDto): Promise<Province> {
    const { image, ...data } = createProvinceDto as any;
    const province = this.provinceRepository.create(data as Partial<Province>);
    const saved: Province = await this.provinceRepository.save(province);
    if (image && typeof image === 'string') {
      const str = image.trim();
      const isBase64 = str.includes(';base64,') || /^[A-Za-z0-9+/]+={0,2}$/.test(str);
      if (isBase64) {
        const filePath = await ImageUtils.saveBase64ImageWithPrefix(str, saved.id, Date.now(), 'province');
        saved.image_path = filePath;
        await this.provinceRepository.save(saved);
      } else if (str.startsWith('/uploads') || str.startsWith('uploads/')) {
        saved.image_path = str;
        await this.provinceRepository.save(saved);
      }
    }
    return saved;
  }

  async findAll(): Promise<Province[]> {
    return await this.provinceRepository.find({
      where: { deleted_at: IsNull() },
      relations: ['country', 'districts'],
      order: { name: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Province> {
    const province = await this.provinceRepository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ['country', 'districts'],
    });

    if (!province) {
      throw new NotFoundException(`Província com ID ${id} não encontrada`);
    }

    return province;
  }

  async update(
    id: number,
    updateProvinceDto: UpdateProvinceDto,
  ): Promise<Province> {
    const province = await this.findOne(id);
    const { image, ...data } = updateProvinceDto as any;
    Object.assign(province, data);
    if (image !== undefined && typeof image === 'string') {
      const str = image.trim();
      const isBase64 = str.includes(';base64,') || /^[A-Za-z0-9+/]+={0,2}$/.test(str);
      if (isBase64) {
        if (province.image_path) {
          const oldPath = path.resolve(process.cwd(), province.image_path.replace(/^\//, ''));
          if (fs.existsSync(oldPath)) {
            try {
              await fs.promises.unlink(oldPath);
            } catch {}
          }
        }
        const filePath = await ImageUtils.saveBase64ImageWithPrefix(str, province.id, Date.now(), 'province');
        province.image_path = filePath;
      } else if (str.startsWith('/uploads') || str.startsWith('uploads/')) {
        province.image_path = str;
      } else if (str === '') {
        province.image_path = null;
      } else {
        throw new BadRequestException('Formato de imagem inválido');
      }
    }
    return await this.provinceRepository.save(province);
  }

  async remove(id: number): Promise<void> {
    const province = await this.findOne(id);
    province.deleted_at = new Date();
    await this.provinceRepository.save(province);
  }
}
