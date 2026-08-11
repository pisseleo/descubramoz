import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Query,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  UseInterceptors,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  Req,
  UploadedFiles,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags, ApiBearerAuth, ApiParam, ApiConsumes } from '@nestjs/swagger';
import { ProdutosService } from './produtos.service';
import { ProdutosSearchDto } from './dto/produtos-search.dto';
import { ProdutoLocationResponseDto } from './dto/produto-location-response.dto';
import { MyProductsFilterDto } from './dto/my-products-filter.dto';
import { CreateProdutoWithImagesDto } from './dto/create-produto-with-images.dto';
import { UpdateProdutoDto } from './dto/update-produto.dto';
import { MyProductResponseDto } from './dto/my-product-response.dto';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { ProviderProductsFilterDto } from './dto/provider-products-filter.dto';
import { ProviderProductResponseDto } from './dto/provider-product-response.dto';
import { CategoryWithCountResponseDto } from './dto/category-with-count-response.dto';
import { ProdutoViewsReportQueryDto, ProdutoViewsReportRowDto } from './dto/produto-views-report.dto';
import { AuthGuard } from '@nestjs/passport';
import { ProviderGuard } from '../auth/guards/provider.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../../entities/user.entity';
import { CleanDataInterceptor } from './interceptors/clean-data.interceptor';
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { 
  ResourceNotFoundException, 
  ValidationException,
  BusinessLogicException 
} from '../../common/exceptions/business.exceptions';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';

@ApiTags('produtos')
@Controller('produtos')
export class ProdutosController {
  constructor(private readonly produtosService: ProdutosService) {}

