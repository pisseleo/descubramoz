import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../../entities/payment.entity';
import { IntegrationLog, IntegrationStatus } from '../../entities/integration-log.entity';
import { PaymentProvider, PaymentRequest, PaymentResponse } from './interfaces/payment-provider.interface';
import { MpesaProvider } from './providers/mpesa.provider';
import { EMolaProvider } from './providers/emola.provider';
import { ProcessPaymentDto } from './dto/process-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { Booking, PaymentStatus } from '../../entities/booking.entity';
import { Provider } from '../../entities/provider.entity';
import { Notification, NotificationType } from '../../entities/notification.entity';
import { User } from '../../entities/user.entity';
import { EmailService } from '../auth/email.service';
import { WalletFeesService } from '../wallet-fees/wallet-fees.service';

export enum PaymentMethod {
  MPESA = 'mpesa',
  EMOLA = 'emola',
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);
  private readonly providers: Map<string, PaymentProvider> = new Map();

  constructor(
    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,
    @InjectRepository(IntegrationLog)
    private integrationLogRepository: Repository<IntegrationLog>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Provider)
    private providerRepository: Repository<Provider>,
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private mpesaProvider: MpesaProvider,
    private emolaProvider: EMolaProvider,
    private emailService: EmailService,
    private walletFeesService: WalletFeesService,
  ) {
    this.providers.set(PaymentMethod.MPESA, this.mpesaProvider);
    this.providers.set(PaymentMethod.EMOLA, this.emolaProvider);
  }

  async getWalletFeePercentage(paymentMethod: string): Promise<number> {
    return this.walletFeesService.getFeePercentage(paymentMethod);
  }

  private calculateFeeAndTotal(amount: number, feePercentage: number): { fee: number; total: number } {
    const safeAmount = Number(amount) || 0;
    const safeFeePercentage = Number(feePercentage) || 0;

    const amountCents = Math.round(safeAmount * 100);
    const feeCents = Math.round((amountCents * safeFeePercentage) / 100);
    const totalCents = amountCents + feeCents;

    return { fee: feeCents / 100, total: totalCents / 100 };
  }

  async processPayment(processPaymentDto: ProcessPaymentDto, userId?: number): Promise<Payment> {
    const { paymentMethod, bookingId, amount, currency, customerPhone, description } = processPaymentDto;

    this.logger.log(`Processing payment for booking ${bookingId} with method ${paymentMethod}`);

    const provider = this.providers.get(paymentMethod);
    if (!provider) {
      throw new BadRequestException(`Payment method ${paymentMethod} not supported`);
    }

    const booking = await this.bookingRepository.findOne({ where: { id: bookingId } });
    if (!booking) {
      throw new BadRequestException('Reserva não encontrada');
    }
    if (booking.payment_status === PaymentStatus.PAID) {
      throw new BadRequestException('Reserva já está paga');
    }

    const feePercentage = await this.getWalletFeePercentage(paymentMethod);
    const { fee, total } = this.calculateFeeAndTotal(amount, feePercentage);
    const toCents = (value: number) => Math.round((Number(value) || 0) * 100);
    if (processPaymentDto.fee !== undefined || processPaymentDto.total !== undefined) {
      const providedFee = processPaymentDto.fee ?? fee;
      const providedTotal = processPaymentDto.total ?? total;
      const feeDiff = Math.abs(toCents(providedFee) - toCents(fee));
      const totalDiff = Math.abs(toCents(providedTotal) - toCents(total));
      // tolerate 1 cent rounding difference
      if (feeDiff > 1 || totalDiff > 1) {
        throw new BadRequestException(
          `Taxa/total divergente. Esperado taxa ${fee.toFixed(2)} e total ${total.toFixed(2)} para ${paymentMethod}.`,
        );
      }
    }

    const transactionReference = this.generateTransactionReference();
    const thirdPartyReference = this.generateThirdPartyReference(bookingId);

    const payment = this.paymentRepository.create({
      booking_id: bookingId,
      payment_method: paymentMethod,
      amount,
      fee,
      total,
      reference: transactionReference,
      external_reference: thirdPartyReference,
      status: 'pending',
      transaction_data: {
        customerPhone,
        description,
        currency,
        feePercentage,
        fee,
        total,
        baseAmount: amount,
      },
      created_by: userId,
    });

    const savedPayment = await this.paymentRepository.save(payment);

    const paymentRequest: PaymentRequest = {
      amount: total,
      currency: currency || 'MZN',
      customerPhone,
      transactionReference,
      thirdPartyReference,
      description,
    };

    await this.logIntegration(
      provider.getProviderName(),
      'process_payment',
      paymentRequest,
      undefined,
      IntegrationStatus.SUCCESS,
      undefined,
      userId,
    );

    try {
      const response = await provider.processPayment(paymentRequest);

      savedPayment.external_reference = response.transactionId || savedPayment.external_reference;
      savedPayment.status = response.success ? 'completed' : 'failed';
      savedPayment.failure_reason = response.success ? undefined : response.responseDescription;
      savedPayment.transaction_data = {
        ...savedPayment.transaction_data,
        providerResponse: response,
      };

      if (response.success) {
        savedPayment.payment_date = new Date();
      }

      const updatedPayment = await this.paymentRepository.save(savedPayment);

      const bookingToUpdate = await this.bookingRepository.findOne({ where: { id: savedPayment.booking_id } });
      if (bookingToUpdate) {
        if (response.success) {
          bookingToUpdate.payment_status = PaymentStatus.PAID;
        } else if (bookingToUpdate.requires_payment && bookingToUpdate.payment_status !== PaymentStatus.PAID) {
          bookingToUpdate.payment_status = PaymentStatus.FAILED;
        }
        if (userId) {
          bookingToUpdate.updated_by = userId;
        }
        await this.bookingRepository.save(bookingToUpdate);
      }

      await this.logIntegration(
        provider.getProviderName(),
        'process_payment',
        paymentRequest,
        response,
        response.success ? IntegrationStatus.SUCCESS : IntegrationStatus.ERROR,
        response.success ? undefined : response.responseDescription,
        userId,
      );

      if (response.success) {
        try {
          const booking = await this.bookingRepository.findOne({ where: { id: savedPayment.booking_id }, relations: ['produto', 'produto.provider'] });
          const actor = userId ? await this.userRepository.findOne({ where: { id: userId } }) : null;
          const provider = booking?.produto?.provider?.id ? await this.providerRepository.findOne({ where: { id: booking.produto.provider.id }, relations: ['owner'] }) : null;
          const providerOwnerId = provider?.owner_user_id;
          const providerOwnerEmail = provider?.owner?.email;

          const notifications: Notification[] = [];
          if (userId) {
            notifications.push(this.notificationRepository.create({
              user_id: userId,
              title: 'Pagamento concluído',
              message: `O seu pagamento para a reserva ${booking?.booking_code || savedPayment.reference} foi concluído com sucesso.`,
              notification_type: NotificationType.PAYMENT,
              related_id: updatedPayment.id,
              related_type: 'payment',
              created_by: userId,
            }));
          }
          if (providerOwnerId) {
            notifications.push(this.notificationRepository.create({
              user_id: providerOwnerId,
              title: 'Pagamento recebido',
              message: `Um pagamento foi concluído para a reserva ${booking?.booking_code || savedPayment.reference} do produto ${booking?.produto?.name || 'N/D'}.`,
              notification_type: NotificationType.PAYMENT,
              related_id: updatedPayment.id,
              related_type: 'payment',
              created_by: userId,
            }));
          }
          if (notifications.length) {
            await this.notificationRepository.save(notifications);
          }

          if (actor?.email) {
            setTimeout(() => {
              this.emailService
                .sendPaymentSuccessEmail(actor.email, updatedPayment, booking, booking?.produto, provider)
                .catch(err => this.logger.warn(`Falha ao enviar email de pagamento para usuário: ${err?.message || err}`));
            }, 0);
          }
          if (providerOwnerEmail) {
            setTimeout(() => {
              this.emailService
                .sendPaymentSuccessEmail(providerOwnerEmail, updatedPayment, booking, booking?.produto, provider)
                .catch(err => this.logger.warn(`Falha ao enviar email de pagamento para provider: ${err?.message || err}`));
            }, 0);
          }
        } catch (notifyErr) {
          this.logger.warn(`Erro ao criar notificações de pagamento: ${notifyErr?.message || notifyErr}`);
        }
      }

      return updatedPayment;
    } catch (error) {
      this.logger.error(`Payment processing failed: ${error.message}`, error.stack);

      savedPayment.status = 'failed';
      savedPayment.failure_reason = error.message;
      await this.paymentRepository.save(savedPayment);

      await this.logIntegration(
        provider.getProviderName(),
        'process_payment',
        paymentRequest,
        null,
        IntegrationStatus.ERROR,
        error.message,
        userId,
      );

      throw error;
    }
  }

  async verifyPayment(verifyPaymentDto: VerifyPaymentDto, userId?: number): Promise<Payment> {
    const { paymentId, paymentMethod } = verifyPaymentDto;

    const payment = await this.paymentRepository.findOne({
      where: { id: paymentId },
      relations: ['booking'],
    });

    if (!payment) {
      throw new BadRequestException('Payment not found');
    }

    const provider = this.providers.get(paymentMethod || payment.payment_method);
    if (!provider) {
      throw new BadRequestException(`Payment method ${paymentMethod || payment.payment_method} not supported`);
    }

    try {
      const response = await provider.verifyPayment(payment.external_reference);

      if (response.success && payment.status === 'pending') {
        payment.status = 'completed';
        payment.payment_date = new Date();
        payment.transaction_data = {
          ...payment.transaction_data,
          verificationResponse: response,
        };
        await this.paymentRepository.save(payment);

        const bookingToUpdate = await this.bookingRepository.findOne({ where: { id: payment.booking_id } });
        if (bookingToUpdate) {
          bookingToUpdate.payment_status = PaymentStatus.PAID;
          if (userId) {
            bookingToUpdate.updated_by = userId;
          }
          await this.bookingRepository.save(bookingToUpdate);
        }

        try {
          const booking = await this.bookingRepository.findOne({ where: { id: payment.booking_id }, relations: ['produto', 'produto.provider'] });
          const actor = userId ? await this.userRepository.findOne({ where: { id: userId } }) : null;
          const provider = booking?.produto?.provider?.id ? await this.providerRepository.findOne({ where: { id: booking.produto.provider.id }, relations: ['owner'] }) : null;
          const providerOwnerId = provider?.owner_user_id;
          const providerOwnerEmail = provider?.owner?.email;

          const notifications: Notification[] = [];
          if (userId) {
            notifications.push(this.notificationRepository.create({
              user_id: userId,
              title: 'Pagamento confirmado',
              message: `O seu pagamento para a reserva ${booking?.booking_code || payment.reference} foi confirmado com sucesso.`,
              notification_type: NotificationType.PAYMENT,
              related_id: payment.id,
              related_type: 'payment',
              created_by: userId,
            }));
          }
          if (providerOwnerId) {
            notifications.push(this.notificationRepository.create({
              user_id: providerOwnerId,
              title: 'Pagamento confirmado',
              message: `Um pagamento foi confirmado para a reserva ${booking?.booking_code || payment.reference} do produto ${booking?.produto?.name || 'N/D'}.`,
              notification_type: NotificationType.PAYMENT,
              related_id: payment.id,
              related_type: 'payment',
              created_by: userId,
            }));
          }
          if (notifications.length) {
            await this.notificationRepository.save(notifications);
          }

          if (actor?.email) {
            setTimeout(() => {
              this.emailService
                .sendPaymentSuccessEmail(actor.email, payment, booking, booking?.produto, provider)
                .catch(err => this.logger.warn(`Falha ao enviar email de verificação de pagamento para usuário: ${err?.message || err}`));
            }, 0);
          }
          if (providerOwnerEmail) {
            setTimeout(() => {
              this.emailService
                .sendPaymentSuccessEmail(providerOwnerEmail, payment, booking, booking?.produto, provider)
                .catch(err => this.logger.warn(`Falha ao enviar email de verificação de pagamento para provider: ${err?.message || err}`));
            }, 0);
          }
        } catch (notifyErr) {
          this.logger.warn(`Erro ao criar notificações na verificação de pagamento: ${notifyErr?.message || notifyErr}`);
        }
      }

      await this.logIntegration(
        provider.getProviderName(),
        'verify_payment',
        { paymentId, transactionId: payment.external_reference },
        response,
        response.success ? IntegrationStatus.SUCCESS : IntegrationStatus.ERROR,
        response.success ? undefined : response.responseDescription,
        userId,
      );

      return payment;
    } catch (error) {
      this.logger.error(`Payment verification failed: ${error.message}`, error.stack);

      await this.logIntegration(
        provider.getProviderName(),
        'verify_payment',
        { paymentId, transactionId: payment.external_reference },
        null,
        IntegrationStatus.ERROR,
        error.message,
        userId,
      );

      throw error;
    }
  }

  async getPaymentsByBooking(bookingId: number): Promise<Payment[]> {
    return this.paymentRepository.find({
      where: { booking_id: bookingId },
      order: { created_at: 'DESC' },
    });
  }

  async getUserPayments(userId: number): Promise<any[]> {
    try {
      const payments = await this.paymentRepository.find({
        where: { created_by: userId },
        relations: ['booking', 'booking.produto', 'booking.produto.provider'],
        order: { created_at: 'DESC' },
      });

      return payments.map(payment => ({
        id: payment.id,
        amount: payment.amount,
        total: payment.total,
        currency: 'MZN',
        payment_method: payment.payment_method,
        status: payment.status,
        reference: payment.reference,
        external_reference: payment.external_reference,
        payment_date: payment.payment_date,
        created_at: payment.created_at,
        booking: payment.booking ? {
          id: payment.booking.id,
          booking_code: payment.booking.booking_code,
          booking_date: payment.booking.booking_date,
          total_price: payment.booking.total_price,
          status: payment.booking.status,
          produto: payment.booking.produto ? {
            id: payment.booking.produto.id,
            name: payment.booking.produto.name,
            provider: payment.booking.produto.provider ? {
              id: payment.booking.produto.provider.id,
              company_name: payment.booking.produto.provider.company_name,
            } : null,
          } : null,
        } : null,
      }));
    } catch (error) {
      this.logger.error(`Error in getUserPayments: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getPaymentById(paymentId: number): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id: paymentId },
      relations: ['booking', 'booking.produto', 'booking.user'],
    });

    if (!payment) {
      throw new BadRequestException('Payment not found');
    }

    return payment;
  }

  private generateTransactionReference(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `TXN${timestamp.slice(-8)}${random}`;
  }

  private generateThirdPartyReference(bookingId: number): string {
    const timestamp = Date.now().toString();
    return `BK${bookingId}_${timestamp.slice(-6)}`;
  }

  private async logIntegration(
    serviceName: string,
    operation: string,
    requestData: any,
    responseData: any,
    status: IntegrationStatus,
    errorMessage?: string,
    userId?: number,
  ): Promise<void> {
    try {
      const log = this.integrationLogRepository.create({
        service_name: serviceName,
        operation,
        request_data: requestData,
        response_data: responseData,
        status,
        error_message: errorMessage,
        created_by: userId,
      });

      await this.integrationLogRepository.save(log);
    } catch (error) {
      this.logger.error(`Failed to log integration: ${error.message}`, error.stack);
    }
  }

  getSupportedPaymentMethods(): string[] {
    return Array.from(this.providers.keys());
  }
}
