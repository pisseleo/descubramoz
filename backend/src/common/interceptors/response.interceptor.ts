import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { Request, Response } from 'express';

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  timestamp: string;
  path: string;
  method: string;
  data?: T;
  message?: string;
  requestId?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasPrevious: boolean;
    hasNext: boolean;
  };
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  private readonly logger = new Logger(ResponseInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const startTime = Date.now();
    const requestId = request['requestId'] || this.generateRequestId();

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;
        
        // Log de performance para operações lentas
        if (duration > 2000) {
          this.logger.warn(
            `Slow Response: ${request.method} ${request.url} - ${duration}ms - RequestId: ${requestId}`,
          );
        }
      }),
      map((data) => {
        const statusCode = response.statusCode || HttpStatus.OK;
        
        // Se os dados já estão no formato de resposta padronizada, retorna como está
        if (data && typeof data === 'object' && 'success' in data) {
          return {
            ...data,
            requestId,
          };
        }

        // Detectar se é uma resposta paginada
        const isPaginated = data && typeof data === 'object' && 'data' in data && 'pagination' in data;
        
        const baseResponse: ApiResponse<T> = {
          success: true,
          statusCode,
          timestamp: new Date().toISOString(),
          path: request.url,
          method: request.method,
          requestId,
        };

        if (isPaginated) {
          // Resposta paginada
          return {
            ...baseResponse,
            data: data.data,
            pagination: data.pagination,
          };
        } else {
          return {
            ...baseResponse,
            data,
          };
        }
      }),
      catchError((error) => {
        // O erro será tratado pelo ErrorHandlingInterceptor ou HttpExceptionFilter
        throw error;
      })
    );
  }

  private generateRequestId(): string {
    return `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Interceptor específico para operações de criação
 */
@Injectable()
export class CreateResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        response.status(HttpStatus.CREATED);
        
        return {
          success: true,
          statusCode: HttpStatus.CREATED,
          timestamp: new Date().toISOString(),
          path: request.url,
          method: request.method,
          data,
          message: 'Recurso criado com sucesso',
        };
      })
    );
  }
}

/**
 * Interceptor específico para operações de atualização
 */
@Injectable()
export class UpdateResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        return {
          success: true,
          statusCode: HttpStatus.OK,
          timestamp: new Date().toISOString(),
          path: request.url,
          method: request.method,
          data,
          message: 'Recurso atualizado com sucesso',
        };
      })
    );
  }
}

/**
 * Interceptor específico para operações de exclusão
 */
@Injectable()
export class DeleteResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<null>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    return next.handle().pipe(
      map(() => {
        response.status(HttpStatus.NO_CONTENT);
        
        return {
          success: true,
          statusCode: HttpStatus.NO_CONTENT,
          timestamp: new Date().toISOString(),
          path: request.url,
          method: request.method,
          message: 'Recurso removido com sucesso',
        };
      })
    );
  }
}