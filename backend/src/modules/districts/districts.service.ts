import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { District } from '../../entities/district.entity';
import { CreateDistrictDto } from './dto/create-district.dto';
import { UpdateDistrictDto } from './dto/update-district.dto';

@Injectable()
export class DistrictsService {
  constructor(
    @InjectRepository(District)
    private districtRepository: Repository<District>,
  ) {}

  async create(createDistrictDto: CreateDistrictDto): Promise<District> {
    const district = this.districtRepository.create(createDistrictDto);
    return await this.districtRepository.save(district);
  }

  async findAll(): Promise<District[]> {
    return await this.districtRepository.find({
      where: { deleted_at: IsNull() },
      relations: ['province', 'cities'],
      order: { name: 'ASC' },
    });
  }

  async findByProvince(provinceId: number): Promise<District[]> {
    return await this.districtRepository.find({
      where: { province_id: provinceId, deleted_at: IsNull() },
      relations: ['province', 'cities'],
      order: { name: 'ASC' },
    });
  }

  async findOne(id: number): Promise<District> {
    const district = await this.districtRepository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ['province', 'cities'],
    });

    if (!district) {
      throw new NotFoundException(`Distrito com ID ${id} não encontrado`);
    }

    return district;
  }

  async update(id: number, updateDistrictDto: UpdateDistrictDto): Promise<District> {
    const district = await this.findOne(id);
    Object.assign(district, updateDistrictDto);
    return await this.districtRepository.save(district);
  }

  async remove(id: number): Promise<void> {
    const district = await this.findOne(id);
    district.deleted_at = new Date();
    await this.districtRepository.save(district);
  }
}