import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Request, Response } from 'express';

import { AuthService } from './auth.service';
import { GetUser } from './decorators/get-user.decorator';
import { GetProvider } from './decorators/get-provider.decorator';
import { User } from '../../entities/user.entity';
import { JwtPayload } from './interfaces/jwt-payload.interface';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { FacebookAuthDto } from './dto/facebook-auth.dto';
import { AuthResponse } from './dto/auth-response.dto';
import { 
  ValidationException,
  BusinessLogicException,
  ResourceNotFoundException,
  CustomUnauthorizedException
} from '../../common/exceptions/business.exceptions';

@ApiTags('Authentication')
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'User successfully registered',
    type: AuthResponse,
  })
  async register(
    @Body() registerDto: RegisterDto,
    @Req() req: Request,
  ): Promise<AuthResponse> {
    try {
      if (!registerDto.email || !registerDto.email.includes('@')) {
        throw new ValidationException(
          'Email inválido',
          { providedEmail: registerDto.email }
        );
      }

      if (!registerDto.password || registerDto.password.length < 6) {
        throw new ValidationException(
          'Senha deve ter pelo menos 6 caracteres',
          { passwordLength: registerDto.password?.length }
        );
      }

      if (!registerDto.name || registerDto.name.trim().length === 0) {
        throw new ValidationException(
          'Nome é obrigatório',
          { providedName: registerDto.name }
        );
      }

      return await this.authService.register(registerDto, req);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      
      if (error.message === 'Email já existe' || error.message?.includes('duplicate') || error.message?.includes('already exists')) {
        throw new BusinessLogicException(
          'Email já existe',
          { email: registerDto.email }
        );
      }
      
      throw new BusinessLogicException(
        'Erro no cadastro',
        { email: registerDto.email, originalError: error.message }
      );
    }
  }

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User successfully logged in',
    type: AuthResponse,
  })
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
  ): Promise<AuthResponse> {
    try {
      if (!loginDto.email || !loginDto.email.includes('@')) {
        throw new ValidationException(
          'Email inválido',
          { providedEmail: loginDto.email }
        );
      }

      if (!loginDto.password || loginDto.password.length === 0) {
        throw new ValidationException(
          'Senha é obrigatória',
          {}
        );
      }

      return await this.authService.login(loginDto, req);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      
      if (error.message?.includes('Invalid credentials') || error.message?.includes('Unauthorized')) {
        throw new CustomUnauthorizedException(
          'Credenciais inválidas',
          { email: loginDto.email }
        );
      }
      
      throw new BusinessLogicException(
        'Erro no login',
        { email: loginDto.email, originalError: error.message }
      );
    }
  }

  @Post('refresh')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Token successfully refreshed',
    type: AuthResponse,
  })
  async refreshTokens(
    @Body() refreshTokenDto: RefreshTokenDto,
  ): Promise<AuthResponse> {
    try {
      if (!refreshTokenDto.userId || refreshTokenDto.userId <= 0) {
        throw new ValidationException(
          'ID do usuário inválido',
          { providedUserId: refreshTokenDto.userId }
        );
      }

      if (!refreshTokenDto.refreshToken || refreshTokenDto.refreshToken.trim().length === 0) {
        throw new ValidationException(
          'Token de refresh é obrigatório',
          {}
        );
      }

      return await this.authService.refreshTokens(
        refreshTokenDto.userId,
        refreshTokenDto.refreshToken,
      );
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      
      if (error.message?.includes('Invalid refresh token') || error.message?.includes('expired')) {
        throw new CustomUnauthorizedException(
          'Token expirado',
          { userId: refreshTokenDto.userId }
        );
      }
      
      throw new BusinessLogicException(
        'Erro ao renovar token',
        { userId: refreshTokenDto.userId, originalError: error.message }
      );
    }
  }

  @Post('logout')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'User successfully logged out',
  })
  async logout(@GetUser() user: User, @Req() req: Request): Promise<void> {
    return this.authService.logout(user.id, req);
  }

  @Post('forgot-password')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Request password reset' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Password reset email sent if user exists',
  })
  async forgotPassword(
    @Body() forgotPasswordDto: ForgotPasswordDto,
    @Req() req: Request,
  ): Promise<void> {
    try {
      if (!forgotPasswordDto.email || !forgotPasswordDto.email.includes('@')) {
        throw new ValidationException(
          'Email inválido',
          { providedEmail: forgotPasswordDto.email }
        );
      }

      return await this.authService.forgotPassword(forgotPasswordDto.email, req);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      
      // Para segurança, não revelamos se o email existe ou não
      // Sempre retornamos sucesso, mas logamos o erro internamente
      throw new BusinessLogicException(
        'Erro ao processar solicitação',
        { email: forgotPasswordDto.email, originalError: error.message }
      );
    }
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Reset password with token' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Password successfully reset',
  })
  async resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
    @Req() req: Request,
  ): Promise<void> {
    try {
      if (!resetPasswordDto.token || resetPasswordDto.token.trim().length === 0) {
        throw new ValidationException(
          'Token de redefinição é obrigatório',
          {}
        );
      }

      if (!resetPasswordDto.password || resetPasswordDto.password.length < 6) {
        throw new ValidationException(
          'Nova senha deve ter pelo menos 6 caracteres',
          { passwordLength: resetPasswordDto.password?.length }
        );
      }

      return await this.authService.resetPassword(resetPasswordDto, req);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      
      if (error.message?.includes('Invalid token') || error.message?.includes('expired')) {
        throw new ValidationException(
          'Token inválido ou expirado',
          'O link de redefinição de senha é inválido ou expirou. Solicite um novo link.'
        );
      }
      
      throw new BusinessLogicException(
        'Erro ao redefinir senha',
        { originalError: error.message }
      );
    }
  }

  @Post('change-password')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Change password for authenticated user' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Password successfully changed',
  })
  async changePassword(
    @GetUser() user: User,
    @Body() changePasswordDto: ChangePasswordDto,
    @Req() req: Request,
  ): Promise<void> {
    try {
      if (!user || !user.id) {
        throw new ValidationException(
          'Usuário não identificado',
          { userId: user?.id }
        );
      }

      if (!changePasswordDto.currentPassword || changePasswordDto.currentPassword.length === 0) {
        throw new ValidationException(
          'Senha atual é obrigatória',
          {}
        );
      }

      if (!changePasswordDto.newPassword || changePasswordDto.newPassword.length < 6) {
        throw new ValidationException(
          'Nova senha deve ter pelo menos 6 caracteres',
          { passwordLength: changePasswordDto.newPassword?.length }
        );
      }

      if (changePasswordDto.currentPassword === changePasswordDto.newPassword) {
        throw new ValidationException(
          'A nova senha deve ser diferente da senha atual',
          {}
        );
      }

      return await this.authService.changePassword(user.id, changePasswordDto, req);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      
      if (error.message?.includes('Invalid current password') || error.message?.includes('incorrect')) {
        throw new CustomUnauthorizedException(
          'Senha atual incorreta',
          { userId: user?.id }
        );
      }
      
      throw new BusinessLogicException(
        'Erro ao alterar senha',
        { userId: user?.id, originalError: error.message }
      );
    }
  }

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Get current user profile with provider information',
    description: 'Returns current user profile with provider information if user is a provider and provider is verified'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Current user profile with provider information',
  })
  async getCurrentUser(@GetUser() user: User) {
    try {
      if (!user || !user.id) {
        throw new ValidationException(
          'Usuário não identificado',
          { userId: user?.id }
        );
      }

      const userProfile = await this.authService.getCurrentUserWithProvider(user.id);
      if (!userProfile) {
        throw new ResourceNotFoundException(
          'User',
          user.id.toString()
        );
      }

      return userProfile;
    } catch (error) {
      if (error instanceof ValidationException || error instanceof ResourceNotFoundException) {
        throw error;
      }
      
      throw new BusinessLogicException(
        'Erro ao carregar perfil',
        { userId: user?.id, originalError: error.message }
      );
    }
  }

  @Get('token-info')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Get current token information including provider data',
    description: 'Returns detailed information from the JWT token including roles and provider information'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Token information including provider data',
  })
  async getTokenInfo(@GetUser() user: User, @GetProvider() provider: any) {
    // Extrair informações do token JWT
    const request = (user as any).__proto__?.constructor?.name === 'Object' ? 
      (user as any).request : null;
    
    const tokenPayload = request?.user as JwtPayload;
    
    // Buscar informações completas do usuário incluindo roles e permissions
    const userWithRolesAndPermissions = await this.authService.getCurrentUserWithProvider(user.id);
    
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        user_type: user.user_type,
      },
      token_payload: tokenPayload,
      provider_info: provider,
      has_provider: !!provider,
      roles: userWithRolesAndPermissions.roles,
      permissions: userWithRolesAndPermissions.permissions,
    };
  }

  // OAuth Routes
  @Post('login/google')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Login with Google using authorization code',
    description: 'Exchange Google authorization code for JWT tokens'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User successfully logged in with Google',
    type: AuthResponse,
  })
  async googleLogin(
    @Body() googleAuthDto: GoogleAuthDto,
    @Req() req: Request,
  ): Promise<AuthResponse> {
    try {
      return await this.authService.googleLogin(
        googleAuthDto.code,
        googleAuthDto.redirect_uri,
        req,
      );
    } catch (error) {
      console.error('[Google OAuth Controller] Login request failed', {
        error: error.message,
        errorType: error.constructor.name,
        hasCode: !!googleAuthDto.code,
        redirectUri: googleAuthDto.redirect_uri,
        ip: req.ip,
      });

      if (error instanceof ValidationException) {
        throw new BadRequestException(error.message);
      }
      if (error instanceof BusinessLogicException) {
        throw new BadRequestException(error.message);
      }
      if (error instanceof CustomUnauthorizedException) {
        throw new UnauthorizedException(error.message);
      }
      throw error;
    }
  }

  @Post('login/facebook')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Login with Facebook using authorization code',
    description: 'Exchange Facebook authorization code for JWT tokens'
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User successfully logged in with Facebook',
    type: AuthResponse,
  })
  async facebookLogin(
    @Body() facebookAuthDto: FacebookAuthDto,
    @Req() req: Request,
  ): Promise<AuthResponse> {
    try {
      return await this.authService.facebookLogin(facebookAuthDto.code, req);
    } catch (error) {
      if (error instanceof ValidationException) {
        throw new BadRequestException(error.message);
      }
      if (error instanceof BusinessLogicException) {
        throw new BadRequestException(error.message);
      }
      if (error instanceof CustomUnauthorizedException) {
        throw new UnauthorizedException(error.message);
      }
      throw error;
    }
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthCallback(@Req() req: Request, @Res() res: Response) {
    const authResponse = await this.authService.handleOAuthLogin(
      req.user,
      'google',
      req,
    );

    // Redirect to frontend with tokens
    const redirectUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/callback?token=${authResponse.access_token}&refresh=${authResponse.refresh_token}`;
    res.redirect(redirectUrl);
  }

  @Get('facebook/callback')
  @UseGuards(AuthGuard('facebook'))
  async facebookAuthCallback(@Req() req: Request, @Res() res: Response) {
    const authResponse = await this.authService.handleOAuthLogin(
      req.user,
      'facebook',
      req,
    );

    // Redirect to frontend with tokens
    const redirectUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/callback?token=${authResponse.access_token}&refresh=${authResponse.refresh_token}`;
    res.redirect(redirectUrl);
  }
}
