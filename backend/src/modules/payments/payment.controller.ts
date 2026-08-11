import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  HttpException,
  Logger,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { ActivityLogService } from '../../activity-log/activity-log.service';
import { ActivityActionType } from '../../entities/activity-log.entity';
import { PaymentService } from './payment.service';
import { ProcessPaymentDto } from './dto/process-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../../entities/user.entity';
import {
  ValidationException,
  ResourceNotFoundException,
  BusinessLogicException,
  CustomUnauthorizedException,
} from '../../common/exceptions/business.exceptions';

@ApiTags('Payments')
@Controller('payments')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth('JWT-auth')
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(private readonly paymentService: PaymentService,
              private readonly activityLogService: ActivityLogService) {}

  @Post('process')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Processar pagamento',
    description: 'Processa um pagamento usando M-Pesa ou E-Mola',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Pagamento processado com sucesso',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Dados inválidos ou método de pagamento não suportado',
  })
  async processPayment(
    @Body() processPaymentDto: ProcessPaymentDto,
    @GetUser() user: User,
  ) {
    try {
      if (!user || !user.id) {
        throw new CustomUnauthorizedException('Usuário não autenticado');
      }
      
      if (!processPaymentDto) {
        throw new ValidationException('Dados de pagamento são obrigatórios');
      }
      
      if (!processPaymentDto.bookingId || processPaymentDto.bookingId <= 0) {
        throw new ValidationException('ID da reserva é obrigatório e deve ser válido');
      }
      
      if (!processPaymentDto.paymentMethod) {
        throw new ValidationException('Método de pagamento é obrigatório');
      }
      
      if (!processPaymentDto.amount || processPaymentDto.amount <= 0) {
        throw new ValidationException('Valor do pagamento deve ser maior que zero');
      }
      
      if (!processPaymentDto.customerPhone) {
        throw new ValidationException('Número de telefone é obrigatório');
      }
      
      const paymentResult = await this.paymentService.processPayment(processPaymentDto, user.id);
      try {
        await this.activityLogService.createLog(
          user.id,
          ActivityActionType.PAYMENT_COMPLETED,
          {
            message: `Pagamento processado`,
            transaction_id: paymentResult.external_reference,
            amount: processPaymentDto.amount,
            currency: processPaymentDto.currency,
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

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verificar pagamento',
    description: 'Verifica o status de um pagamento junto ao provedor',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Status do pagamento verificado',
  })
  async verifyPayment(
    @Body() verifyPaymentDto: VerifyPaymentDto,
    @GetUser() user: User,
  ) {
    try {
      if (!user || !user.id) {
        throw new CustomUnauthorizedException('Usuário não autenticado');
      }
      
      if (!verifyPaymentDto) {
        throw new ValidationException('Dados de verificação são obrigatórios');
      }
      
      if (!verifyPaymentDto.paymentId || verifyPaymentDto.paymentId <= 0) {
        throw new ValidationException('ID do pagamento é obrigatório e deve ser válido');
      }
      
      const verificationResult = await this.paymentService.verifyPayment(verifyPaymentDto, user.id);
      try {
        await this.activityLogService.createLog(
          user.id,
          ActivityActionType.SYSTEM_EVENT,
          {
            message: `Pagamento verificado`,
            transaction_id: verificationResult.external_reference,
            status: verificationResult.status,
          },
        );
      } catch (logError) {
        this.logger.warn(
          `Falha ao registrar activity log de verificação: ${logError?.message || logError}`,
        );
      }
      return verificationResult;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao verificar pagamento. Tente novamente.');
    }
  }

  @Get('booking/:bookingId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar pagamentos de uma reserva',
    description: 'Retorna todos os pagamentos associados a uma reserva',
  })
  @ApiParam({
    name: 'bookingId',
    description: 'ID da reserva',
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de pagamentos da reserva',
  })
  async getPaymentsByBooking(@Param('bookingId', ParseIntPipe) bookingId: number) {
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

  @Get('methods/supported')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar métodos de pagamento suportados',
    description: 'Retorna a lista de métodos de pagamento disponíveis',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de métodos de pagamento suportados',
  })
  getSupportedPaymentMethods() {
    try {
      return {
        methods: this.paymentService.getSupportedPaymentMethods(),
      };
    } catch (error) {
      throw new BusinessLogicException('Erro ao buscar métodos de pagamento disponíveis.');
    }
  }

  @Get('my-payments')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar pagamentos do usuário logado',
    description: 'Retorna todos os pagamentos realizados pelo usuário autenticado',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de pagamentos do usuário',
  })
  async getMyPayments(@GetUser() user: User) {
    try {
      if (!user || !user.id) {
        throw new CustomUnauthorizedException('Usuário não autenticado');
      }
      
      return await this.paymentService.getUserPayments(user.id);
    } catch (error) {
      if (error instanceof CustomUnauthorizedException) {
        throw error;
      }
      throw new BusinessLogicException('Erro ao buscar seus pagamentos. Tente novamente.');
    }
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obter detalhes de um pagamento',
    description: 'Retorna os detalhes completos de um pagamento',
  })
  @ApiParam({
    name: 'id',
    description: 'ID do pagamento',
    example: 1,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Detalhes do pagamento',
  })
  async getPaymentById(@Param('id', ParseIntPipe) id: number) {
    return this.paymentService.getPaymentById(id);
  }
}
