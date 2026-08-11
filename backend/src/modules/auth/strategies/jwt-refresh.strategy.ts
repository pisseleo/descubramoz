import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { User } from '../../../entities/user.entity';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    configService: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        configService.get<string>('jwt.refreshSecret') ||
        'fallback-refresh-secret',
      passReqToCallback: true,
    } as any);
  }

  async validate(req: Request, payload: any): Promise<User> {
    const refreshToken = req.get('Authorization')?.replace('Bearer', '').trim();
    const { sub: userId } = payload;

    const user = await this.userRepository.findOne({
      where: { id: userId, is_active: true },
    });

    if (!user || !refreshToken) {
      throw new UnauthorizedException();
    }

    return user;
  }
}
