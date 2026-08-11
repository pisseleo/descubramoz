import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder, IsNull } from 'typeorm';
import { Produtos } from '../../entities/produto.entity';
import { Category } from '../../entities/category.entity';
import { Subcategory } from '../../entities/subcategory.entity';
import { ProviderUser } from '../../entities/provider-user.entity';
import { ProdutoLocationResponseDto } from './dto/produto-location-response.dto';
import { ProdutosSearchDto } from './dto/produtos-search.dto';
import { MyProductsFilterDto, ProdutoStatus } from './dto/my-products-filter.dto';
import { CreateProdutoWithImagesDto } from './dto/create-produto-with-images.dto';
import { UpdateProdutoDto } from './dto/update-produto.dto';
import { MyProductResponseDto } from './dto/my-product-response.dto';
import { ProviderProductsFilterDto, ProviderProductStatus } from './dto/provider-products-filter.dto';
import { ProviderProductResponseDto } from './dto/provider-product-response.dto';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { Media, MediaEntityType, MediaType } from '../../entities/media.entity';
import { Review } from '../../entities/review.entity';
import { Booking } from '../../entities/booking.entity';
import { Favorite } from '../../entities/favorite.entity';
import { DateUtil } from '../../common/utils/date.util';
import * as fs from 'fs';
import * as path from 'path';
import { ImageUtils } from './utils/image-utils';
import { MetricsService } from '../metrics/metrics.service';
import { MetricType } from '../../entities/metric.entity';
import { ProdutoViewStat } from '../../entities/produto-view-stat.entity';
import { ProdutoViewsReportMode, ProdutoViewsReportQueryDto, ProdutoViewsReportRowDto } from './dto/produto-views-report.dto';

