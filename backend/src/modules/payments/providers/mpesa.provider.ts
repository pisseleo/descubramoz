import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { PaymentProvider, PaymentRequest, PaymentResponse } from '../interfaces/payment-provider.interface';

@Injectable()
export class MpesaProvider implements PaymentProvider {
  private readonly logger = new Logger(MpesaProvider.name);
  private readonly baseUrl: string;
  private readonly serviceProviderCode: string;
  private readonly apiKey: string;
  private readonly publicKey: string;

  constructor(private configService: ConfigService) {
    const configuredBaseUrl =
      this.configService.get<string>('payments.mpesa.baseUrl') ||
      this.configService.get<string>('MPESA_BASE_URL') ||
      this.configService.get<string>('MPESA_API_URL') ||
      'https://api.sandbox.vm.co.mz:18352';

    this.baseUrl = configuredBaseUrl.replace(/\/+$/, '');
    this.serviceProviderCode =
      this.configService.get<string>('payments.mpesa.serviceProviderCode') ||
      this.configService.get<string>('MPESA_SERVICE_PROVIDER_CODE', '171717');
    this.apiKey =
      this.configService.get<string>('payments.mpesa.apiKey') ||
      this.configService.get<string>('MPESA_API_KEY')!;
    this.publicKey =
      this.configService.get<string>('payments.mpesa.publicKey') ||
      this.configService.get<string>('MPESA_PUBLIC_KEY')!;
  }

  getProviderName(): string {
    return 'mpesa';
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      this.logger.log(`Processing M-Pesa payment for amount: ${request.amount}`);

      this.logger.log(`Base URL: ${this.baseUrl}`);
      this.logger.log(`ServiceProviderCode: ${this.serviceProviderCode}`);
      this.logger.log(`ApiKey: ${this.apiKey ? '[OK]' : '[MISSING]'}`);
      this.logger.log(`PublicKey: ${this.publicKey ? '[OK]' : '[MISSING]'}`);

      const formattedPhone = this.formatPhoneNumber(request.customerPhone);
      this.logger.log(`Formatted phone: ${formattedPhone}`);

      const transactionRef = this.generateValidTransactionReference();
      const thirdPartyRef = this.generateValidThirdPartyReference();

      const payload = {
        input_TransactionReference: transactionRef,
        input_CustomerMSISDN: formattedPhone,
        input_Amount: request.amount.toString(),
        input_ThirdPartyReference: thirdPartyRef,
        input_ServiceProviderCode: this.serviceProviderCode,
      };

      const bearerToken = this.getBearerToken();

      const fullUrl = `${this.baseUrl}/ipg/v1x/c2bPayment/singleStage/`;
      this.logger.log(`Full URL: ${fullUrl}`);
      this.logger.log(`Payload: ${JSON.stringify(payload)}`);

      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${bearerToken}`,
          'Origin': 'developer.mpesa.vm.co.mz',
        },
        body: JSON.stringify(payload),
      });

      this.logger.log(`Response status: ${response.status}`);
      this.logger.log(`Response headers: ${JSON.stringify(Object.fromEntries(response.headers))}`);

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const textResponse = await response.text();
        this.logger.error(`Expected JSON but received: ${contentType}`);
        this.logger.error(`Response body: ${textResponse.substring(0, 500)}...`);

        throw new Error(`API returned non-JSON response. Status: ${response.status}, Content-Type: ${contentType}`);
      }

      const responseData = await response.json();
      this.logger.log(`M-Pesa response: ${JSON.stringify(responseData)}`);

      if (!response.ok) {
        throw new Error(`API error: ${response.status} - ${responseData.output_ResponseDesc || 'Unknown error'}`);
      }

      return {
        success: responseData.output_ResponseCode === 'INS-0',
        transactionId: responseData.output_TransactionID,
        conversationId: responseData.output_ConversationID,
        responseCode: responseData.output_ResponseCode,
        responseDescription: responseData.output_ResponseDesc,
        thirdPartyReference: thirdPartyRef,
        rawResponse: {
          ...responseData,
          originalThirdPartyReference: request.thirdPartyReference,
        },
      };
    } catch (error) {
      this.logger.error(`M-Pesa payment error: ${error.message}`, error.stack);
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
      const payload = {
        input_QueryReference: transactionId,
        input_ServiceProviderCode: this.serviceProviderCode,
        input_ThirdPartyReference: transactionId,
      };

      const bearerToken = this.getBearerToken();
      const fullUrl = `${this.baseUrl}/ipg/v1x/queryTransactionStatus/`;

      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${bearerToken}`,
          'Origin': 'developer.mpesa.vm.co.mz',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000),
      });

      const responseData = await response.json();
      this.logger.log(`M-Pesa verification response: ${JSON.stringify(responseData)}`);

      return {
        success: responseData.output_ResponseCode === 'INS-0',
        transactionId,
        responseCode: responseData.output_ResponseCode,
        responseDescription: responseData.output_ResponseDesc,
        thirdPartyReference: transactionId,
        rawResponse: responseData,
      };
    } catch (error) {
      this.logger.error(`M-Pesa verification error: ${error.message}`, error.stack);
      return {
        success: false,
        responseCode: 'ERROR',
        responseDescription: `Verification failed: ${error.message}`,
        thirdPartyReference: transactionId,
      };
    }
  }

  private getBearerToken(): string {
    try {
      const publicKeyPem = `-----BEGIN PUBLIC KEY-----\n${this.publicKey}\n-----END PUBLIC KEY-----`;

      const encrypted = crypto.publicEncrypt(
        {
          key: publicKeyPem,
          padding: crypto.constants.RSA_PKCS1_PADDING,
        },
        Buffer.from(this.apiKey, 'utf8'),
      );

      const bearerToken = encrypted.toString('base64');
      this.logger.log(`Generated bearer token length: ${bearerToken.length}`);

      return bearerToken;
    } catch (error) {
      this.logger.error(`Error generating bearer token: ${error.message}`, error.stack);
      throw new Error(`Erro ao gerar token de autenticação: ${error.message}`);
    }
  }

  private generateValidTransactionReference(): string {
    const timestamp = Date.now().toString().slice(-8);
    return `T${timestamp}`;
  }

  private generateValidThirdPartyReference(): string {
    const timestamp = Date.now().toString().slice(-6);
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${timestamp}${randomStr}`.substring(0, 20);
  }

  private formatPhoneNumber(phoneNumber: string): string {
    const cleaned = phoneNumber.replace(/\D/g, '');

    if (cleaned.startsWith('258')) {
      return cleaned;
    }

    if (cleaned.startsWith('0')) {
      return '258' + cleaned.substring(1);
    }

    if (!cleaned.startsWith('258')) {
      return '258' + cleaned;
    }

    return cleaned;
  }
}
