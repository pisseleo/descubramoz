import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Subcategory } from '../../entities/subcategory.entity';
import { CreateSubcategoryDto } from './dto/create-subcategory.dto';
import { UpdateSubcategoryDto } from './dto/update-subcategory.dto';

@Injectable()
export class SubcategoriesService {
  constructor(
    @InjectRepository(Subcategory)
    private subcategoryRepository: Repository<Subcategory>,
  ) {}

  async create(createSubcategoryDto: CreateSubcategoryDto): Promise<Subcategory> {
    const subcategory = this.subcategoryRepository.create(createSubcategoryDto);
    return await this.subcategoryRepository.save(subcategory);
  }

  async findAll(): Promise<Subcategory[]> {
    return await this.subcategoryRepository.find({
      where: { deleted_at: IsNull() },
      relations: ['category'],
      order: { name: 'ASC' },
    });
  }

  async findByCategory(categoryId: number): Promise<Subcategory[]> {
    return await this.subcategoryRepository.find({
      where: { category_id: categoryId, deleted_at: IsNull() },
      relations: ['category'],
      order: { name: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Subcategory> {
    const subcategory = await this.subcategoryRepository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ['category'],
    });

    if (!subcategory) {
      throw new NotFoundException(`Subcategoria com ID ${id} não encontrada`);
    }

    return subcategory;
  }

  async update(id: number, updateSubcategoryDto: UpdateSubcategoryDto): Promise<Subcategory> {
    const subcategory = await this.findOne(id);
    Object.assign(subcategory, updateSubcategoryDto);
    return await this.subcategoryRepository.save(subcategory);
  }

  async remove(id: number): Promise<void> {
    const subcategory = await this.findOne(id);
    subcategory.deleted_at = new Date();
    await this.subcategoryRepository.save(subcategory);
  }
}