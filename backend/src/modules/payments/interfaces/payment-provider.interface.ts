export interface PaymentRequest {
  amount: number;
  currency: string;
  customerPhone: string;
  transactionReference: string;
  thirdPartyReference: string;
  description?: string;
}

export interface PaymentResponse {
  success: boolean;
  transactionId?: string;
  conversationId?: string;
  responseCode: string;
  responseDescription: string;
  thirdPartyReference: string;
  rawResponse?: any;
}

export interface PaymentProvider {
  processPayment(request: PaymentRequest): Promise<PaymentResponse>;
  verifyPayment(transactionId: string): Promise<PaymentResponse>;
  getProviderName(): string;
}