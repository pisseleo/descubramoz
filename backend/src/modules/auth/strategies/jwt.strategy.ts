import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { User } from '../../../entities/user.entity';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    configService: ConfigService,
  ) {
    const secret = configService.get<string>('jwt.secret') || 'super-secret-jwt-key';

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload | any): Promise<User> {
    // Suportar tokens antigos que possam usar outras chaves (userId/id)
    const rawId = payload?.sub ?? payload?.userId ?? payload?.id;

    const numericUserId = Number(rawId);

    if (!Number.isFinite(numericUserId) || !Number.isInteger(numericUserId) || numericUserId <= 0) {
      throw new UnauthorizedException('ID de usuário inválido no token');
    }

    try {
      const user = await this.userRepository.findOne({
        where: { id: numericUserId, is_active: true },
      });

      if (!user) {
        throw new UnauthorizedException('Usuário não encontrado ou inativo');
      }

      return user;
    } catch (error) {
      throw error;
    }
  }
}
