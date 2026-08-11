import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '../../../entities/user.entity';

export const GetProvider = createParamDecorator(
  async (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as User;
    
    if (!user) {
      return null;
    }

    // Buscar o provider associado ao usuário
    // Você pode implementar a lógica para buscar o provider do usuário
    // Por enquanto, retornamos um objeto com o user_id
    return {
      provider_id: user.id, // Assumindo que o user_id é o provider_id
      user_id: user.id,
      user_type: user.user_type
    };
  },
);

