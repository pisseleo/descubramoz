import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserType } from '../../../entities/user.entity';
import { ProviderUser, ProviderUserRole } from '../../../entities/provider-user.entity';

@Injectable()
export class ProviderRolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectRepository(ProviderUser)
    private providerUserRepository: Repository<ProviderUser>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<ProviderUserRole[]>(
      'provider-roles',
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as User;
    
    if (!user) {
      throw new ForbiddenException('Usuário não autenticado');
    }

    // Extrair providerId dos parâmetros da rota
    const providerId = request.params?.providerId || request.params?.id;
    
    if (!providerId) {
      throw new ForbiddenException('ID do provedor não encontrado na requisição');
    }

    // Verificar se o usuário é admin - admins podem acessar qualquer provider
    if (user.user_type === UserType.ADMIN || user.user_type === UserType.SUPERADMIN) {
      return true;
    }

    // Para usuários não-admin, verificar se o usuário tem associação com o provedor
    const providerUser = await this.providerUserRepository.findOne({
      where: {
        user_id: user.id,
        provider_id: parseInt(providerId),
        is_active: true,
      },
    });

    if (!providerUser) {
      throw new ForbiddenException('Usuário não está associado a este provedor');
    }

    // Verificar se o usuário tem um dos roles necessários
    const hasRole = requiredRoles.some((role) => providerUser.providerRole === role);
    
    if (!hasRole) {
      throw new ForbiddenException(
        `Usuário não possui o papel de provedor exigido. Requerido: ${requiredRoles.join(', ')}, Atual: ${providerUser.providerRole}`
      );
    }

    return true;
  }
}