@Injectable()
export class ProdutosService {
  constructor(
    @InjectRepository(Produtos)
    private produtoRepository: Repository<Produtos>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @InjectRepository(Subcategory)
    private subcategoryRepository: Repository<Subcategory>,
    @InjectRepository(ProviderUser)
    private providerUserRepository: Repository<ProviderUser>,
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Favorite)
    private favoriteRepository: Repository<Favorite>,
    @InjectRepository(ProdutoViewStat)
    private produtoViewStatRepository: Repository<ProdutoViewStat>,
    private metricsService: MetricsService,
  ) {}

  async getProviderUserByUserId(userId: number): Promise<ProviderUser | null> {
    return await this.providerUserRepository.findOne({
      where: { user_id: userId, is_active: true },
    });
  }

  async createWithImages(
    providerId: number,
    createDto: CreateProdutoWithImagesDto,
    imageFiles?: Array<Express.Multer.File>,
  ): Promise<MyProductResponseDto> {
    const timestamp = DateUtil.now().valueOf();
    const baseSlug = createDto.slug || createDto.name || 'produto';
    const cleanSlug = baseSlug.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
    const uniqueSlug = `${cleanSlug}-${timestamp}`;

    const produto = this.produtoRepository.create({
      slug: uniqueSlug,
      provider_id: providerId,
      is_approved: true,
      category_id: createDto.category_id,
      subcategory_id: createDto.subcategory_id,
      city_id: createDto.city_id,
      district_id: createDto.district_id,
      name: createDto.name,
      description: createDto.description,
      short_description: createDto.short_description,
      address: createDto.address,
      latitude: createDto.latitude,
      longitude: createDto.longitude,
      average_price: createDto.average_price,
      average_duration: createDto.average_duration,
      min_age: createDto.min_age,
      max_capacity: createDto.max_capacity,
      amenities: createDto.amenities,
      requirements: createDto.requirements,
      type: createDto.type,
      is_available: createDto.is_available ?? true,
      is_featured: createDto.is_featured ?? false,
      booking_url: createDto.booking_url,
      cancellation_policy: createDto.cancellation_policy,
      start_date: createDto.start_date,
      end_date: createDto.end_date,
      start_time: createDto.start_time,
      end_time: createDto.end_time,
      week_days: createDto.week_days,
      capacity: createDto.capacity,
      price: createDto.price,
      requires_payment: createDto.requires_payment,
      requires_reservation: createDto.requires_reservation ?? false,
      requires_checkin: createDto.requires_checkin ?? false,
    });

    const savedProduto = await this.produtoRepository.save(produto);

    const filesToSave = imageFiles?.length ? imageFiles : undefined;
    const base64ToSave = !filesToSave?.length && createDto.images?.length ? createDto.images : undefined;

    if ((filesToSave && filesToSave.length > 0) || (base64ToSave && base64ToSave.length > 0)) {
      const mediaEntities: any[] = [];
      const savedFiles: string[] = [];

      try {
        const total = filesToSave?.length ?? base64ToSave?.length ?? 0;
        for (let i = 0; i < total; i++) {
          const isMain = i === 0;
          const filePath = filesToSave
            ? await this.saveUploadedImage(filesToSave[i], savedProduto.id, i)
            : await this.saveBase64Image((base64ToSave as string[])[i], savedProduto.id, i);
          savedFiles.push(filePath);
          
          const mimeType = filesToSave?.[i]?.mimetype || 'image/jpeg';
          const mediaEntity = this.mediaRepository.create({
            produto_id: savedProduto.id,
            entity_type: MediaEntityType.PRODUTO,
            media_type: MediaType.PHOTO,
            file_path: filePath,
            file_name: path.basename(filePath),
            is_primary: isMain ? 1 : 0,
            display_order: i,
            mime_type: mimeType,
            alt_text: `${savedProduto.name} - Imagem ${i + 1}`,
          });

          mediaEntities.push(mediaEntity);
        }

        await this.mediaRepository.save(mediaEntities);

      } catch (error) {
        console.error('Erro ao processar imagens:', error);

        for (const filePath of savedFiles) {
          try {
            const fullPath = path.join(__dirname, '..', '..', filePath);
            if (fs.existsSync(fullPath)) {
              fs.unlinkSync(fullPath);
            }
          } catch (deleteError) {
            console.error(`Erro ao remover ficheiro ${filePath}:`, deleteError);
          }
        }

        throw new Error(`Erro ao processar imagens: ${error.message}`);
      }
    }

    const produtoWithRelations = await this.produtoRepository.findOne({
      where: { id: savedProduto.id },
      relations: ['category', 'subcategory', 'district', 'city', 'media']
    });

    if (!produtoWithRelations) {
      throw new NotFoundException('Produto não encontrado após criação');
    }

    return await this.formatMyProductResponse(produtoWithRelations);
  }

  async duplicateProduct(providerId: number, originalProductId: number): Promise<MyProductResponseDto> {
    const originalProduct = await this.produtoRepository.findOne({
      where: { id: originalProductId, provider_id: providerId },
      relations: ['media', 'category', 'subcategory', 'district', 'city']
    });

    if (!originalProduct) {
      throw new NotFoundException('Produto não encontrado ou não pertence a este provedor');
    }

    const timestamp = DateUtil.now().valueOf();
    const newName = `${originalProduct.name} copia`;
    const baseSlug = (originalProduct.slug || 'produto') + '-copia';
    const cleanSlug = baseSlug.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
    const uniqueSlug = `${cleanSlug}-${timestamp}`;

    const newProduct = this.produtoRepository.create({
      provider_id: providerId,
      category_id: originalProduct.category_id,
      subcategory_id: originalProduct.subcategory_id,
      city_id: originalProduct.city_id,
      district_id: originalProduct.district_id,
      name: newName,
      slug: uniqueSlug,
      description: originalProduct.description,
      short_description: originalProduct.short_description,
      address: originalProduct.address,
      latitude: originalProduct.latitude,
      longitude: originalProduct.longitude,
      average_price: originalProduct.average_price,
      average_duration: originalProduct.average_duration,
      min_age: originalProduct.min_age,
      max_capacity: originalProduct.max_capacity,
      amenities: originalProduct.amenities,
      requirements: originalProduct.requirements,
      type: originalProduct.type,
      is_available: originalProduct.is_available,
      is_featured: originalProduct.is_featured,
      is_approved: originalProduct.is_approved,
      booking_url: originalProduct.booking_url,
      cancellation_policy: originalProduct.cancellation_policy,
      start_date: originalProduct.start_date,
      end_date: originalProduct.end_date,
      start_time: originalProduct.start_time,
      end_time: originalProduct.end_time,
      week_days: originalProduct.week_days,
      capacity: originalProduct.capacity,
      price: originalProduct.price,
      requires_payment: originalProduct.requires_payment,
      requires_reservation: originalProduct.requires_reservation,
      requires_checkin: originalProduct.requires_checkin,
    });

    const savedProduct = await this.produtoRepository.save(newProduct);

    if (originalProduct.media && originalProduct.media.length > 0) {
      const newMediaEntities = originalProduct.media.map(media => {
        return this.mediaRepository.create({
          produto_id: savedProduct.id,
          entity_type: media.entity_type,
          media_type: media.media_type,
          file_path: media.file_path,
          file_name: media.file_name,
          file_size: media.file_size,
          mime_type: media.mime_type,
          is_primary: media.is_primary,
          caption: media.caption,
          alt_text: media.alt_text,
          display_order: media.display_order,
        });
      });
      await this.mediaRepository.save(newMediaEntities);
    }

    const produtoWithRelations = await this.produtoRepository.findOne({
      where: { id: savedProduct.id },
      relations: ['category', 'subcategory', 'district', 'city', 'media']
    });

    if (!produtoWithRelations) {
      throw new NotFoundException('Erro ao recuperar o produto duplicado');
    }

    return await this.formatMyProductResponse(produtoWithRelations);
  }

  private async saveBase64Image(base64Data: string, produtoId: number, index: number): Promise<string> {
    try {
      if (!base64Data || typeof base64Data !== 'string') {
        throw new Error('Dados base64 inválidos');
      }

      const matches = base64Data.match(/^data:image\/([a-zA-Z]*);base64,(.*)$/);
      let base64Image: string;
      let imageType: string = 'jpeg';

      if (matches) {
        imageType = matches[1];
        base64Image = matches[2];

        const supportedTypes = ['jpeg', 'jpg', 'png', 'avif', 'webp'];
        if (!supportedTypes.includes(imageType.toLowerCase())) {
          throw new Error(
            `Tipo de imagem não suportado: ${imageType}. Tipos suportados: ${supportedTypes.join(', ')}`,
          );
        }
      } else {
        base64Image = base64Data;
      }

      if (!base64Image) {
        throw new Error('Dados base64 vazios após processamento');
      }

      const imageBuffer = Buffer.from(base64Image, 'base64');

      if (imageBuffer.length === 0) {
        throw new Error('Buffer da imagem está vazio');
      }

      const fileName = `produto_${produtoId}_${DateUtil.now().valueOf()}_${index}.${imageType}`;

      const uploadDir = path.resolve(process.cwd(), 'uploads');

      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      try {
        fs.accessSync(uploadDir, fs.constants.W_OK);
      } catch (error) {
        throw new Error(`Sem permissões de escrita no directório: ${uploadDir}`);
      }

      let fullPath = path.join(uploadDir, fileName);
      
      let counter = 0;
      while (fs.existsSync(fullPath)) {
        counter++;
        const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.'));
        const extension = fileName.substring(fileName.lastIndexOf('.'));
        const newFileName = `${nameWithoutExt}_${counter}${extension}`;
        fullPath = path.join(uploadDir, newFileName);
      }

      await fs.promises.writeFile(fullPath, imageBuffer);

      if (!fs.existsSync(fullPath)) {
        throw new Error(`Ficheiro não foi criado: ${fullPath}`);
      }

      const stats = fs.statSync(fullPath);

      if (stats.size === 0) {
        throw new Error('Ficheiro criado mas está vazio');
      }

      return `uploads/${fileName}`;

    } catch (error) {
      console.error('Erro detalhado ao salvar imagem:', {
        error: error.message,
        produtoId,
        index,
        base64Length: base64Data ? base64Data.length : 0
      });
      throw error;
    }
  }

  private async saveUploadedImage(file: Express.Multer.File, produtoId: number, index: number): Promise<string> {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new Error('Ficheiro de imagem inválido');
    }

    const mime = (file.mimetype || '').toLowerCase();
    const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/avif', 'image/webp'];
    if (!supportedTypes.includes(mime)) {
      throw new Error(`Tipo de imagem não suportado: ${file.mimetype}. Tipos suportados: jpeg, jpg, png, avif, webp`);
    }

    const maxSize = 5 * 1024 * 1024;
    if ((file.size || file.buffer.length) > maxSize) {
      throw new Error('Imagem muito grande. Máximo 5MB');
    }

    const extension =
      mime === 'image/png'
        ? 'png'
        : mime === 'image/webp'
          ? 'webp'
          : mime === 'image/avif'
            ? 'avif'
            : 'jpeg';

    const fileName = `produto_${produtoId}_${DateUtil.now().valueOf()}_${index}.${extension}`;
    const uploadDir = path.resolve(process.cwd(), 'uploads');

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    try {
      fs.accessSync(uploadDir, fs.constants.W_OK);
    } catch {
      throw new Error(`Sem permissões de escrita no directório: ${uploadDir}`);
    }

    let fullPath = path.join(uploadDir, fileName);
    let counter = 0;
    while (fs.existsSync(fullPath)) {
      counter++;
      const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.'));
      const ext = fileName.substring(fileName.lastIndexOf('.'));
      const newFileName = `${nameWithoutExt}_${counter}${ext}`;
      fullPath = path.join(uploadDir, newFileName);
    }

    await fs.promises.writeFile(fullPath, file.buffer);

    if (!fs.existsSync(fullPath)) {
      throw new Error(`Ficheiro não foi criado: ${fullPath}`);
    }

    const stats = fs.statSync(fullPath);
    if (stats.size === 0) {
      throw new Error('Ficheiro criado mas está vazio');
    }

    return `uploads/${path.basename(fullPath)}`;
  }

  async searchProdutos(searchDto: ProdutosSearchDto, userId?: number, req?: any) {
    const page = searchDto.page || 1;
    const limit = searchDto.limit || 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.provider', 'provider')
      .leftJoinAndSelect('produto.city', 'city')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('district.province', 'province')
      .leftJoinAndSelect('province.country', 'country')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL')
      .where('produto.is_available = :isAvailable', { isAvailable: true })
      .andWhere('produto.is_approved = :isApproved', { isApproved: true })
      .andWhere('produto.deleted_at IS NULL')
      .orderBy('media.is_primary', 'DESC')
      .addOrderBy('media.display_order', 'ASC');

    // Apply filters
    this.applyFilters(queryBuilder, searchDto);

    // Get results
    const [produtos, total] = await queryBuilder
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    // Registrar métrica de busca
    this.metricsService.record({
      metricType: MetricType.SEARCH_PERFORMED,
      userId,
      metadata: {
        search_query: searchDto.location || '',
        search_filters: {
          category_id: searchDto.category_id,
          subcategory_id: searchDto.subcategory_id,
          provider_id: searchDto.provider_id,
          min_price: searchDto.min_price,
          max_price: searchDto.max_price,
          country: searchDto.country,
          province: searchDto.province,
          district: searchDto.district,
          city: searchDto.city,
        },
        result_count: total,
      },
      req,
    });

    return {
      products: produtos.map((produto) => this.mapToResponseDto(produto)),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
    };
  }

  private applyFilters(
    queryBuilder: SelectQueryBuilder<Produtos>,
    searchDto: ProdutosSearchDto,
  ) {
    if (searchDto.location) {
      const locationTerm = `%${searchDto.location.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(country.name) LIKE :locationTerm OR ' +
        'LOWER(province.name) LIKE :locationTerm OR ' +
        'LOWER(district.name) LIKE :locationTerm OR ' +
        'LOWER(city.name) LIKE :locationTerm OR ' +
        'LOWER(produto.name) LIKE :locationTerm OR ' +
        'LOWER(produto.address) LIKE :locationTerm)',
        { locationTerm },
      );
    }

    if (searchDto.category_id) {
      // Suporta tanto um único ID quanto múltiplos IDs separados por vírgula
      const categoryIdValue = searchDto.category_id.toString();
      
      if (categoryIdValue.includes(',')) {
        // Múltiplos IDs: converte para array e usa IN
        const categoryIds = categoryIdValue
          .split(',')
          .map(id => parseInt(id.trim()))
          .filter(id => !isNaN(id) && id > 0);
        
        if (categoryIds.length > 0) {
          queryBuilder.andWhere('produto.category_id IN (:...category_ids)', {
            category_ids: categoryIds,
          });
        }
      } else {
        const categoryId = parseInt(categoryIdValue);
        if (!isNaN(categoryId) && categoryId > 0) {
          queryBuilder.andWhere('produto.category_id = :category_id', {
            category_id: categoryId,
          });
        }
      }
    }

    if (searchDto.category_name) {
      queryBuilder.andWhere('LOWER(category.name) LIKE :category_name', {
        category_name: `%${searchDto.category_name.toLowerCase()}%`,
      });
    }

    if (searchDto.subcategory_id) {
      queryBuilder.andWhere('produto.subcategory_id = :subcategory_id', {
        subcategory_id: searchDto.subcategory_id,
      });
    }

    if (searchDto.subcategory_name) {
      queryBuilder.andWhere('LOWER(subcategory.name) LIKE :subcategory_name', {
        subcategory_name: `%${searchDto.subcategory_name.toLowerCase()}%`,
      });
    }

    if (searchDto.provider_id) {
      queryBuilder.andWhere('produto.provider_id = :provider_id', {
        provider_id: searchDto.provider_id,
      });
    }

    if (searchDto.min_price !== undefined) {
      queryBuilder.andWhere('produto.average_price >= :min_price', {
        min_price: searchDto.min_price,
      });
    }

    if (searchDto.max_price !== undefined) {
      queryBuilder.andWhere('produto.average_price <= :max_price', {
        max_price: searchDto.max_price,
      });
    }

    if (searchDto.country) {
      queryBuilder.andWhere('LOWER(country.name) LIKE :country', {
        country: `%${searchDto.country.toLowerCase()}%`,
      });
    }

    if (searchDto.province) {
      queryBuilder.andWhere('LOWER(province.name) LIKE :province', {
        province: `%${searchDto.province.toLowerCase()}%`,
      });
    }

    if (searchDto.district) {
      queryBuilder.andWhere('LOWER(district.name) LIKE :district', {
        district: `%${searchDto.district.toLowerCase()}%`,
      });
    }

    if (searchDto.city) {
      queryBuilder.andWhere('LOWER(city.name) LIKE :city', {
        city: `%${searchDto.city.toLowerCase()}%`,
      });
    }

    if (searchDto.type) {
      queryBuilder.andWhere('produto.type = :type', { type: searchDto.type });
    }
  }

  async findAll(): Promise<Produtos[]> {
    return await this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.provider', 'provider')
      .leftJoinAndSelect('produto.city', 'city')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('district.province', 'province')
      .leftJoinAndSelect('province.country', 'country')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL')
      .where('produto.deleted_at IS NULL')
      .andWhere('produto.is_available = :isAvailable', { isAvailable: true })
      .orderBy('produto.is_featured', 'DESC')
      .addOrderBy('produto.created_at', 'DESC')
      .addOrderBy('media.is_primary', 'DESC')
      .addOrderBy('media.display_order', 'ASC')
      .getMany();
  }

  async findOne(id: number, userId?: number, req?: any): Promise<Produtos> {
    const produto = await this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.provider', 'provider')
      .leftJoinAndSelect('produto.city', 'city')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('district.province', 'province')
      .leftJoinAndSelect('province.country', 'country')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL')
      .where('produto.id = :id', { id })
      .andWhere('produto.deleted_at IS NULL')
      .andWhere('produto.is_available = :isAvailable', { isAvailable: true })
      .orderBy('media.is_primary', 'DESC')
      .addOrderBy('media.display_order', 'ASC')
      .getOne();

    if (!produto) {
      throw new NotFoundException(`Produto com ID ${id} não encontrado`);
    }


    return produto;
  }

  async incrementView(id: number, userId?: number, req?: any): Promise<void> {
    try {
      const result = await this.produtoRepository
        .createQueryBuilder()
        .update(Produtos)
        .set({ views: () => 'views + 1' })
        .where('id = :id', { id })
        .execute();

      if (result.affected && result.affected > 0) {
        this.metricsService.record({
          metricType: MetricType.PRODUTO_VIEW,
          entityType: 'produto',
          entityId: id,
          userId,
          req,
        });

        try {
          const viewDate = DateUtil.formatToDateString(DateUtil.nowAsDate());
          await this.produtoViewStatRepository.query(
            `INSERT INTO product_view_stats (produto_id, provider_id, view_date, view_count, created_at, updated_at)
             SELECT p.id, p.provider_id, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
             FROM products p
             WHERE p.id = ?
             ON DUPLICATE KEY UPDATE view_count = view_count + 1, updated_at = CURRENT_TIMESTAMP`,
            [viewDate, id],
          );
        } catch (e) {
          void e;
        }
      }
    } catch (error) {
    }
  }

  async getViewsReport(query: ProdutoViewsReportQueryDto): Promise<ProdutoViewsReportRowDto[]> {
    let start: Date;
    let end: Date;

    try {
      start = query.start_date
        ? DateUtil.fromFrontendDate(query.start_date)
        : DateUtil.now().subtract(30, 'days').startOf('day').toDate();
      end = query.end_date
        ? DateUtil.fromFrontendDate(query.end_date)
        : DateUtil.now().endOf('day').toDate();
    } catch (e) {
      throw new BadRequestException('Formato de data inválido. Use YYYY-MM-DD ou ISO 8601');
    }

    if (start.getTime() > end.getTime()) {
      throw new BadRequestException('start_date não pode ser maior que end_date');
    }

    const startDate = DateUtil.formatToDateString(start);
    const endDate = DateUtil.formatToDateString(end);

    const mode = query.mode || ProdutoViewsReportMode.PERIOD;
    const limit = query.limit ?? 10;

    if (mode === ProdutoViewsReportMode.TOP_10_PROVIDERS) {
      const produtoName = query.produto_name?.trim();
      const providerUserName = query.provider_user_name?.trim();
      if (query.produto_id || produtoName) {
        throw new BadRequestException('Filtros de produto não são suportados no modo top10_providers');
      }

      const whereParts: string[] = ['vs.view_date BETWEEN ? AND ?'];
      const params: Array<string | number> = [startDate, endDate];

      if (query.provider_user_id) {
        whereParts.push('provider.owner_user_id = ?');
        params.push(query.provider_user_id);
      }
      if (providerUserName) {
        whereParts.push('owner.name LIKE ?');
        params.push(`%${providerUserName}%`);
      }

      const rows = await this.produtoViewStatRepository.query(
        `SELECT 
           NULL AS produto_id,
           NULL AS produto_name,
           provider.id AS provider_id,
           provider.company_name AS provider_name,
           provider.owner_user_id AS provider_user_id,
           owner.name AS provider_user_name,
           SUM(vs.view_count) AS total_views
         FROM product_view_stats vs
         INNER JOIN providers provider ON provider.id = vs.provider_id
         LEFT JOIN users owner ON owner.id = provider.owner_user_id
         WHERE ${whereParts.join(' AND ')}
         GROUP BY provider.id, provider.company_name, provider.owner_user_id, owner.name
         ORDER BY total_views DESC
         LIMIT ?`,
        [...params, limit],
      );
      return rows.map((r) => ({
        produto_id: null,
        produto_name: null,
        provider_id: parseInt(r.provider_id, 10) || 0,
        provider_user_id: r.provider_user_id != null ? parseInt(r.provider_user_id, 10) : null,
        provider_user_name: r.provider_user_name ?? null,
        provider_name: r.provider_name,
        total_views: parseInt(r.total_views, 10) || 0,
      }));
    }

    const orderBy = mode === ProdutoViewsReportMode.TOP_10_LEAST ? 'ASC' : 'DESC';
    const shouldLimit = mode === ProdutoViewsReportMode.TOP_10_LEAST || mode === ProdutoViewsReportMode.TOP_10_MOST;

    const produtoName = query.produto_name?.trim();
    const providerUserName = query.provider_user_name?.trim();

    const whereParts: string[] = ['vs.view_date BETWEEN ? AND ?'];
    const params: Array<string | number> = [startDate, endDate];

    if (query.search) {
      const search = query.search.trim();
      const isNumeric = !isNaN(Number(search));
      const searchConditions: string[] = [];

      if (isNumeric) {
        searchConditions.push('produto.id = ?');
        params.push(search);
        searchConditions.push('provider.owner_user_id = ?');
        params.push(search);
      }

      searchConditions.push('produto.name LIKE ?');
      params.push(`%${search}%`);
      searchConditions.push('owner.name LIKE ?');
      params.push(`%${search}%`);

      whereParts.push(`(${searchConditions.join(' OR ')})`);
    }

    if (query.produto_id) {
      whereParts.push('produto.id = ?');
      params.push(query.produto_id);
    }
    if (produtoName) {
      whereParts.push('produto.name LIKE ?');
      params.push(`%${produtoName}%`);
    }
    if (query.provider_user_id) {
      whereParts.push('provider.owner_user_id = ?');
      params.push(query.provider_user_id);
    }
    if (providerUserName) {
      whereParts.push('owner.name LIKE ?');
      params.push(`%${providerUserName}%`);
    }

    const rows = await this.produtoViewStatRepository.query(
      `SELECT 
         produto.id AS produto_id,
         produto.name AS produto_name,
         provider.id AS provider_id,
         provider.company_name AS provider_name,
         provider.owner_user_id AS provider_user_id,
         owner.name AS provider_user_name,
         SUM(vs.view_count) AS total_views
       FROM product_view_stats vs
       INNER JOIN products produto ON produto.id = vs.produto_id
       INNER JOIN providers provider ON provider.id = vs.provider_id
       LEFT JOIN users owner ON owner.id = provider.owner_user_id
       WHERE ${whereParts.join(' AND ')}
       GROUP BY produto.id, produto.name, provider.id, provider.company_name, provider.owner_user_id, owner.name
       ORDER BY total_views ${orderBy}
       ${shouldLimit ? 'LIMIT ?' : ''}`,
      shouldLimit ? [...params, limit] : params,
    );
    return rows.map((r) => ({
      produto_id: parseInt(r.produto_id, 10) || 0,
      produto_name: r.produto_name,
      provider_id: parseInt(r.provider_id, 10) || 0,
      provider_user_id: r.provider_user_id != null ? parseInt(r.provider_user_id, 10) : null,
      provider_user_name: r.provider_user_name ?? null,
      provider_name: r.provider_name,
      total_views: parseInt(r.total_views, 10) || 0,
    }));
  }

  private mapToResponseDto(produto: Produtos): ProdutoLocationResponseDto {
    return {
      id: produto.id,
      name: produto.name,
      slug: produto.slug,
      description: produto.description,
      short_description: produto.short_description,
      address: produto.address,
      latitude: produto.latitude,
      longitude: produto.longitude,
      average_price: produto.average_price,
      average_duration: produto.average_duration,
      min_age: produto.min_age,
      max_capacity: produto.max_capacity,
      amenities: produto.amenities,
      type: produto.type,
      is_featured: produto.is_featured,
      booking_url: produto.booking_url,
      cancellation_policy: produto.cancellation_policy,
      category: {
        id: produto.category.id,
        name: produto.category.name,
        description: produto.category.description,
        icon: produto.category.icon,
      },
      subcategory: produto.subcategory ? {
        id: produto.subcategory.id,
        name: produto.subcategory.name,
        description: produto.subcategory.description,
        icon: produto.subcategory.icon,
      } : null,
      provider: {
        id: produto.provider.id,
        company_name: produto.provider.company_name,
        description: produto.provider.description,
        logo: produto.provider.logo,
        is_verified: produto.provider.is_verified,
      },
      location: {
        country: produto.district?.province?.country?.name || null,
        province: produto.district?.province?.name || null,
        district: produto.district?.name || null,
        city: produto.city?.name || null,
      },
      media:
        produto.media?.map((media) => ({
          id: media.id,
          media_type: media.media_type,
          file_path: media.file_path,
          file_name: media.file_name,
          is_primary: media.is_primary,
          caption: media.caption,
          alt_text: media.alt_text,
          display_order: media.display_order,
          mime_type: media.mime_type,
        })) || [],
      primary_image:
        produto.media?.find((media) => media.is_primary)?.file_path ||
        produto.media?.[0]?.file_path ||
        null,
      created_at: produto.created_at,
      start_date: produto.start_date,
      end_date: produto.end_date,
      start_time: produto.start_time,
      end_time: produto.end_time,
      week_days: produto.week_days,
      capacity: produto.capacity,
      price: produto.price,
      requires_payment: produto.requires_payment,
      requires_reservation: produto.requires_reservation,
      requires_checkin: produto.requires_checkin,
      views: produto.views || 0,
    };
  }

  async getMyProducts(providerId: number, filterDto: MyProductsFilterDto): Promise<PaginatedResponseDto<MyProductResponseDto>> {
    const {
      page = 1,
      limit = 10,
      status = ProdutoStatus.ALL,
      search,
      category_id,
      sort_by = 'created_at',
      sort_order = 'DESC'
    } = filterDto;

    const queryBuilder = this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('produto.city', 'city')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('produto.deleted_at IS NULL');

    if (status !== ProdutoStatus.ALL) {
      switch (status) {
        case ProdutoStatus.PUBLISHED:
          queryBuilder.andWhere('produto.is_approved = :isApproved', { isApproved: true })
            .andWhere('produto.is_available = :isAvailable', { isAvailable: true });
          break;
        case ProdutoStatus.PENDING:
          queryBuilder.andWhere('produto.is_approved = :isApproved', { isApproved: false })
            .andWhere('produto.rejection_reason IS NULL');
          break;
        case ProdutoStatus.DRAFT:
          queryBuilder.andWhere('produto.is_approved = :isApproved', { isApproved: false })
            .andWhere('produto.is_available = :isAvailable', { isAvailable: false });
          break;
        case ProdutoStatus.REJECTED:
          queryBuilder.andWhere('produto.is_approved = :isApproved', { isApproved: false })
            .andWhere('produto.rejection_reason IS NOT NULL');
          break;
      }
    }

    if (search) {
      queryBuilder.andWhere('produto.name LIKE :search OR produto.description LIKE :search', {
        search: `%${search}%`
      });
    }

    if (category_id) {
      queryBuilder.andWhere('produto.category_id = :category_id', { category_id });
    }

    queryBuilder.orderBy(`produto.${sort_by}`, sort_order);

    const total = await queryBuilder.getCount();

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const produtos = await queryBuilder.getMany();

    const formattedProdutos = await Promise.all(
      produtos.map(async (produto) => await this.formatMyProductResponse(produto))
    );

    const totalPages = Math.ceil(total / limit);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    return {
      data: formattedProdutos,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasPrevious,
        hasNext,
      },
    };
  }

  private async formatMyProductResponse(produto: Produtos): Promise<MyProductResponseDto> {
    // Buscar estatísticas
    const reviews = await this.reviewRepository.count({
      where: { produto_id: produto.id, deleted_at: IsNull() }
    });

    const bookings = await this.bookingRepository.count({
      where: { produto_id: produto.id, deleted_at: IsNull() }
    });

    const favorites = await this.favoriteRepository.count({
      where: { produto_id: produto.id }
    });

    // Calcular rating médio
    const ratingResult = await this.reviewRepository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .where('review.produto_id = :produtoId', { produtoId: produto.id })
      .andWhere('review.deleted_at IS NULL')
      .getRawOne();

    const averageRating = ratingResult?.average ? parseFloat(ratingResult.average) : 0;

    // Buscar imagens
    const images = await this.mediaRepository.find({
      where: { produto_id: produto.id, deleted_at: IsNull() },
      order: { is_primary: 'DESC', display_order: 'ASC' }
    });

    // Determinar status
    let status = 'draft';
    if (produto.is_approved && produto.is_available) {
      status = 'published';
    } else if (!produto.is_approved && produto.rejection_reason) {
      status = 'rejected';
    } else if (!produto.is_approved && !produto.rejection_reason) {
      status = 'pending';
    }

    return {
      id: produto.id,
      name: produto.name,
      slug: produto.slug,
      short_description: produto.short_description,
      description: produto.description,
      address: produto.address,
      average_price: produto.average_price,
      average_duration: produto.average_duration,
      type: produto.type,
      is_available: produto.is_available,
      is_featured: produto.is_featured,
      is_approved: produto.is_approved,
      approval_date: produto.approval_date,
      rejection_reason: produto.rejection_reason,
      created_at: produto.created_at,
      updated_at: produto.updated_at,
      start_date: produto.start_date,
      end_date: produto.end_date,
      start_time: produto.start_time,
      end_time: produto.end_time,
      week_days: produto.week_days,
      capacity: produto.capacity,
      price: produto.price,
      requires_payment: produto.requires_payment,
      requires_reservation: produto.requires_reservation,
      requires_checkin: produto.requires_checkin,
      stats: {
        views: produto['views'] || 0,
        favorites: favorites,
        bookings: bookings,
        reviews: reviews,
        average_rating: averageRating,
      },
      category: {
        id: produto.category.id,
        name: produto.category.name,
        slug: produto.category.name.toLowerCase().replace(/\s+/g, '-'),
      },
      subcategory: produto.subcategory ? {
        id: produto.subcategory.id,
        name: produto.subcategory.name,
      } : null,
      district: produto.district ? {
        id: produto.district.id,
        name: produto.district.name,
      } : null,
      city: produto.city ? {
        id: produto.city.id,
        name: produto.city.name,
      } : null,
      images: images.map(img => ({
        id: img.id,
        url: img.file_path,
        is_main: img.is_primary === 1,
        created_at: img.created_at,
      })),
      status: status,
    };
  }


  async getProviderProducts(providerId: number, filterDto: ProviderProductsFilterDto): Promise<PaginatedResponseDto<ProviderProductResponseDto>> {
    const {
      page = 1,
      limit = 10,
      status = ProviderProductStatus.ALL,
      search,
      category_id,
      type,
      min_price,
      max_price,
      sort_by = 'created_at',
      sort_order = 'DESC'
    } = filterDto;

    // Construir query builder com join do provider para verificar se existe
    const queryBuilder = this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.provider', 'provider')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('produto.city', 'city')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL')
      .where('produto.provider_id = :providerId', { providerId })
      .andWhere('produto.deleted_at IS NULL');

    if (status !== ProviderProductStatus.ALL) {
      switch (status) {
        case ProviderProductStatus.PUBLISHED:
          queryBuilder.andWhere('produto.is_approved = :isApproved', { isApproved: true })
            .andWhere('produto.is_available = :isAvailable', { isAvailable: true });
          break;
        case ProviderProductStatus.PENDING:
          queryBuilder.andWhere('produto.is_approved = :isApproved', { isApproved: false })
            .andWhere('produto.rejection_reason IS NULL');
          break;
        case ProviderProductStatus.DRAFT:
          queryBuilder.andWhere('produto.is_approved = :isApproved', { isApproved: false })
            .andWhere('produto.is_available = :isAvailable', { isAvailable: false });
          break;
        case ProviderProductStatus.REJECTED:
          queryBuilder.andWhere('produto.is_approved = :isApproved', { isApproved: false })
            .andWhere('produto.rejection_reason IS NOT NULL');
          break;
      }
    }

    // Aplicar filtros de busca
    if (search) {
      queryBuilder.andWhere('produto.name LIKE :search OR produto.description LIKE :search', {
        search: `%${search}%`
      });
    }

    if (category_id) {
      queryBuilder.andWhere('produto.category_id = :category_id', { category_id });
    }

    if (type) {
      queryBuilder.andWhere('produto.type = :type', { type });
    }

    if (min_price !== undefined) {
      queryBuilder.andWhere('produto.average_price >= :min_price', { min_price });
    }

    if (max_price !== undefined) {
      queryBuilder.andWhere('produto.average_price <= :max_price', { max_price });
    }

    queryBuilder.orderBy(`produto.${sort_by}`, sort_order);

    const total = await queryBuilder.getCount();

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const produtos = await queryBuilder.getMany();

    const formattedProdutos = await Promise.all(
      produtos.map(async (produto) => await this.formatProviderProductResponse(produto))
    );

    const totalPages = Math.ceil(total / limit);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    return {
      data: formattedProdutos,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasPrevious,
        hasNext,
      },
    };
  }

  private async formatProviderProductResponse(produto: Produtos): Promise<ProviderProductResponseDto> {
    // Buscar estatísticas
    const reviews = await this.reviewRepository.count({
      where: { produto_id: produto.id, deleted_at: IsNull() }
    });

    const bookings = await this.bookingRepository.count({
      where: { produto_id: produto.id, deleted_at: IsNull() }
    });

    const favorites = await this.favoriteRepository.count({
      where: { produto_id: produto.id }
    });

    // Calcular rating médio
    const ratingResult = await this.reviewRepository
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .where('review.produto_id = :produtoId', { produtoId: produto.id })
      .andWhere('review.deleted_at IS NULL')
      .getRawOne();

    const averageRating = ratingResult?.average ? parseFloat(ratingResult.average) : 0;

    // Buscar imagens
    const images = await this.mediaRepository.find({
      where: { produto_id: produto.id, deleted_at: IsNull() },
      order: { is_primary: 'DESC', display_order: 'ASC' }
    });

    // Determinar status
    let status = 'draft';
    if (produto.is_approved && produto.is_available) {
      status = 'published';
    } else if (!produto.is_approved && produto.rejection_reason) {
      status = 'rejected';
    } else if (!produto.is_approved && !produto.rejection_reason) {
      status = 'pending';
    }

    return {
      id: produto.id,
      name: produto.name,
      slug: produto.slug,
      short_description: produto.short_description,
      description: produto.description,
      address: produto.address,
      average_price: produto.average_price,
      average_duration: produto.average_duration,
      type: produto.type,
      is_available: produto.is_available,
      is_featured: produto.is_featured,
      is_approved: produto.is_approved,
      approval_date: produto.approval_date,
      rejection_reason: produto.rejection_reason,
      created_at: produto.created_at,
      updated_at: produto.updated_at,
      requires_payment: produto.requires_payment,
      requires_reservation: produto.requires_reservation,
      requires_checkin: produto.requires_checkin,
      stats: {
        views: produto['views'] || 0,
        favorites: favorites,
        bookings: bookings,
        reviews: reviews,
        average_rating: averageRating,
      },
      category: {
        id: produto.category.id,
        name: produto.category.name,
        slug: produto.category.name.toLowerCase().replace(/\s+/g, '-'),
      },
      subcategory: produto.subcategory ? {
        id: produto.subcategory.id,
        name: produto.subcategory.name,
      } : null,
      district: produto.district ? {
        id: produto.district.id,
        name: produto.district.name,
      } : null,
      city: produto.city ? {
        id: produto.city.id,
        name: produto.city.name,
      } : null,
      images: images.map(img => ({
        id: img.id,
        url: img.file_path,
        is_main: img.is_primary === 1,
        created_at: img.created_at,
      })),
      status: status,
    };
  }

  async getAuxiliaryServices(produtoId: number) {
    // Buscar o produto base
    const baseProduto = await this.produtoRepository.findOne({
      where: { id: produtoId, deleted_at: IsNull() },
      relations: ['district', 'city', 'category'],
    });

    if (!baseProduto) {
      throw new NotFoundException('Produto não encontrado');
    }

    // Buscar produtos na mesma localização (mesmo district)
    const auxiliaryProducts = await this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.provider', 'provider')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL')
      .where('produto.id != :produtoId', { produtoId })
      .andWhere('produto.district_id = :districtId', { districtId: baseProduto.district_id })
      .andWhere('produto.is_available = :isAvailable', { isAvailable: true })
      .andWhere('produto.is_approved = :isApproved', { isApproved: true })
      .andWhere('produto.deleted_at IS NULL')
      .orderBy('media.is_primary', 'DESC')
      .addOrderBy('media.display_order', 'ASC')
      .getMany();

    // Organizar por categoria
    const servicesByCategory = {};

    auxiliaryProducts.forEach(produto => {
      const categoryName = produto.category.name;
      if (!servicesByCategory[categoryName]) {
        servicesByCategory[categoryName] = [];
      }

      servicesByCategory[categoryName].push({
        id: produto.id,
        name: produto.name,
        description: produto.description,
        short_description: produto.short_description,
        average_price: produto.average_price,
        average_duration: produto.average_duration,
        address: produto.address,
        type: produto.type,
        provider: {
          id: produto.provider.id,
          company_name: produto.provider.company_name,
        },
        media: produto.media.map(media => ({
          id: media.id,
          url: media.file_path,
          type: media.media_type,
          is_primary: media.is_primary === 1,
        })),
        distance: this.calculateDistance(
          baseProduto.latitude, baseProduto.longitude,
          produto.latitude, produto.longitude
        ),
      });
    });

    // Ordenar por distância e limitar a 5 por categoria
    Object.keys(servicesByCategory).forEach(category => {
      servicesByCategory[category].sort((a, b) => a.distance - b.distance);
      servicesByCategory[category] = servicesByCategory[category].slice(0, 5);
    });

    return {
      base_product: {
        id: baseProduto.id,
        name: baseProduto.name,
        category: baseProduto.category.name,
        location: {
          district: baseProduto.district?.name,
          city: baseProduto.city?.name,
        },
      },
      auxiliary_services: servicesByCategory,
      total_categories: Object.keys(servicesByCategory).length,
      total_services: Object.values(servicesByCategory).reduce((sum: number, services: any[]) => sum + services.length, 0),
    };
  }

  async getSimilarProducts(produtoId: number) {
    // Buscar o produto base
    const baseProduto = await this.produtoRepository.findOne({
      where: { id: produtoId, deleted_at: IsNull() },
      relations: ['category', 'provider'],
    });

    if (!baseProduto) {
      throw new NotFoundException('Produto não encontrado');
    }

    const similarProducts = await this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.provider', 'provider')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL')
      .where('produto.id != :produtoId', { produtoId })
      .andWhere(
        '(produto.provider_id = :providerId OR produto.category_id = :categoryId)',
        {
          providerId: baseProduto.provider_id,
          categoryId: baseProduto.category_id
        }
      )
      .andWhere('produto.is_available = :isAvailable', { isAvailable: true })
      .andWhere('produto.is_approved = :isApproved', { isApproved: true })
      .andWhere('produto.deleted_at IS NULL')
      .orderBy('media.is_primary', 'DESC')
      .addOrderBy('media.display_order', 'ASC')
      .limit(10)
      .getMany();

    // Calcular similaridade e ordenar
    const productsWithSimilarity = similarProducts.map(produto => {
      let similarityScore = 0;

      // Mesmo provedor: +3 pontos
      if (produto.provider_id === baseProduto.provider_id) {
        similarityScore += 3;
      }

      // Mesma categoria: +2 pontos
      if (produto.category_id === baseProduto.category_id) {
        similarityScore += 2;
      }

      // Preço similar (±20%): +1 ponto
      if (baseProduto.average_price && produto.average_price) {
        const priceDiff = Math.abs(baseProduto.average_price - produto.average_price) / baseProduto.average_price;
        if (priceDiff <= 0.2) {
          similarityScore += 1;
        }
      }

      return {
        id: produto.id,
        name: produto.name,
        description: produto.description,
        short_description: produto.short_description,
        average_price: produto.average_price,
        average_duration: produto.average_duration,
        type: produto.type,
        similarity_score: similarityScore,
        similarity_reasons: this.getSimilarityReasons(produto, baseProduto),
        provider: {
          id: produto.provider.id,
          company_name: produto.provider.company_name,
        },
        category: {
          id: produto.category.id,
          name: produto.category.name,
        },
        media: produto.media.map(media => ({
          id: media.id,
          url: media.file_path,
          type: media.media_type,
          is_primary: media.is_primary === 1,
        })),
      };
    });

    // Ordenar por score de similaridade
    productsWithSimilarity.sort((a, b) => b.similarity_score - a.similarity_score);

    return {
      base_product: {
        id: baseProduto.id,
        name: baseProduto.name,
        category: baseProduto.category.name,
        provider: baseProduto.provider.company_name,
      },
      similar_products: productsWithSimilarity.slice(0, 8),
      total_found: productsWithSimilarity.length,
    };
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    if (!lat1 || !lon1 || !lat2 || !lon2) {
      return 0;
    }

    const R = 6371; // Raio da Terra em km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c; // Distância em km

    return Math.round(distance * 100) / 100;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }

  private getSimilarityReasons(produto: Produtos, baseProduto: Produtos): string[] {
    const reasons: string[] = [];

    if (produto.provider_id === baseProduto.provider_id) {
      reasons.push('Mesmo provedor');
    }

    if (produto.category_id === baseProduto.category_id) {
      reasons.push('Mesma categoria');
    }

    if (baseProduto.average_price && produto.average_price) {
      const priceDiff = Math.abs(baseProduto.average_price - produto.average_price) / baseProduto.average_price;
      if (priceDiff <= 0.2) {
        reasons.push('Preço similar');
      }
    }

    return reasons;
  }

  async getCategoriesWithCount() {
    // Primeiro, vamos buscar todas as categorias ativas
    const categories = await this.categoryRepository
      .createQueryBuilder('category')
      .select([
        'category.id',
        'category.name',
        'category.description',
        'category.icon',
        'category.is_active'
      ])
      .where('category.deleted_at IS NULL')
      .orderBy('category.name', 'ASC')
      .getMany();

    // Agora vamos contar os produtos para cada categoria
    const categoriesWithCount = await Promise.all(
      categories.map(async (category) => {
        const productCount = await this.produtoRepository
          .createQueryBuilder('produto')
          .where('produto.category_id = :categoryId', { categoryId: category.id })
          .andWhere('produto.deleted_at IS NULL')
          .andWhere('produto.is_available = :isAvailable', { isAvailable: true })
          .andWhere('produto.is_approved = :isApproved', { isApproved: true })
          .getCount();

        return {
          id: category.id,
          name: category.name,
          description: category.description,
          icon: category.icon,
          color: null,
          is_active: Boolean(category.is_active),
          product_count: productCount
        };
      })
    );

    return categoriesWithCount;
  }

  async getMostViewedProducts(limit: number = 10): Promise<ProdutoLocationResponseDto[]> {
    const produtos = await this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.provider', 'provider')
      .leftJoinAndSelect('produto.city', 'city')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('district.province', 'province')
      .leftJoinAndSelect('province.country', 'country')
      .leftJoinAndSelect('produto.media', 'media', 'media.deleted_at IS NULL')
      .where('produto.deleted_at IS NULL')
      .andWhere('produto.is_available = :isAvailable', { isAvailable: true })
      .andWhere('produto.is_approved = :isApproved', { isApproved: true })
      .orderBy('produto.views', 'DESC')
      .limit(limit)
      .getMany();

    return produtos.map((produto) => this.mapToResponseDto(produto));
  }



  private async processImageUpdates(produtoId: number, images: string[], mainImage?: string): Promise<void> {
    try {
      // Deletar imagens antigas do produto (soft delete ou hard delete conforme necessário)
      await this.mediaRepository
        .createQueryBuilder()
        .update(Media)
        .set({ deleted_at: new Date() })
        .where('produto_id = :produtoId', { produtoId })
        .andWhere('entity_type = :entityType', { entityType: MediaEntityType.PRODUTO })
        .execute();

      const mediaEntities: Media[] = [];
      
      for (let i = 0; i < images.length; i++) {
        const imageUrl = images[i];
        let filePath: string;

        // Verificar se é URL do servidor ou base64
        if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
          // É uma URL - copiar arquivo físico
          filePath = await this.copyImageFromUrl(imageUrl, produtoId, i);
        } else if (imageUrl.startsWith('data:image')) {
          // É base64 - salvar como novo arquivo
          filePath = await this.saveBase64Image(imageUrl, produtoId, i);
        } else if (imageUrl.startsWith('uploads/')) {
          // É um caminho relativo - copiar arquivo
          filePath = await this.copyImageFromPath(imageUrl, produtoId, i);
        } else {
          console.warn(`Formato de imagem não reconhecido: ${imageUrl.substring(0, 50)}...`);
          continue;
        }

        // Determinar se é imagem principal
        const isPrimary = mainImage ? imageUrl === mainImage : i === 0;

        // Criar entidade media
        const mediaEntity = this.mediaRepository.create({
          produto_id: produtoId,
          entity_type: MediaEntityType.PRODUTO,
          media_type: MediaType.PHOTO,
          file_path: filePath,
          file_name: path.basename(filePath),
          is_primary: isPrimary ? 1 : 0,
          display_order: i,
          mime_type: 'image/jpeg',
          alt_text: `Produto ${produtoId} - Imagem ${i + 1}`,
        });

        mediaEntities.push(mediaEntity);
      }

      // Salvar todas as entidades media
      if (mediaEntities.length > 0) {
        await this.mediaRepository.save(mediaEntities);
      }
    } catch (error) {
      console.error('Erro ao processar imagens no update:', error);
      throw new Error(`Erro ao processar imagens: ${error.message}`);
    }
  }

  private async copyImageFromUrl(url: string, produtoId: number, index: number): Promise<string> {
    try {
      const urlObj = new URL(url);
      const relativePath = urlObj.pathname.substring(1); // Remove '/' inicial
      
      return await this.copyImageFromPath(relativePath, produtoId, index);
    } catch (error) {
      console.error('Erro ao copiar imagem da URL:', error);
      throw error;
    }
  }

  private async copyImageFromPath(sourcePath: string, produtoId: number, index: number): Promise<string> {
    try {
      const uploadDir = path.resolve(process.cwd(), 'uploads');
      const sourceFullPath = path.resolve(process.cwd(), sourcePath);

      // Verificar se o arquivo de origem existe
      if (!fs.existsSync(sourceFullPath)) {
        throw new Error(`Arquivo de origem não encontrado: ${sourceFullPath}`);
      }

      // Gerar novo nome de arquivo
      const sourceExtension = path.extname(sourceFullPath);
      const newFileName = `produto_${produtoId}_${DateUtil.now().valueOf()}_${index}${sourceExtension}`;
      const destinationFullPath = path.join(uploadDir, newFileName);

      // Copiar arquivo
      fs.copyFileSync(sourceFullPath, destinationFullPath);

      // Retornar caminho relativo
      return `uploads/${newFileName}`;
    } catch (error) {
      console.error('Erro ao copiar imagem:', error);
      throw error;
    }
  }

  async updateProduto(id: number, updateDto: UpdateProdutoDto, userId?: number): Promise<MyProductResponseDto> {
    // Primeiro verifica se o produto existe e não está deletado
    const produto = await this.produtoRepository
      .createQueryBuilder('produto')
      .where('produto.id = :id', { id })
      .andWhere('produto.deleted_at IS NULL')
      .getOne();

    if (!produto) {
      throw new NotFoundException(`Produto com ID ${id} não encontrado ou já foi deletado`);
    }

    // Verifica se o usuário tem permissão para atualizar o produto (se userId for fornecido)
    if (userId) {
      const providerUser = await this.getProviderUserByUserId(userId);
      if (!providerUser || produto.provider_id !== providerUser.provider_id) {
        throw new NotFoundException('Produto não encontrado ou você não tem permissão para atualizá-lo');
      }
    }

    const updateData = { ...updateDto };
    
    // Processar imagens se fornecidas (URLs ou base64)
    const imagesToProcess = (updateData as any).images;
    const mainImage = (updateData as any).main_image;

    delete (updateData as any).images;
    delete (updateData as any).main_image;


    if ('city_id' in updateData && (updateData.city_id === 0 || updateData.city_id === null)) {
      (updateData as any).city_id = null;
    }
    if ('district_id' in updateData && (updateData.district_id === 0 || updateData.district_id === null)) {
      (updateData as any).district_id = null;
    }
    if ('subcategory_id' in updateData && (updateData.subcategory_id === 0 || updateData.subcategory_id === null)) {
      (updateData as any).subcategory_id = null;
    }

    // Atualiza o produto
    await this.produtoRepository
      .createQueryBuilder()
      .update(Produtos)
      .set({
        ...updateData,
        updated_at: new Date()
      })
      .where('id = :id', { id })
      .execute();

    // Processar imagens se fornecidas
    if (imagesToProcess && Array.isArray(imagesToProcess) && imagesToProcess.length > 0) {
      await this.processImageUpdates(id, imagesToProcess, mainImage);
    }

    // Busca o produto atualizado
    const updatedProduto = await this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.city', 'city')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('produto.media', 'media')
      .where('produto.id = :id', { id })
      .getOne();

    if (!updatedProduto) {
      throw new NotFoundException('Produto não encontrado após atualização');
    }

    return this.formatMyProductResponse(updatedProduto);
  }

  async softDelete(id: number, deletedBy?: number): Promise<void> {
    const produto = await this.produtoRepository
      .createQueryBuilder('produto')
      .where('produto.id = :id', { id })
      .andWhere('produto.deleted_at IS NULL')
      .getOne();

    if (!produto) {
      throw new NotFoundException(`Produto com ID ${id} não encontrado ou já foi deletado`);
    }

    await this.produtoRepository
      .createQueryBuilder()
      .update(Produtos)
      .set({ 
        deleted_at: new Date(),
        deleted_by: deletedBy
      })
      .where('id = :id', { id })
      .execute();
  }

  async updateAvailability(id: number, isAvailable: boolean, userId?: number): Promise<MyProductResponseDto> {

    const produto = await this.produtoRepository
      .createQueryBuilder('produto')
      .where('produto.id = :id', { id })
      .andWhere('produto.deleted_at IS NULL')
      .getOne();

    if (!produto) {
      throw new NotFoundException(`Produto com ID ${id} não encontrado ou já foi deletado`);
    }

    // Verifica propriedade
    if (userId) {
      const providerUser = await this.getProviderUserByUserId(userId);
      if (!providerUser || produto.provider_id !== providerUser.provider_id) {
        throw new NotFoundException('Produto não encontrado ou você não tem permissão para atualizá-lo');
      }
    }

    await this.produtoRepository
      .createQueryBuilder()
      .update(Produtos)
      .set({ is_available: isAvailable, updated_at: new Date() })
      .where('id = :id', { id })
      .execute();

    const updatedProduto = await this.produtoRepository
      .createQueryBuilder('produto')
      .leftJoinAndSelect('produto.category', 'category')
      .leftJoinAndSelect('produto.subcategory', 'subcategory')
      .leftJoinAndSelect('produto.city', 'city')
      .leftJoinAndSelect('produto.district', 'district')
      .leftJoinAndSelect('produto.media', 'media')
      .where('produto.id = :id', { id })
      .getOne();

    if (!updatedProduto) {
      throw new NotFoundException('Produto não encontrado após atualização');
    }
    return this.formatMyProductResponse(updatedProduto);
  }

}
