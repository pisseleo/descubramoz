import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Query, ParseIntPipe, BadRequestException, NotFoundException, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewSearchDto } from './dto/review-search.dto';
import { ReviewResponseDto } from './dto/review-response.dto';
import { ReviewStatsDto } from './dto/review-stats.dto';
import { PaginatedResponseDto } from '../../common/dto/pagination.dto';
import {
  ResourceNotFoundException,
  ValidationException,
  BusinessLogicException
} from '../../common/exceptions/business.exceptions';
import { ActivityLogService } from '../../activity-log/activity-log.service';
import { ActivityActionType } from '../../entities/activity-log.entity';
import { AuthGuard } from '@nestjs/passport';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar uma nova avaliação' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Avaliação criada com sucesso' })
  async create(@Body() createReviewDto: CreateReviewDto, @Req() req: any) {
    try {
      if (!createReviewDto) {
        throw new BadRequestException('Dados da avaliação são obrigatórios');
      }
      
      if (!createReviewDto.produto_id || createReviewDto.produto_id <= 0) {
        throw new BadRequestException('ID do produto é obrigatório e deve ser válido');
      }
      
      if (!createReviewDto.rating || createReviewDto.rating < 1 || createReviewDto.rating > 5) {
        throw new BadRequestException('Avaliação deve estar entre 1 e 5 estrelas');
      }
      
      if (!createReviewDto.comment || createReviewDto.comment.trim().length < 10) {
        throw new BadRequestException('Comentário deve ter pelo menos 10 caracteres');
      }
      
      const newReview = await this.reviewsService.create(createReviewDto, req);
      // Usar o user_id do DTO ao invés de hardcoded
      await this.activityLogService.createLog(
        createReviewDto.user_id,
        ActivityActionType.REVIEW_SUBMITTED,
        { message: `Avaliação ${newReview.id} criada para o produto ${newReview.produto_id}.`, review_id: newReview.id, produto_id: newReview.produto_id }
      );
      return newReview;
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BadRequestException('Erro ao criar avaliação. Tente novamente.');
    }
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar todas as avaliações com filtros e paginação' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Lista de avaliações filtradas e paginadas',
    type: PaginatedResponseDto<ReviewResponseDto>
  })
  async findAll(@Query() searchDto: ReviewSearchDto) {
    try {
      // Validar filtros se fornecidos
      if (searchDto.page && searchDto.page < 1) {
        throw new BadRequestException('Número da página deve ser maior que zero');
      }
      
      if (searchDto.limit && (searchDto.limit < 1 || searchDto.limit > 100)) {
        throw new BadRequestException('Limite deve estar entre 1 e 100');
      }
      
      if (searchDto.min_rating && (searchDto.min_rating < 1 || searchDto.min_rating > 5)) {
        throw new BadRequestException('Filtro de avaliação mínima deve estar entre 1 e 5');
      }
      
      if (searchDto.max_rating && (searchDto.max_rating < 1 || searchDto.max_rating > 5)) {
        throw new BadRequestException('Filtro de avaliação máxima deve estar entre 1 e 5');
      }
      
      return await this.reviewsService.findWithFilters(searchDto);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      throw new BadRequestException('Erro ao buscar avaliações. Tente novamente.');
    }
  }

  @Get('provider/:providerId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar avaliações de um provider específico' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Lista de avaliações do provider com filtros e paginação',
    type: PaginatedResponseDto<ReviewResponseDto>
  })
  async findReviewsByProvider(
    @Param('providerId') providerId: string,
    @Query() searchDto: ReviewSearchDto
  ) {
    try {
      if (!providerId || isNaN(+providerId) || +providerId <= 0) {
        throw new ValidationException('ID do provider é obrigatório e deve ser um número válido');
      }
      
      if (searchDto.page && searchDto.page < 1) {
        throw new ValidationException('Número da página deve ser maior que zero');
      }
      
      if (searchDto.limit && (searchDto.limit < 1 || searchDto.limit > 100)) {
        throw new ValidationException('Limite deve estar entre 1 e 100');
      }
      
      return await this.reviewsService.findReviewsByProvider(+providerId, searchDto);
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BadRequestException('Erro ao buscar avaliações do provider. Tente novamente.');
    }
  }

  @Get('produto/:produtoId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar avaliações de um produto específico' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Lista de avaliações do produto com filtros e paginação',
    type: PaginatedResponseDto<ReviewResponseDto>
  })
  async findReviewsByProduto(
    @Param('produtoId') produtoId: string,
    @Query() searchDto: ReviewSearchDto
  ) {
    try {
      if (!produtoId || isNaN(+produtoId) || +produtoId <= 0) {
        throw new ValidationException('ID do produto é obrigatório e deve ser um número válido');
      }
      
      if (searchDto.page && searchDto.page < 1) {
        throw new ValidationException('Número da página deve ser maior que zero');
      }
      
      if (searchDto.limit && (searchDto.limit < 1 || searchDto.limit > 100)) {
        throw new ValidationException('Limite deve estar entre 1 e 100');
      }
      
      return await this.reviewsService.findReviewsByProduto(+produtoId, searchDto);
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BadRequestException('Erro ao buscar avaliações do produto. Tente novamente.');
    }
  }

  @Get('user/:userId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar avaliações de um usuário específico' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Lista de avaliações do usuário com filtros e paginação',
    type: PaginatedResponseDto<ReviewResponseDto>
  })
  async findReviewsByUser(
    @Param('userId') userId: string,
    @Query() searchDto: ReviewSearchDto
  ) {
    try {
      if (!userId || isNaN(+userId) || +userId <= 0) {
        throw new ValidationException('ID do usuário é obrigatório e deve ser um número válido');
      }
      
      if (searchDto.page && searchDto.page < 1) {
        throw new ValidationException('Número da página deve ser maior que zero');
      }
      
      if (searchDto.limit && (searchDto.limit < 1 || searchDto.limit > 100)) {
        throw new ValidationException('Limite deve estar entre 1 e 100');
      }
      
      return await this.reviewsService.findReviewsByUser(+userId, searchDto);
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BadRequestException('Erro ao buscar avaliações do usuário. Tente novamente.');
    }
  }

  @Get('stats')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Obter estatísticas das avaliações' })
  @ApiQuery({ name: 'provider_id', required: false, description: 'ID do provider para filtrar estatísticas' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Estatísticas das avaliações',
    type: ReviewStatsDto
  })
  async getReviewStats(@Query('provider_id') providerId?: string) {
    try {
      if (providerId && (isNaN(+providerId) || +providerId <= 0)) {
        throw new ValidationException('ID do provider deve ser um número válido');
      }
      
      return await this.reviewsService.getReviewStats(providerId ? +providerId : undefined);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      throw new BadRequestException('Erro ao obter estatísticas das avaliações. Tente novamente.');
    }
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Buscar avaliação por ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Avaliação encontrada' })
  async findOne(@Param('id') id: string) {
    try {
      if (!id || isNaN(+id) || +id <= 0) {
        throw new ValidationException('ID da avaliação é obrigatório e deve ser um número válido');
      }
      
      const review = await this.reviewsService.findOne(+id);
      if (!review) {
        throw new ResourceNotFoundException('Avaliação não encontrada');
      }
      
      return review;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BadRequestException('Erro ao buscar avaliação. Tente novamente.');
    }
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Atualizar avaliação' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Avaliação atualizada com sucesso' })
  async update(@Param('id') id: string, @Body() updateReviewDto: UpdateReviewDto) {
    try {
      if (!id || isNaN(+id) || +id <= 0) {
        throw new ValidationException('ID da avaliação é obrigatório e deve ser um número válido');
      }
      
      if (!updateReviewDto || Object.keys(updateReviewDto).length === 0) {
        throw new ValidationException('Dados para atualização são obrigatórios');
      }
      
      if (updateReviewDto.rating && (updateReviewDto.rating < 1 || updateReviewDto.rating > 5)) {
        throw new ValidationException('Avaliação deve estar entre 1 e 5 estrelas');
      }
      
      if (updateReviewDto.comment && updateReviewDto.comment.trim().length < 10) {
        throw new ValidationException('Comentário deve ter pelo menos 10 caracteres');
      }
      
      const updatedReview = await this.reviewsService.update(+id, updateReviewDto);
      await this.activityLogService.createLog(
        1,
        ActivityActionType.REVIEW_UPDATED,
        { message: `Avaliação ${id} atualizada.`, review_id: +id }
      );
      return updatedReview;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BadRequestException('Erro ao atualizar avaliação. Tente novamente.');
    }
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar avaliação' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Avaliação deletada com sucesso' })
  async remove(@Param('id') id: string) {
    try {
      if (!id || isNaN(+id) || +id <= 0) {
        throw new ValidationException('ID da avaliação é obrigatório e deve ser um número válido');
      }
      
      await this.reviewsService.remove(+id);
      await this.activityLogService.createLog(
        1,
        ActivityActionType.REVIEW_DELETED,
        { message: `Avaliação ${id} deletada.`, review_id: +id }
      );
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BadRequestException('Erro ao deletar avaliação. Tente novamente.');
    }
  }

  @Patch(':id/moderate')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Moderar avaliação como administrador' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Comentário moderado com sucesso' })
  async moderate(@Param('id') id: string) {
    try {
      if (!id || isNaN(+id) || +id <= 0) {
        throw new ValidationException('ID da avaliação é obrigatório e deve ser um número válido');
      }
      
      const moderatedReview = await this.reviewsService.moderateReview(+id);
      await this.activityLogService.createLog(
        1,
        ActivityActionType.SYSTEM_EVENT,
        { message: `Avaliação ${id} moderada.`, review_id: +id }
      );
      return moderatedReview;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BadRequestException('Erro ao moderar avaliação. Tente novamente.');
    }
  }
}
