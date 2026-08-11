import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { Request, Response } from 'express';
import {
  ValidationException,
  ResourceNotFoundException,
  BusinessLogicException,
  CustomUnauthorizedException,
} from '../exceptions/business.exceptions';

export interface ErrorResponse {
  success: false;
  statusCode: number;
  timestamp: string;
  path: string;
  method: string;
  message: string | string[];
  error: string;
  details?: any;
  requestId?: string;
}

@Injectable()
export class ErrorHandlingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ErrorHandlingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const requestId = this.generateRequestId();

    // Adicionar requestId ao request para tracking
    request['requestId'] = requestId;

    return next.handle().pipe(
      tap(() => {
        if (request.method !== 'GET') {
          this.logger.log(
            `${request.method} ${request.url} - Success - RequestId: ${requestId}`,
          );
        }
      }),
      catchError((error) => {
        const errorResponse = this.handleError(error, request, requestId);
        
        // Log detalhado do erro
        this.logError(error, request, requestId, errorResponse);
        
        // Definir status code na resposta
        response.status(errorResponse.statusCode);
        
        // Retornar apenas a mensagem de erro sem metadados
        const simpleError = {
          message: errorResponse.message,
          error: errorResponse.error,
          ...(errorResponse.details && { details: errorResponse.details })
        };
        
        return throwError(() => new HttpException(simpleError, errorResponse.statusCode));
      }),
    );
  }

  private handleError(error: any, request: Request, requestId: string): ErrorResponse {
    const baseResponse: Omit<ErrorResponse, 'statusCode' | 'message' | 'error'> = {
      success: false,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      requestId,
    };

    if (error instanceof ValidationException) {
      const response = error.getResponse() as any;
      return {
        ...baseResponse,
        statusCode: HttpStatus.BAD_REQUEST,
        message: response.message || error.message,
        error: response.error || 'Validation Error',
        details: response.details || null,
      };
    }

    if (error instanceof ResourceNotFoundException) {
      const response = error.getResponse() as any;
      return {
        ...baseResponse,
        statusCode: HttpStatus.NOT_FOUND,
        message: response.message || error.message,
        error: response.error || 'Resource Not Found',
        details: response.details || null,
      };
    }

    if (error instanceof BusinessLogicException) {
      const response = error.getResponse() as any;
      return {
        ...baseResponse,
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        message: response.message || error.message,
        error: response.error || 'Business Logic Error',
        details: response.details || null,
      };
    }

    if (error instanceof CustomUnauthorizedException) {
      const response = error.getResponse() as any;
      return {
        ...baseResponse,
        statusCode: HttpStatus.UNAUTHORIZED,
        message: response.message || error.message,
        error: response.error || 'Unauthorized',
        details: response.details || null,
      };
    }

    // Tratar HttpException padrão do NestJS
    if (error instanceof HttpException) {
      const status = error.getStatus();
      const exceptionResponse = error.getResponse();
      
      let message: string | string[];
      let details: any = null;
      
      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || error.message;
        details = responseObj.details || null;
      } else {
        message = exceptionResponse;
      }

      return {
        ...baseResponse,
        statusCode: status,
        message,
        error: error.name,
        details,
      };
    }

    return {
      ...baseResponse,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Erro interno do servidor. Tente novamente mais tarde.',
      error: 'Internal Server Error',
      details: process.env.NODE_ENV === 'development' ? {
        originalError: error.message,
        stack: error.stack,
      } : null,
    };
  }

  private logError(
    error: any,
    request: Request,
    requestId: string,
    errorResponse: ErrorResponse,
  ): void {
    const logContext = {
      requestId,
      method: request.method,
      url: request.url,
      userAgent: request.get('User-Agent'),
      ip: request.ip,
      statusCode: errorResponse.statusCode,
      errorType: error.constructor.name,
    };

    if (errorResponse.statusCode >= 500) {
      this.logger.error(
        `Internal Server Error - ${error.message}`,
        {
          ...logContext,
          stack: error.stack,
          details: errorResponse.details,
        },
      );
    } else if (errorResponse.statusCode >= 400) {
      this.logger.warn(
        `Client Error - ${errorResponse.message}`,
        logContext,
      );
    } else {
      this.logger.log(
        `Handled Error - ${errorResponse.message}`,
        logContext,
      );
    }
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Interceptor específico para logging de performance
 */
@Injectable()
export class PerformanceLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(PerformanceLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const startTime = Date.now();

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;
        
        // Log apenas para operações que demoram mais que 1 segundo
        if (duration > 1000) {
          this.logger.warn(
            `Slow Request: ${request.method} ${request.url} - ${duration}ms`,
            {
              method: request.method,
              url: request.url,
              duration,
              requestId: request['requestId'],
            },
          );
        } else if (duration > 500) {
          this.logger.log(
            `Request: ${request.method} ${request.url} - ${duration}ms`,
          );
        }
      }),
    );
  }
}