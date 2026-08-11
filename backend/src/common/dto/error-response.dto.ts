import { ApiProperty } from '@nestjs/swagger';

export class BaseErrorResponseDto {
  @ApiProperty({
    description: 'Indica se a operação foi bem-sucedida',
    example: false,
  })
  success: false;

  @ApiProperty({
    description: 'Código de status HTTP',
    example: 400,
  })
  statusCode: number;

  @ApiProperty({
    description: 'Timestamp do erro',
    example: '2024-01-15T10:30:00.000Z',
  })
  timestamp: string;

  @ApiProperty({
    description: 'Caminho da requisição que gerou o erro',
    example: '/produtos/123',
  })
  path: string;

  @ApiProperty({
    description: 'Método HTTP da requisição',
    example: 'GET',
  })
  method: string;

  @ApiProperty({
    description: 'Mensagem de erro amigável ao usuário',
    example: 'Produto não encontrado',
    oneOf: [
      { type: 'string' },
      { type: 'array', items: { type: 'string' } },
    ],
  })
  message: string | string[];

  @ApiProperty({
    description: 'Tipo do erro',
    example: 'Not Found',
  })
  error: string;

  @ApiProperty({
    description: 'ID único da requisição para rastreamento',
    example: 'req_1642234567890_abc123def',
    required: false,
  })
  requestId?: string;

  @ApiProperty({
    description: 'Detalhes adicionais do erro (opcional)',
    required: false,
    example: { field: 'id', value: '123', reason: 'not_exists' },
  })
  details?: any;
}

export class ErrorResponseDto extends BaseErrorResponseDto {}

export class ValidationErrorResponseDto extends BaseErrorResponseDto {
  @ApiProperty({
    description: 'Código de status HTTP para erro de validação',
    example: 400,
  })
  declare statusCode: 400;

  @ApiProperty({
    description: 'Lista de erros de validação',
    example: [
      'Nome é obrigatório',
      'Email deve ter um formato válido',
      'Preço deve ser um número positivo',
    ],
  })
  declare message: string[];

  @ApiProperty({
    description: 'Tipo do erro de validação',
    example: 'Validation Error',
  })
  declare error: 'Validation Error';

  @ApiProperty({
    description: 'Detalhes dos campos com erro',
    example: {
      name: ['Nome é obrigatório'],
      email: ['Email deve ter um formato válido'],
      price: ['Preço deve ser um número positivo'],
    },
  })
  declare details: Record<string, string[]>;
}

export class NotFoundErrorResponseDto extends BaseErrorResponseDto {
  @ApiProperty({
    description: 'Código de status HTTP para recurso não encontrado',
    example: 404,
  })
  declare statusCode: 404;

  @ApiProperty({
    description: 'Mensagem indicando que o recurso não foi encontrado',
    example: 'Produto com ID 123 não encontrado',
  })
  declare message: string;

  @ApiProperty({
    description: 'Tipo do erro',
    example: 'Resource Not Found',
  })
  declare error: 'Resource Not Found';

  @ApiProperty({
    description: 'Detalhes sobre o recurso não encontrado',
    example: { resource: 'produto', id: '123' },
    required: false,
  })
  declare details?: { resource: string; id: string | number };
}

export class UnauthorizedErrorResponseDto extends BaseErrorResponseDto {
  @ApiProperty({
    description: 'Código de status HTTP para não autorizado',
    example: 401,
  })
  declare statusCode: 401;

  @ApiProperty({
    description: 'Mensagem de erro de autorização',
    example: 'Token de acesso inválido ou expirado',
  })
  declare message: string;

  @ApiProperty({
    description: 'Tipo do erro de autorização',
    example: 'Unauthorized',
  })
  declare error: 'Unauthorized';
}

export class BusinessLogicErrorResponseDto extends BaseErrorResponseDto {
  @ApiProperty({
    description: 'Código de status HTTP para erro de lógica de negócio',
    example: 422,
  })
  declare statusCode: 422;

  @ApiProperty({
    description: 'Mensagem de erro de lógica de negócio',
    example: 'Não é possível cancelar uma reserva já confirmada',
  })
  declare message: string;

  @ApiProperty({
    description: 'Tipo do erro de lógica de negócio',
    example: 'Business Logic Error',
  })
  declare error: 'Business Logic Error';

  @ApiProperty({
    description: 'Detalhes sobre a regra de negócio violada',
    example: { rule: 'booking_cancellation', currentStatus: 'confirmed' },
    required: false,
  })
  declare details?: { rule: string; [key: string]: any };
}

export class InternalServerErrorResponseDto extends BaseErrorResponseDto {
  @ApiProperty({
    description: 'Código de status HTTP para erro interno',
    example: 500,
  })
  declare statusCode: 500;

  @ApiProperty({
    description: 'Mensagem de erro interno',
    example: 'Erro interno do servidor. Tente novamente mais tarde.',
  })
  declare message: string;

  @ApiProperty({
    description: 'Tipo do erro interno',
    example: 'Internal Server Error',
  })
  declare error: 'Internal Server Error';
}

export class ForbiddenErrorResponseDto extends BaseErrorResponseDto {
  @ApiProperty({
    description: 'Código de status HTTP para acesso negado',
    example: 403,
  })
  declare statusCode: 403;

  @ApiProperty({
    description: 'Mensagem de erro de autorização',
    example: 'Você não tem permissão para acessar este recurso',
  })
  declare message: string;

  @ApiProperty({
    description: 'Tipo do erro',
    example: 'Forbidden',
  })
  declare error: 'Forbidden';
}

export class ConflictErrorResponseDto extends BaseErrorResponseDto {
  @ApiProperty({
    description: 'Código de status HTTP para conflito',
    example: 409,
  })
  declare statusCode: 409;

  @ApiProperty({
    description: 'Mensagem de erro de conflito',
    example: 'Email já está em uso por outro usuário',
  })
  declare message: string;

  @ApiProperty({
    description: 'Tipo do erro',
    example: 'Conflict',
  })
  declare error: 'Conflict';
}