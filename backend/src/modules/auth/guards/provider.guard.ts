import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { User, UserType } from '../../../entities/user.entity';

@Injectable()
export class ProviderGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as User;

    if (!user) {
      throw new ForbiddenException('Usuário não autenticado');
    }

    // Verificar se o usuário é do tipo PROVIDER
    if (user.user_type !== UserType.PROVIDER) {
      throw new ForbiddenException('Usuário deve ser um provedor');
    }

    return true;
  }
}

