import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
  Query,
  ParseIntPipe,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  HttpException,
  Logger,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { ActivityLogService } from '../../activity-log/activity-log.service';
import { ActivityActionType } from '../../entities/activity-log.entity';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { DateUtil } from '../../common/utils/date.util';
import { BookingFilterDto } from './dto/booking-filter.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { ConfirmBookingDto } from './dto/confirm-booking.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../../entities/user.entity';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UserType } from '../../entities/user.entity';
import { ProcessPaymentDto } from '../payments/dto/process-payment.dto';
import { PaymentService } from '../payments/payment.service';
import { CreateBookingResponseDto } from './dto/create-booking-response.dto';
import { BookingReportQueryDto, BookingReportRowDto } from './dto/booking-report.dto';
import { RevenueReportQueryDto, RevenueReportRowDto } from './dto/revenue-report.dto';
import { IsNull } from 'typeorm';
import {
  ValidationException,
  ResourceNotFoundException,
  BusinessLogicException,
  CustomUnauthorizedException,
} from '../../common/exceptions/business.exceptions';

@ApiTags('Bookings')
@Controller('bookings')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth('JWT-auth')
export class BookingsController {
  private readonly logger = new Logger(BookingsController.name);

  constructor(private readonly bookingsService: BookingsService,
              private readonly paymentService: PaymentService,
              private readonly activityLogService: ActivityLogService,) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: 'Create a new booking',
    description: 'Cria uma nova reserva e retorna os dados completos da reserva criada'
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Booking created successfully',
    type: CreateBookingResponseDto
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid booking data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found or not available',
  })
  async create(
    @Body() createBookingDto: CreateBookingDto,
    @GetUser() user: User,
    @Req() req: any,
  ): Promise<CreateBookingResponseDto> {
    try {
      // Validar dados básicos
      if (!createBookingDto.produto_id) {
        throw new ValidationException('ID do produto é obrigatório');
      }
      
      if (!createBookingDto.booking_date) {
        throw new ValidationException('Data da reserva é obrigatória');
      }
      
      if (createBookingDto.number_of_people <= 0) {
        throw new ValidationException('Número de pessoas deve ser maior que zero');
      }
      
      if (DateUtil.isInPast(createBookingDto.booking_date)) {
        throw new ValidationException('Data da reserva não pode ser no passado');
      }
      
      const newBooking = await this.bookingsService.create(createBookingDto, user.id, req);
      await this.activityLogService.createLog(
        user.id,
        ActivityActionType.BOOKING_CREATED,
        { message: `Booking ${newBooking.booking_code} created for product ${newBooking.produto_id}`, booking_id: newBooking.id }
      );
      return newBooking;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException || error instanceof BusinessLogicException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao criar reserva. Tente novamente.');
    }
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserType.ADMIN, UserType.CONTENT_MANAGER, UserType.PROVIDER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List all bookings (Admin/Provider only)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of bookings' })
  async findAll(@Query() filterDto: BookingFilterDto) {
    try {
      // Validar filtros se fornecidos
      if (filterDto.page && filterDto.page < 1) {
        throw new ValidationException('Número da página deve ser maior que zero');
      }
      
      if (filterDto.limit && (filterDto.limit < 1 || filterDto.limit > 100)) {
        throw new ValidationException('Limite deve estar entre 1 e 100');
      }
      
      return await this.bookingsService.findAll(filterDto);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao buscar reservas. Tente novamente.');
    }
  }

  @Get('report')
  @UseGuards(RolesGuard)
  @Roles(UserType.ADMIN, UserType.CONTENT_MANAGER, UserType.PROVIDER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Relatório de reservas' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Relatório de reservas',
    type: [BookingReportRowDto],
  })
  async getBookingsReport(@Query() query: BookingReportQueryDto) {
    return this.bookingsService.getBookingsReport(query);
  }

  @Get('revenue-report')
  @UseGuards(RolesGuard)
  @Roles(UserType.ADMIN, UserType.CONTENT_MANAGER, UserType.PROVIDER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Relatório de receitas por provedor' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Relatório de receitas',
    type: [RevenueReportRowDto],
  })
  async getRevenueReport(@Query() query: RevenueReportQueryDto) {
    return this.bookingsService.getRevenueReport(query);
  }

  @Get('my-bookings')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get current user bookings' })
  @ApiResponse({ status: HttpStatus.OK, description: 'User bookings' })
  async findMyBookings(@GetUser() user: User, @Query() filterDto: BookingFilterDto) {
    try {
      if (!user || !user.id) {
        throw new CustomUnauthorizedException('Usuário não autenticado');
      }
      
      // Validar filtros se fornecidos
      if (filterDto.page && filterDto.page < 1) {
        throw new ValidationException('Número da página deve ser maior que zero');
      }
      
      if (filterDto.limit && (filterDto.limit < 1 || filterDto.limit > 100)) {
        throw new ValidationException('Limite deve estar entre 1 e 100');
      }
      
      return await this.bookingsService.findUserBookings(user.id, filterDto);
    } catch (error) {
      if (error instanceof ValidationException || error instanceof CustomUnauthorizedException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao buscar suas reservas. Tente novamente.');
    }
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get booking by ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Booking found' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    try {
      if (!id || id <= 0) {
        throw new ValidationException('ID da reserva inválido');
      }
      
      const booking = await this.bookingsService.findOne(id);
      if (!booking) {
        throw new ResourceNotFoundException('Reserva não encontrada');
      }
      
      return booking;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao buscar reserva. Tente novamente.');
    }
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserType.ADMIN, UserType.CONTENT_MANAGER, UserType.PROVIDER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update booking (Admin/Provider only)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Booking updated successfully',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateBookingDto: UpdateBookingDto,
    @GetUser() user: User,
  ) {
    try {
      if (!id || id <= 0) {
        throw new ValidationException('ID da reserva inválido');
      }
      
      if (!user || !user.id) {
        throw new CustomUnauthorizedException('Usuário não autenticado');
      }
      
      if (!updateBookingDto || Object.keys(updateBookingDto).length === 0) {
        throw new ValidationException('Dados para atualização são obrigatórios');
      }
      
      const updatedBooking = await this.bookingsService.update(id, updateBookingDto, user.id);
      await this.activityLogService.createLog(
        user.id,
        ActivityActionType.BOOKING_UPDATED,
        { message: `Booking ${id} updated`, booking_id: id, status: updateBookingDto.status || 'N/A' }
      );
      return updatedBooking;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException || error instanceof CustomUnauthorizedException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao atualizar reserva. Tente novamente.');
    }
  }

  @Post(':id/confirm')
  @UseGuards(RolesGuard)
  @Roles(UserType.ADMIN, UserType.CONTENT_MANAGER, UserType.PROVIDER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm booking (Admin/Provider only)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Booking confirmed successfully',
  })
  async confirm(
    @Param('id', ParseIntPipe) id: number,
    @Body() confirmDto: ConfirmBookingDto,
    @GetUser() user: User,
    @Req() req: any,
  ) {
    try {
      if (!id || id <= 0) {
        throw new ValidationException('ID da reserva inválido');
      }
      
      if (!user || !user.id) {
        throw new CustomUnauthorizedException('Usuário não autenticado');
      }
      
      const confirmedBooking = await this.bookingsService.confirmBooking(id, user.id, confirmDto?.notes, req);
      await this.activityLogService.createLog(
        user.id,
        ActivityActionType.BOOKING_UPDATED,
        { message: `Booking ${id} confirmed`, booking_id: id }
      );
      return confirmedBooking;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException || error instanceof CustomUnauthorizedException || error instanceof BusinessLogicException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao confirmar reserva. Tente novamente.');
    }
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel booking' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Booking cancelled successfully',
  })
  async cancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() cancelDto: CancelBookingDto,
    @GetUser() user: User,
    @Req() req: any,
  ) {
    try {
      if (!id || id <= 0) {
        throw new ValidationException('ID da reserva inválido');
      }
      
      if (!user || !user.id) {
        throw new CustomUnauthorizedException('Usuário não autenticado');
      }
      
      if (!cancelDto) {
        throw new ValidationException('Dados de cancelamento são obrigatórios');
      }
      
      const cancelledBooking = await this.bookingsService.cancelBooking(id, cancelDto, user.id, req);
      await this.activityLogService.createLog(
        user.id,
        ActivityActionType.BOOKING_CANCELLED,
        { message: `Booking ${id} cancelled with reason: ${cancelDto.reason}`, booking_id: id }
      );
      return cancelledBooking;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException || error instanceof CustomUnauthorizedException || error instanceof BusinessLogicException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao cancelar reserva. Tente novamente.');
    }
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserType.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete booking (Admin only)' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Booking deleted successfully',
  })
  async remove(@Param('id', ParseIntPipe) id: number, @GetUser() user: User) {
    try {
      if (!id || id <= 0) {
        throw new ValidationException('ID da reserva inválido');
      }
      
      if (!user || !user.id) {
        throw new CustomUnauthorizedException('Usuário não autenticado');
      }
      
      const removedBooking = await this.bookingsService.remove(id, user.id);
      await this.activityLogService.createLog(
        user.id,
        ActivityActionType.SYSTEM_EVENT,
        { message: `Booking ${id} deleted`, booking_id: id }
      );
      return removedBooking;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException || error instanceof CustomUnauthorizedException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao excluir reserva. Tente novamente.');
    }
  }

  @Post(':id/payment')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Processar pagamento para uma reserva',
    description: 'Processa o pagamento de uma reserva existente',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Pagamento processado com sucesso',
  })
  async processBookingPayment(
    @Param('id', ParseIntPipe) bookingId: number,
    @Body() processPaymentDto: Omit<ProcessPaymentDto, 'bookingId'>,
    @GetUser() user: User,
  ) {
    try {
      if (!bookingId || bookingId <= 0) {
        throw new ValidationException('ID da reserva inválido');
      }
      
      if (!user || !user.id) {
        throw new CustomUnauthorizedException('Usuário não autenticado');
      }
      
      if (!processPaymentDto) {
        throw new ValidationException('Dados de pagamento são obrigatórios');
      }
      
      const fullPaymentDto: ProcessPaymentDto = {
        ...processPaymentDto,
        bookingId,
      };
      
      const paymentResult = await this.paymentService.processPayment(fullPaymentDto, user.id);
      try {
        await this.activityLogService.createLog(
          user.id,
          ActivityActionType.PAYMENT_COMPLETED,
          {
            message: `Payment processed for booking ${bookingId} with amount ${fullPaymentDto.amount} ${fullPaymentDto.currency}`,
            booking_id: bookingId,
            amount: fullPaymentDto.amount,
            currency: fullPaymentDto.currency,
          },
        );
      } catch (logError) {
        this.logger.warn(
          `Falha ao registrar activity log de pagamento: ${logError?.message || logError}`,
        );
      }
      return paymentResult;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao processar pagamento. Tente novamente.');
    }
  }

  @Get(':id/payments')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar pagamentos de uma reserva',
    description: 'Retorna todos os pagamentos associados a uma reserva',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de pagamentos da reserva',
  })
  async getBookingPayments(@Param('id', ParseIntPipe) bookingId: number) {
    try {
      if (!bookingId || bookingId <= 0) {
        throw new ValidationException('ID da reserva inválido');
      }
      
      return await this.paymentService.getPaymentsByBooking(bookingId);
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao buscar pagamentos da reserva. Tente novamente.');
    }
  }
}
