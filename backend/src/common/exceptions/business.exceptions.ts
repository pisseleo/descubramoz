import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Exception para validação de dados com detalhes específicos
 */
export class ValidationException extends HttpException {
  constructor(message: string, details?: any) {
    super({
      message,
      error: 'Validation Error',
      details: details || null
    }, HttpStatus.BAD_REQUEST);
  }
}

/**
 * Exception para erros de lógica de negócio
 */
export class BusinessLogicException extends HttpException {
  constructor(message: string, details?: any) {
    super({
      message,
      error: 'Business Logic Error',
      details: details || null
    }, HttpStatus.UNPROCESSABLE_ENTITY);
  }
}

/**
 * Exception customizada para não autorizado
 */
export class CustomUnauthorizedException extends HttpException {
  constructor(message: string = 'Não autorizado', details?: any) {
    super({
      message,
      error: 'Unauthorized',
      details: details || null
    }, HttpStatus.UNAUTHORIZED);
  }
}

/**
 * Exception para recursos não encontrados com mensagens específicas
 */
export class ResourceNotFoundException extends HttpException {
  constructor(resource: string, identifier?: string | number) {
    const message = identifier 
      ? `${resource} com ID ${identifier} não encontrado`
      : `${resource} não encontrado`;
    
    super({
      message,
      error: 'Not Found',
      details: {
        resource,
        identifier,
        suggestion: 'Verifique se o ID está correto e se o recurso existe'
      }
    }, HttpStatus.NOT_FOUND);
  }
}

/**
 * Exception para recursos já existentes
 */
export class ResourceAlreadyExistsException extends HttpException {
  constructor(resource: string, field: string, value: string) {
    super({
      message: `${resource} com ${field} '${value}' já existe`,
      error: 'Conflict',
      details: {
        resource,
        field,
        value,
        suggestion: `Escolha um ${field} diferente ou verifique se já existe um ${resource} com estes dados`
      }
    }, HttpStatus.CONFLICT);
  }
}

/**
 * Exception para operações não permitidas
 */
export class OperationNotAllowedException extends HttpException {
  constructor(operation: string, reason: string) {
    super({
      message: `Operação '${operation}' não permitida: ${reason}`,
      error: 'Forbidden',
      details: {
        operation,
        reason,
        suggestion: 'Verifique suas permissões ou o estado atual do recurso'
      }
    }, HttpStatus.FORBIDDEN);
  }
}

/**
 * Exception para dados inválidos com detalhes específicos
 */
export class InvalidDataException extends HttpException {
  constructor(field: string, value: any, expectedFormat: string) {
    super({
      message: `Dados inválidos no campo '${field}'`,
      error: 'Bad Request',
      details: {
        field,
        value,
        expectedFormat,
        suggestion: `O campo '${field}' deve estar no formato: ${expectedFormat}`
      }
    }, HttpStatus.BAD_REQUEST);
  }
}

/**
 * Exception para recursos indisponíveis
 */
export class ResourceUnavailableException extends HttpException {
  constructor(resource: string, reason: string) {
    super({
      message: `${resource} não está disponível: ${reason}`,
      error: 'Conflict',
      details: {
        resource,
        reason,
        suggestion: 'Tente novamente mais tarde ou escolha outro recurso'
      }
    }, HttpStatus.CONFLICT);
  }
}

/**
 * Exception para limites excedidos
 */
export class LimitExceededException extends HttpException {
  constructor(limitType: string, current: number, maximum: number) {
    super({
      message: `Limite de ${limitType} excedido`,
      error: 'Bad Request',
      details: {
        limitType,
        current,
        maximum,
        suggestion: `Reduza para no máximo ${maximum} ${limitType}`
      }
    }, HttpStatus.BAD_REQUEST);
  }
}

/**
 * Exception para dependências não atendidas
 */
export class DependencyNotMetException extends HttpException {
  constructor(dependency: string, requirement: string) {
    super({
      message: `Dependência não atendida: ${dependency}`,
      error: 'Bad Request',
      details: {
        dependency,
        requirement,
        suggestion: `Certifique-se de que: ${requirement}`
      }
    }, HttpStatus.BAD_REQUEST);
  }
}

/**
 * Exception para recursos expirados
 */
export class ResourceExpiredException extends HttpException {
  constructor(resource: string, expiredAt: Date) {
    super({
      message: `${resource} expirou em ${expiredAt.toISOString()}`,
      error: 'Gone',
      details: {
        resource,
        expiredAt: expiredAt.toISOString(),
        suggestion: 'Solicite um novo recurso ou renove o existente'
      }
    }, HttpStatus.GONE);
  }
}

/**
 * Exception para falhas de integração externa
 */
export class ExternalServiceException extends HttpException {
  constructor(service: string, operation: string, reason?: string) {
    super({
      message: `Falha na integração com ${service}`,
      error: 'Service Unavailable',
      details: {
        service,
        operation,
        reason,
        suggestion: 'Tente novamente em alguns minutos. Se o problema persistir, entre em contato com o suporte'
      }
    }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}