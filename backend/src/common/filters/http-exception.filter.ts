import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number;
    let message: string | string[];
    let error: string;
    let details: any = null;

    // Log do erro para debugging
    this.logger.error(
      `Exception caught: ${exception instanceof Error ? exception.message : 'Unknown error'}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || exception.message;
        error = responseObj.error || exception.name;
        details = responseObj.details || null;

        if (details && details.originalError) {
          error = details.originalError;
          message = responseObj.message;
          delete details.originalError;
          if (Object.keys(details).length === 0) {
            details = null;
          }
        }
      } else {
        message = exceptionResponse;
        error = exception.name;
      }
    } else if (exception instanceof QueryFailedError) {
      // Tratar erros de banco de dados
      status = HttpStatus.BAD_REQUEST;
      error = 'Database Error';
      
      const dbError = exception as any;
      
      // Tratar erros específicos do PostgreSQL/MySQL
      if (dbError.code === '23505' || dbError.errno === 1062) {
        message = 'Recurso já existe. Verifique os dados únicos como email ou nome.';
      } else if (dbError.code === '23503' || dbError.errno === 1452) {
        message = 'Referência inválida. Verifique se todos os IDs fornecidos existem.';
      } else if (dbError.code === '23502' || dbError.errno === 1048) {
        message = 'Campo obrigatório não fornecido.';
      } else if (dbError.code === '22001' || dbError.errno === 1406) {
        message = 'Dados muito longos para o campo especificado.';
      } else {
        message = 'Erro na operação do banco de dados. Verifique os dados fornecidos.';
      }
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Erro interno do servidor. Tente novamente mais tarde.';
      error = 'Internal Server Error';
    }

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      error,
      ...(details && { details }),
    };

    response.status(status).json(errorResponse);
  }
}