  @Get('search')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Busca avançada de produtos',
    description: 'Busca produtos com múltiplos filtros e opções de ordenação',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resultados da busca com paginação',
    type: [ProdutoLocationResponseDto],
  })
  async searchProdutos(
    @Query() searchDto: ProdutosSearchDto,
    @Req() req?: any,
  ) {
    try {
      if (searchDto.limit && (searchDto.limit <= 0 || searchDto.limit > 100)) {
        throw new ValidationException(
          'Limite deve estar entre 1 e 100',
          { providedLimit: searchDto.limit, minLimit: 1, maxLimit: 100 }
        );
      }

      if (searchDto.page && searchDto.page <= 0) {
        throw new ValidationException(
          'Página deve ser maior que zero',
          { providedPage: searchDto.page }
        );
      }

      if (searchDto.min_price && searchDto.max_price && searchDto.min_price > searchDto.max_price) {
      throw new ValidationException(
        'Preço mínimo não pode ser maior que o preço máximo',
        { min_price: searchDto.min_price, max_price: searchDto.max_price }
      );
      }

      // Pega o usuário da request se existir (opcional, não requer autenticação)
      const userId = req?.user?.id || null;

      return await this.produtosService.searchProdutos(searchDto, userId, req);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro na busca de produtos',
        { searchParams: searchDto, originalError: error.message }
      );
    }
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar todos os produtos' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de produtos' })
  findAll() {
    return this.produtosService.findAll();
  }

  @Get('categories')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Listar categorias com contagem de produtos',
    description: 'Retorna todas as categorias com o número de produtos em cada uma'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Lista de categorias com contagem de produtos',
    type: [CategoryWithCountResponseDto]
  })
  async getCategoriesWithCount(): Promise<CategoryWithCountResponseDto[]> {
    return this.produtosService.getCategoriesWithCount();
  }



  @Get('most-viewed')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar produtos mais vistos',
    description: 'Retorna os produtos mais visualizados com limite padrão de 10'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de produtos mais vistos'
  })
  async getMostViewedProducts(@Query('limit') limit?: string) {
    try {
      const parsedLimit = limit ? parseInt(limit, 10) : 10;
      
      if (limit && (isNaN(parsedLimit) || parsedLimit <= 0)) {
        throw new ValidationException(
          'Limite deve ser um número válido maior que zero',
          { providedLimit: limit }
        );
      }
      
      if (parsedLimit > 100) {
        throw new ValidationException(
          'Limite máximo permitido é 100 produtos',
          { providedLimit: parsedLimit, maxLimit: 100 }
        );
      }
      
      const validLimit = Math.min(parsedLimit, 100);
      return await this.produtosService.getMostViewedProducts(validLimit);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro ao buscar produtos mais vistos',
        { limit, originalError: error.message }
      );
    }
  }

  @Get('views/report')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Relatório de visualizações de produtos',
    description: 'Retorna dados do produto e do provider (inclui owner) e total de visualizações com filtros',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Relatório de visualizações',
    type: [ProdutoViewsReportRowDto],
  })
  async getViewsReport(@Query() query: ProdutoViewsReportQueryDto) {
    return this.produtosService.getViewsReport(query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Buscar produto por ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Produto encontrado' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Produto não encontrado' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'ID inválido' })
  async findOne(
    @Param('id') id: string,
    @Req() req?: any,
  ) {
    const numericId = parseInt(id, 10);
    if (isNaN(numericId) || numericId <= 0) {
      throw new ValidationException(
        'ID do produto deve ser um número válido maior que zero',
        { providedId: id }
      );
    }
    
    try {
      // Pega o usuário da request se existir (opcional, não requer autenticação)
      const userId = req?.user?.id || null;

      const produto = await this.produtosService.findOne(numericId, userId, req);
      if (!produto) {
        throw new ResourceNotFoundException(
          'Produto',
          numericId.toString()
        );
      }
      return produto;
    } catch (error) {
      if (error instanceof ResourceNotFoundException || error instanceof ValidationException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro interno ao buscar produto',
        { productId: numericId, originalError: error.message }
      );
    }
  }

  @Post(':id/view')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Incrementar visualizações do produto' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Views incrementadas (sem conteúdo)' })
  async incrementView(
    @Param('id') id: string,
    @Req() req: any,
  ) {
    const numericId = parseInt(id, 10);
    if (isNaN(numericId) || numericId <= 0) {
      // Não lançar erro; apenas retornar sem conteúdo
      return;
    }
    const userId = req?.user?.id || null;
    await this.produtosService.incrementView(numericId, userId, req);
    return;
  }

  @Get('provider/my-products')
  @UseGuards(AuthGuard('jwt'), ProviderGuard)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Listar produtos do provider logado com filtros e paginação',
    description: 'Endpoint protegido que requer autenticação e associação com provider'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Lista paginada de produtos do provider',
    type: PaginatedResponseDto<MyProductResponseDto>
  })
  async getMyProducts(
    @GetUser() user: User,
    @Query() filterDto: MyProductsFilterDto
  ) {
    try {
      if (!user || !user.id) {
        throw new ValidationException(
          'Usuário não identificado',
          { userId: user?.id }
        );
      }

      // Buscar o provider_id do usuário através da tabela provider_users
      const providerUser = await this.produtosService.getProviderUserByUserId(user.id);
      if (!providerUser) {
        throw new ResourceNotFoundException(
          'Provider',
          user.id.toString()
        );
      }
      
      const providerId = providerUser.provider_id;
      return await this.produtosService.getMyProducts(providerId, filterDto);
    } catch (error) {
      if (error instanceof ResourceNotFoundException || error instanceof ValidationException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro ao buscar seus produtos',
        { userId: user?.id, originalError: error.message }
      );
    }
  }

  @Post('provider/create')
  @UseGuards(AuthGuard('jwt'), ProviderGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('images', 10, {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
    CleanDataInterceptor,
  )
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Criar novo produto com imagens',
    description: 'Cria um novo produto para o provider logado com imagens via multipart/form-data (files)'
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Produto criado com sucesso',
    type: MyProductResponseDto
  })
  async createWithImages(
    @GetUser() user: User,
    @Body() createDto: CreateProdutoWithImagesDto,
    @UploadedFiles() images?: Array<Express.Multer.File>,
  ) {
    try {
      if (!user || !user.id) {
        throw new ValidationException(
          'Usuário não identificado',
          { userId: user?.id }
        );
      }

      if (!createDto.name || createDto.name.trim().length === 0) {
        throw new ValidationException(
          'Nome do produto é obrigatório',
          { providedName: createDto.name }
        );
      }

      // Validar preço apenas se fornecido
      if (createDto.price !== undefined && createDto.price !== null && createDto.price <= 0) {
        throw new ValidationException(
          'Preço deve ser maior que zero quando fornecido',
          { providedPrice: createDto.price }
        );
      }

      // Buscar o provider_id do usuário através da tabela provider_users
      const providerUser = await this.produtosService.getProviderUserByUserId(user.id);
      if (!providerUser) {
        throw new ResourceNotFoundException(
          'Provider',
          user.id.toString()
        );
      }
      
      const providerId = providerUser.provider_id;
      const files = images || [];
      const totalSize = files.reduce((sum, f) => sum + (f?.size || 0), 0);
      if (totalSize > 50 * 1024 * 1024) {
        throw new ValidationException('Tamanho total das imagens excede o limite de 50MB');
      }
      for (const file of files) {
        const mime = file?.mimetype || '';
        if (!mime.startsWith('image/')) {
          throw new ValidationException('Apenas ficheiros de imagem são permitidos');
        }
      }

      if (files.length === 0 && (!createDto.images || createDto.images.length === 0)) {
        throw new ValidationException('Pelo menos uma imagem é obrigatória');
      }

      return await this.produtosService.createWithImages(providerId, createDto, files);
    } catch (error) {
      if (error instanceof ResourceNotFoundException || error instanceof ValidationException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro ao criar produto',
        { userId: user?.id, productData: createDto, originalError: error.message }
      );
    }
  }

  @Post('provider/duplicate/:id')
  @UseGuards(AuthGuard('jwt'), ProviderGuard)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Duplicar um produto existente',
    description: 'Cria uma cópia de um produto existente, copiando todos os dados e imagens, mas com novo nome e slug.'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do produto a ser duplicado',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Produto duplicado com sucesso',
    type: MyProductResponseDto
  })
  async duplicateProduct(
    @GetUser() user: User,
    @Param('id') id: string
  ) {
    try {
      const productId = parseInt(id, 10);
      if (isNaN(productId) || productId <= 0) {
        throw new ValidationException(
          'ID do produto deve ser um número válido maior que zero',
          { providedId: id }
        );
      }

      if (!user || !user.id) {
        throw new ValidationException(
          'Usuário não identificado',
          { userId: user?.id }
        );
      }

      const providerUser = await this.produtosService.getProviderUserByUserId(user.id);
      if (!providerUser) {
        throw new ResourceNotFoundException(
          'Provider',
          user.id.toString()
        );
      }
      
      const providerId = providerUser.provider_id;
      return await this.produtosService.duplicateProduct(providerId, productId);
    } catch (error) {
      if (error instanceof ResourceNotFoundException || error instanceof ValidationException) {
        throw error;
      }
      if (error instanceof NotFoundException) {
          throw error;
      }
      throw new BusinessLogicException(
        'Erro ao duplicar produto',
        { userId: user?.id, productId: id, originalError: error.message }
      );
    }
  }

  @Get('provider/:providerId/products')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar produtos de um provider específico',
    description: 'Lista todos os produtos de um provider com filtros e paginação'
  })
  @ApiParam({
    name: 'providerId',
    description: 'ID do provider',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista paginada de produtos do provider',
    type: PaginatedResponseDto<ProviderProductResponseDto>
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Provider não encontrado'
  })
  async getProviderProducts(
    @Param('providerId') providerId: string,
    @Query() filterDto: ProviderProductsFilterDto
  ) {
    try {
      const numericProviderId = parseInt(providerId, 10);
      if (isNaN(numericProviderId) || numericProviderId <= 0) {
        throw new ValidationException(
          'ID do provider deve ser um número válido maior que zero',
          { providedProviderId: providerId }
        );
      }

      const result = await this.produtosService.getProviderProducts(numericProviderId, filterDto);
      
      // Retorna lista vazia se não houver produtos - isso não é um erro!
      
      return result;
    } catch (error) {
      if (error instanceof ResourceNotFoundException || error instanceof ValidationException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro ao buscar produtos do provider',
        { providerId, originalError: error.message }
      );
    }
  }

  @Get(':id/auxiliary-services')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Buscar serviços auxiliares para um produto',
    description: 'Retorna produtos recomendados na mesma localização (hospedagem, transporte, comida, etc.)'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do produto base',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de serviços auxiliares organizados por categoria',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Produto não encontrado'
  })
  async getAuxiliaryServices(@Param('id') id: string) {
    try {
      const numericId = parseInt(id, 10);
      if (isNaN(numericId) || numericId <= 0) {
        throw new ValidationException(
          'ID do produto deve ser um número válido maior que zero',
          { providedId: id }
        );
      }

      const result = await this.produtosService.getAuxiliaryServices(numericId);
      if (!result) {
        throw new ResourceNotFoundException(
          'Produto',
          numericId.toString()
        );
      }
      
      return result;
    } catch (error) {
      if (error instanceof ResourceNotFoundException || error instanceof ValidationException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro ao buscar serviços auxiliares',
        { productId: id, originalError: error.message }
      );
    }
  }

  @Get(':id/similar-products')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Buscar produtos similares',
    description: 'Retorna produtos similares do mesmo provedor ou com características similares'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do produto base',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de produtos similares',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Produto não encontrado'
  })
  async getSimilarProducts(@Param('id') id: string) {
    try {
      const numericId = parseInt(id, 10);
      if (isNaN(numericId) || numericId <= 0) {
        throw new ValidationException(
          'ID do produto deve ser um número válido maior que zero',
          { providedId: id }
        );
      }

      const result = await this.produtosService.getSimilarProducts(numericId);
      if (!result) {
        throw new ResourceNotFoundException(
          'Produto',
          numericId.toString()
        );
      }
      
      return result;
    } catch (error) {
      if (error instanceof ResourceNotFoundException || error instanceof ValidationException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro ao buscar produtos similares',
        { productId: id, originalError: error.message }
      );
    }
  }

  @Put(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Atualizar produto',
    description: 'Atualiza um produto existente. Apenas o proprietário do produto pode atualizá-lo.'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do produto a ser atualizado',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Produto atualizado com sucesso',
    type: MyProductResponseDto
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Produto não encontrado ou você não tem permissão para atualizá-lo'
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Dados inválidos'
  })
  async updateProduto(
    @Param('id') id: string,
    @Body() updateDto: UpdateProdutoDto,
    @GetUser() user: User
  ) {
    try {
      const numericId = parseInt(id, 10);
      if (isNaN(numericId) || numericId <= 0) {
        throw new ValidationException(
          'ID do produto deve ser um número válido maior que zero',
          { providedId: id }
        );
      }

      // Validar nome se fornecido
      if (updateDto.name !== undefined && (!updateDto.name || updateDto.name.trim().length === 0)) {
        throw new ValidationException(
          'Nome do produto não pode ser vazio quando fornecido',
          { providedName: updateDto.name }
        );
      }

      // Validar preço se fornecido
      if (updateDto.price !== undefined && updateDto.price !== null && updateDto.price < 0) {
        throw new ValidationException(
          'Preço deve ser maior ou igual a zero quando fornecido',
          { providedPrice: updateDto.price }
        );
      }

      return await this.produtosService.updateProduto(numericId, updateDto, user.id);
    } catch (error) {
      if (error instanceof ValidationException || error instanceof NotFoundException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro ao atualizar produto',
        { productId: id, originalError: error.message }
      );
    }
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Deletar produto (soft delete)',
    description: 'Realiza soft delete de um produto, marcando-o como deletado sem remover do banco de dados'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do produto a ser deletado',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Produto deletado com sucesso'
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Produto não encontrado ou já foi deletado'
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'ID inválido'
  })
  async softDelete(
    @Param('id') id: string,
    @GetUser() user: User
  ) {
    try {
      const produtoId = parseInt(id, 10);
      if (isNaN(produtoId)) {
        throw new BadRequestException('ID do produto deve ser um número válido');
      }

      await this.produtosService.softDelete(produtoId, user.id);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      
      throw new BusinessLogicException(
        'Erro ao deletar produto',
        { productId: id, originalError: error.message }
      );
    }
  }

  @Patch(':id/availability')
  @UseGuards(AuthGuard('jwt'), ProviderGuard)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Atualizar disponibilidade (habilitar/desabilitar) do produto',
    description: 'Permite ao provider habilitar ou desabilitar seu produto'
  })
  @ApiParam({
    name: 'id',
    description: 'ID do produto a ser atualizado',
    example: 1
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Disponibilidade atualizada com sucesso',
    type: MyProductResponseDto
  })
  async updateAvailability(
    @Param('id') id: string,
    @Body() body: UpdateAvailabilityDto,
    @GetUser() user: User
  ) {
    try {
      const numericId = parseInt(id, 10);
      if (isNaN(numericId) || numericId <= 0) {
        throw new ValidationException(
          'ID do produto deve ser um número válido maior que zero',
          { providedId: id }
        );
      }

      return await this.produtosService.updateAvailability(numericId, body.is_available, user.id);
    } catch (error) {
      if (error instanceof ValidationException || error instanceof NotFoundException) {
        throw error;
      }
      throw new BusinessLogicException(
        'Erro ao atualizar disponibilidade do produto',
        { productId: id, originalError: error.message }
      );
    }
  }

}
