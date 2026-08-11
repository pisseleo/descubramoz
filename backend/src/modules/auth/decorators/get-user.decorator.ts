import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { User } from '../../../entities/user.entity';

export const GetUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext): User => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado na requisição');
    }

    const numericId = Number(user.id);
    if (!Number.isFinite(numericId) || !Number.isInteger(numericId) || numericId <= 0) {
      throw new UnauthorizedException('ID de usuário inválido na requisição');
    }

    return data ? user?.[data] : user;
  },
);
