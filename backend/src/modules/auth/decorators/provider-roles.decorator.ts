import { SetMetadata } from '@nestjs/common';
import { ProviderUserRole } from '../../../entities/provider-user.entity';

/**
 * Decorator para definir roles específicos de provedores necessários para acessar um endpoint
 * @param roles - Array de roles de provedor necessários (owner, manager, staff)
 */
export const ProviderRoles = (...roles: ProviderUserRole[]) => SetMetadata('provider-roles', roles);