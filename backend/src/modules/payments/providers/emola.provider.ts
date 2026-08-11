import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PaymentProvider,
  PaymentRequest,
  PaymentResponse,
} from '../interfaces/payment-provider.interface';

@Injectable()
export class EMolaProvider implements PaymentProvider {
  private readonly logger = new Logger(EMolaProvider.name);
  private readonly baseUrl: string;
  private readonly merchantId: string;
  private readonly apiKey: string;

  constructor(private configService: ConfigService) {
    this.baseUrl = this.configService.get<string>(
      'payments.emola.baseUrl',
      'https://api.emola.co.mz',
    );
    this.merchantId = this.configService.get<string>('payments.emola.merchantId')!;
    this.apiKey = this.configService.get<string>('payments.emola.apiKey')!;
  }

  getProviderName(): string {
    return 'emola';
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      this.logger.log(
        `Processing E-Mola payment for amount: ${request.amount}`,
      );

      const payload = {
        merchant_id: this.merchantId,
        transaction_reference: request.transactionReference,
        customer_phone: request.customerPhone,
        amount: request.amount,
        currency: request.currency,
        third_party_reference: request.thirdPartyReference,
        description: request.description || 'Payment for booking',
      };

      const response = await fetch(`${this.baseUrl}/api/v1/payments/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const responseData = await response.json();

      this.logger.log(`E-Mola response: ${JSON.stringify(responseData)}`);

      return {
        success:
          responseData.status === 'success' || responseData.code === '200',
        transactionId:
          responseData.transaction_id || responseData.transactionId,
        conversationId:
          responseData.conversation_id || responseData.conversationId,
        responseCode:
          responseData.code || responseData.status_code || 'UNKNOWN',
        responseDescription:
          responseData.message ||
          responseData.description ||
          'Unknown response',
        thirdPartyReference:
          responseData.third_party_reference || request.thirdPartyReference,
        rawResponse: responseData,
      };
    } catch (error) {
      this.logger.error(`E-Mola payment error: ${error.message}`, error.stack);
      return {
        success: false,
        responseCode: 'ERROR',
        responseDescription: `Payment processing failed: ${error.message}`,
        thirdPartyReference: request.thirdPartyReference,
        rawResponse: { error: error.message },
      };
    }
  }

  async verifyPayment(transactionId: string): Promise<PaymentResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/v1/payments/verify/${transactionId}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            Accept: 'application/json',
          },
        },
      );

      const responseData = await response.json();

      return {
        success:
          responseData.status === 'success' || responseData.verified === true,
        transactionId: responseData.transaction_id || transactionId,
        responseCode: responseData.code || 'VERIFIED',
        responseDescription: responseData.message || 'Transaction verified',
        thirdPartyReference:
          responseData.third_party_reference || transactionId,
        rawResponse: responseData,
      };
    } catch (error) {
      this.logger.error(
        `E-Mola verification error: ${error.message}`,
        error.stack,
      );
      return {
        success: false,
        responseCode: 'ERROR',
        responseDescription: `Verification failed: ${error.message}`,
        thirdPartyReference: transactionId,
      };
    }
  }
}
