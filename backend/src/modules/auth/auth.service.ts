import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, IsNull, MoreThan } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

import { User, UserType } from '../../entities/user.entity';
import { ProviderUser } from '../../entities/provider-user.entity';
import { RolePermission } from '../../entities/role-permission.entity';
import { EmailService } from './email.service';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { ActivityLogService } from '../../activity-log/activity-log.service';
import { ActivityActionType } from '../../entities/activity-log.entity';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AuthResponse } from './dto/auth-response.dto';
import { AuthAction, AuthLog } from '../../entities/auth-log.entity';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(ProviderUser)
    private providerUserRepository: Repository<ProviderUser>,
    @InjectRepository(RolePermission)
    private rolePermissionRepository: Repository<RolePermission>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private emailService: EmailService,
    private activityLogService: ActivityLogService,
    @InjectRepository(AuthLog)
    private authLogRepository: Repository<AuthLog>,
  ) {}

  async register(registerDto: RegisterDto, req: any): Promise<AuthResponse> {
    const { email, password, name, user_type } = registerDto;

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      await this.logAuthAction(
        undefined,
        AuthAction.REGISTER,
        false,
        'Email já existe',
      );
      throw new ConflictException('Email já existe');
    }

    // Validate user_type - prevent admin creation via registration
    const allowedTypes = [UserType.TOURIST, UserType.PROVIDER];
    // Only default to TOURIST if user_type is explicitly undefined
    const finalUserType = user_type !== undefined ? user_type : UserType.TOURIST;
    
    if (!allowedTypes.includes(finalUserType)) {
      await this.logAuthAction(
        undefined,
        AuthAction.REGISTER,
        false,
        'Contas administrativas não podem ser criadas via registro',
      );
      throw new BadRequestException('Contas administrativas não podem ser criadas via registro. Use o sistema apropriado de solicitação de acesso.');
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const user = this.userRepository.create({
      email,
      password: hashedPassword,
      name,
      user_type: finalUserType,
      is_active: true,
      email_verified: false,
    });

    const savedUser = await this.userRepository.save(user);

    // Log successful registration
    await this.logAuthAction(savedUser.id, AuthAction.REGISTER, true);

    // Generate tokens
    const tokens = await this.generateTokens(savedUser);

    // Save refresh token
    await this.updateRefreshToken(savedUser.id, tokens.refresh_token);

    return {
      user: this.sanitizeUser(savedUser),
      has_provider_associated: false,
      ...tokens,
    };
  }

  async login(loginDto: LoginDto, req: any): Promise<AuthResponse> {
    const { email, password } = loginDto;

    // Add timeout to prevent hanging requests
    const loginPromise = this.performLogin(loginDto, req);
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Login timeout')), 30000)
    );

    try {
      const authResponse = await Promise.race([loginPromise, timeoutPromise]) as AuthResponse;
      // Log successful login
      await this.activityLogService.createLog(
        authResponse.user.id,
        ActivityActionType.LOGIN,
        { email: authResponse.user.email },
        req.ip,
        req.headers['user-agent'],
      );
      return authResponse;
    } catch (error) {
      // Log failed login attempt
      await this.logAuthAction(
        undefined,
        AuthAction.FAILED_LOGIN,
        false,
        error.message,
        req,
      );
      if (error.message === 'Login timeout') {
        throw new UnauthorizedException('Tempo de requisição de login esgotado. Tente novamente.');
      }
      throw error;
    }
  }

  private async performLogin(loginDto: LoginDto, req: any): Promise<AuthResponse> {
    const { email, password } = loginDto;

    const user = await this.validateUser(email, password);
    if (!user) {
      await this.logAuthAction(
        undefined,
        AuthAction.FAILED_LOGIN,
        false,
        'Credenciais inválidas',
      );
      throw new UnauthorizedException('Credenciais inválidas');
    }

    if (!user.is_active) {
      await this.logAuthAction(
        user.id,
        AuthAction.FAILED_LOGIN,
        false,
        'Account deactivated',
      );
      throw new UnauthorizedException('Sua conta foi suspensa ou bloqueada. Entre em contato com o suporte para mais informações.');
    }

    await this.userRepository.update(user.id, {
      last_login: new Date(),
    });

    await this.logAuthAction(user.id, AuthAction.LOGIN, true);

    const tokens = await this.generateTokens(user);

    await this.updateRefreshToken(user.id, tokens.refresh_token);

    let providerInfo: any = null;
    let hasProviderAssociated = false;

    if (user.user_type === UserType.PROVIDER) {
      const providerUser = await this.providerUserRepository.findOne({
        where: { user_id: user.id },
        relations: ['provider', 'role'],
      });

      if (providerUser && providerUser.provider) {
        if (!providerUser.provider.is_active) {
          await this.logAuthAction(
            user.id,
            AuthAction.FAILED_LOGIN,
            false,
            'Provider deactivated',
          );
          throw new UnauthorizedException('Sua empresa/provider foi desativada. Entre em contato com o suporte para mais informações.');
        }

        hasProviderAssociated = true;
        providerInfo = {
          id: providerUser.provider.id,
          company_name: providerUser.provider.company_name,
          description: providerUser.provider.description,
          address: providerUser.provider.address,
          company_phone: providerUser.provider.company_phone,
          company_email: providerUser.provider.company_email,
          website: providerUser.provider.website,
          logo: providerUser.provider.logo,
          is_verified: providerUser.provider.is_verified,
          status: providerUser.provider.status,
          latitude: providerUser.provider.latitude,
          longitude: providerUser.provider.longitude,
          role: providerUser.role?.type ?? providerUser.providerRole ?? 'staff',
        };
      }
    }

    const userWithRole = await this.userRepository.findOne({
      where: { id: user.id },
      relations: ['role'],
    });

    const roles = userWithRole?.role ? [{
      id: userWithRole.role.id,
      type: userWithRole.role.type,
      designation: userWithRole.role.designation,
      created_at: userWithRole.created_at,
    }] : [];

    let permissions: any[] = [];

    if (userWithRole?.role_id) {
      const rolePermissions = await this.rolePermissionRepository.find({
        where: { role_id: userWithRole.role_id },
        relations: ['permission'],
      });

      permissions = rolePermissions.map(rolePermission => ({
        id: rolePermission.permission.id,
        name: rolePermission.permission.name,
        description: rolePermission.permission.description,
        role_id: rolePermission.role_id,
      }));
    }

    return {
      user: this.sanitizeUser(user),
      provider_info: providerInfo,
      has_provider_associated: hasProviderAssociated,
      roles,
      permissions,
      ...tokens,
    };
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (
      user &&
      user.password &&
      (await bcrypt.compare(password, user.password))
    ) {
      return user;
    }

    return null;
  }

  async refreshTokens(
    userId: number,
    refreshToken: string,
  ): Promise<AuthResponse> {
    const refreshSecret = this.configService.get<string>('jwt.refreshSecret');

    const payload = await this.jwtService.verifyAsync<any>(refreshToken, {
      secret: refreshSecret,
    }).catch(() => {
      throw new UnauthorizedException('Acesso negado');
    });

    const tokenUserId = Number(payload?.sub);
    if (!Number.isInteger(tokenUserId) || tokenUserId !== userId) {
      throw new UnauthorizedException('Acesso negado');
    }

    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user || !user.refresh_token) {
      throw new UnauthorizedException('Acesso negado');
    }

    const refreshTokenMatches = await bcrypt.compare(
      refreshToken,
      user.refresh_token,
    );

    if (!refreshTokenMatches) {
      throw new UnauthorizedException('Acesso negado');
    }

    const tokens = await this.generateTokens(user);
    await this.updateRefreshToken(user.id, tokens.refresh_token);

    return {
      user: this.sanitizeUser(user),
      has_provider_associated: false,
      ...tokens,
    };
  }

  async logout(userId: number, req: any): Promise<void> {
    await this.updateRefreshToken(userId, null);

    // Log successful logout
    await this.activityLogService.createLog(
      userId,
      ActivityActionType.LOGOUT,
      { message: 'User logged out' },
      req.ip,
      req.headers['user-agent'],
    );
  }

  async forgotPassword(email: string, req: any): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      // Don't reveal if email exists
      return;
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpires = new Date(Date.now() + 3600000); // 1 hour

    // Hash reset token before saving
    const hashedResetToken = await bcrypt.hash(resetToken, 10);

    await this.userRepository.update(user.id, {
      reset_password_token: hashedResetToken,
      reset_password_expires: resetTokenExpires,
    });

    // Send reset email
    await this.emailService.sendPasswordResetEmail(user.email, resetToken);

    await this.logAuthAction(
      user.id,
      AuthAction.PASSWORD_RESET_REQUEST,
      true,
    );
  }

  async resetPassword(
    resetPasswordDto: ResetPasswordDto,
    req: any,
  ): Promise<void> {
    const { token, password } = resetPasswordDto;

    const users = await this.userRepository.find({
      where: {
        reset_password_token: Not(IsNull()),
        reset_password_expires: MoreThan(new Date()),
      },
    });

    let user: User | null = null;

    // Find user with matching token
    for (const u of users) {
      if (
        u.reset_password_token &&
        u.reset_password_expires &&
        u.reset_password_expires > new Date() &&
        (await bcrypt.compare(token, u.reset_password_token))
      ) {
        user = u;
        break;
      }
    }

    if (!user) {
      throw new BadRequestException('Token de redefinição inválido ou expirado');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Update password and clear reset token
    await this.userRepository.update(user.id, {
      password: hashedPassword,
      reset_password_token: undefined,
      reset_password_expires: undefined,
      refresh_token: undefined, // Invalidate all sessions
    });

    await this.logAuthAction(user.id, AuthAction.PASSWORD_RESET, true);
  }

  async changePassword(
    userId: number,
    changePasswordDto: ChangePasswordDto,
    req: any,
  ): Promise<void> {
    const { currentPassword, newPassword } = changePasswordDto;

    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user || !user.password) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Senha atual incorreta');
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update password and invalidate all sessions
    await this.userRepository.update(userId, {
      password: hashedNewPassword,
      refresh_token: undefined,
    });

    await this.logAuthAction(userId, AuthAction.PASSWORD_RESET, true);
  }

  async handleOAuthLogin(
    profile: any,
    provider: string,
    req: any,
  ): Promise<AuthResponse> {
    const { id, emails, displayName, photos } = profile;
    const email = emails?.[0]?.value;

    if (!email) {
      throw new BadRequestException('Email não fornecido pelo provedor OAuth');
    }

    let user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      // Create new user
      user = this.userRepository.create({
        email,
        name: displayName || email.split('@')[0],
        user_type: UserType.TOURIST,
        is_active: true,
        email_verified: true,
        avatar: photos?.[0]?.value,
        google_id: provider === 'google' ? id : null,
        facebook_id: provider === 'facebook' ? id : null,
      });

      user = await this.userRepository.save(user);
    } else {
      // Update OAuth ID if not set
      const updateData: any = {
        last_login: new Date(),
      };

      if (provider === 'google' && !user.google_id) {
        updateData.google_id = id;
      } else if (provider === 'facebook' && !user.facebook_id) {
        updateData.facebook_id = id;
      }

      await this.userRepository.update(user.id, updateData);
    }

    await this.logAuthAction(
      user.id,
      AuthAction.OAUTH_LOGIN,
      true,
      provider,
    );

    const tokens = await this.generateTokens(user);
    await this.updateRefreshToken(user.id, tokens.refresh_token);

    return {
      user: this.sanitizeUser(user),
      has_provider_associated: false,
      ...tokens,
    };
  }

  private async generateTokens(user: User) {
    // Buscar informações do provider se o usuário for do tipo provider
    let providerInfo: JwtPayload['provider'] = null;
    const roles: string[] = [];

    if (user.user_type === UserType.PROVIDER) {
      const providerUser = await this.providerUserRepository.findOne({
        where: { 
          user_id: user.id,
          is_active: true 
        },
        relations: ['provider', 'role']
      });

      if (providerUser) {
        providerInfo = {
          provider_id: providerUser.provider_id,
          company_name: providerUser.provider.company_name,
          is_verified: providerUser.provider.is_verified,
        };
        // Garantir que o login funcione mesmo se role_id/role estiver nulo
        roles.push(providerUser.role?.type ?? providerUser.providerRole ?? 'staff');
      }
    }

    // Adicionar role baseada no tipo de usuário
    roles.push(user.user_type);

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      user_type: user.user_type,
      roles: roles,
      provider: providerInfo,
    };

    const [access_token, refresh_token] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.secret'),
        expiresIn: this.configService.get<string>('jwt.expiresIn'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        expiresIn: this.configService.get<string>('jwt.refreshExpiresIn'),
      }),
    ]);

    return {
      access_token,
      refresh_token,
    };
  }

  private async updateRefreshToken(userId: number, refreshToken: string | null) {
    if (refreshToken === null) {
      await this.userRepository.update(userId, {
        refresh_token: null,
      });
      return;
    }
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.userRepository.update(userId, {
      refresh_token: hashedRefreshToken,
    });
  }

  private sanitizeUser(user: User) {
    const { password, refresh_token, reset_password_token, ...sanitized } =
      user;
    return sanitized as Omit<User, 'password' | 'refresh_token' | 'reset_password_token'>;
  }

  async getCurrentUserWithProvider(userId: number): Promise<{
    user: Partial<User>;
    provider_info: any;
    has_provider_associated: boolean;
    roles: any[];
    permissions: any[];
  }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['role'], // Incluir o relacionamento com role
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    let providerInfo: any = null;
    let hasProviderAssociated = false;

    // Se o usuário for do tipo provider, buscar informações do provider
    if (user.user_type === UserType.PROVIDER) {
      const providerUser = await this.providerUserRepository.findOne({
        where: { user_id: user.id },
        relations: ['provider', 'role'],
      });

      if (providerUser && providerUser.provider) {
        // Relaxado: sempre expor provider_info (frontend decide com base em is_verified)
        hasProviderAssociated = true;
        providerInfo = {
          id: providerUser.provider.id,
          company_name: providerUser.provider.company_name,
          description: providerUser.provider.description,
          address: providerUser.provider.address,
          company_phone: providerUser.provider.company_phone,
          company_email: providerUser.provider.company_email,
          website: providerUser.provider.website,
          logo: providerUser.provider.logo,
          is_verified: providerUser.provider.is_verified,
          status: providerUser.provider.status,
          latitude: providerUser.provider.latitude,
          longitude: providerUser.provider.longitude,
          role: providerUser.role?.type ?? providerUser.providerRole ?? 'staff',
        };
      }
    }

    // Buscar role do usuário diretamente da tabela users
    const roles = user.role ? [{
      id: user.role.id,
      type: user.role.type,
      designation: user.role.designation,
      created_at: user.created_at, // Usar created_at do user já que não temos mais user_roles
    }] : [];

    // Buscar permissions baseadas no role do usuário
    let permissions: any[] = [];

    if (user.role_id) {
      const rolePermissions = await this.rolePermissionRepository.find({
        where: { role_id: user.role_id },
        relations: ['permission'],
      });

      permissions = rolePermissions.map(rolePermission => ({
        id: rolePermission.permission.id,
        name: rolePermission.permission.name,
        description: rolePermission.permission.description,
        role_id: rolePermission.role_id,
      }));
    }

    return {
      user: this.sanitizeUser(user),
      provider_info: providerInfo,
      has_provider_associated: hasProviderAssociated,
      roles,
      permissions,
    };
  }

  private loadGoogleCredentials(): { clientId: string; clientSecret: string } | null {
    const credentialsPath = this.configService.get<string>('oauth.google.credentialsPath');
    
    if (!credentialsPath) {
      return null;
    }

    try {
      const fullPath = path.isAbsolute(credentialsPath)
        ? credentialsPath
        : path.join(process.cwd(), credentialsPath);
      
      if (!fs.existsSync(fullPath)) {
        console.warn(`Google credentials file not found at: ${fullPath}`);
        return null;
      }

      const credentialsContent = fs.readFileSync(fullPath, 'utf8');
      const credentials = JSON.parse(credentialsContent);

      // Support both OAuth2 client credentials format
      if (credentials.web) {
        return {
          clientId: credentials.web.client_id,
          clientSecret: credentials.web.client_secret,
        };
      } else if (credentials.client_id && credentials.client_secret) {
        return {
          clientId: credentials.client_id,
          clientSecret: credentials.client_secret,
        };
      }

      return null;
    } catch (error) {
      console.error('Error loading Google credentials file:', error);
      return null;
    }
  }

  private validateRedirectUri(redirectUri: string, allowedUris: string[]): boolean {
    if (allowedUris.length === 0) {
      return true; // No restrictions if no URIs configured
    }

    // Normalize URIs for comparison (remove trailing slashes)
    const normalized = redirectUri.replace(/\/$/, '');
    return allowedUris.some(uri => uri.replace(/\/$/, '') === normalized);
  }

  async googleLogin(authCode: string, redirectUriFromClient?: string, req?: any): Promise<AuthResponse> {
    const startTime = Date.now();
    const requestId = req?.requestId || `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    try {
      // Load credentials from file if available, otherwise use environment variables
      const fileCredentials = this.loadGoogleCredentials();
      const clientId = fileCredentials?.clientId || this.configService.get<string>('oauth.google.clientId');
      const clientSecret = fileCredentials?.clientSecret || this.configService.get<string>('oauth.google.clientSecret');
      
      // Get allowed redirect URIs
      const allowedRedirectUris = this.configService.get<string[]>('oauth.google.redirectUris') || [];
      const defaultRedirectUri = this.configService.get<string>('oauth.google.redirectUri') || 
                                 `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/callback`;

      if (!clientId || !clientSecret) {
        throw new BadRequestException('Credenciais do Google OAuth não configuradas');
      }

      // Determine which redirect URI to use
      let redirectUri: string;
      
      if (redirectUriFromClient) {
        // If client provided redirect_uri, validate it against allowed list
        if (allowedRedirectUris.length > 0 && !this.validateRedirectUri(redirectUriFromClient, allowedRedirectUris)) {
          throw new BadRequestException(
            `URI de redirecionamento inválida. URIs permitidas: ${allowedRedirectUris.join(', ')}`
          );
        }
        redirectUri = redirectUriFromClient;
      } else {
        // Use default redirect URI
        redirectUri = defaultRedirectUri;
        
        // If we have allowed URIs and default is not in the list, add it
        if (allowedRedirectUris.length > 0 && !this.validateRedirectUri(redirectUri, allowedRedirectUris)) {
          this.logger.warn(
            `Default redirect URI ${redirectUri} is not in allowed list`,
          );
        }
      }

      this.logger.log(
        `[Google OAuth] Exchanging authorization code for access token... ${JSON.stringify(
          {
            redirectUri,
            requestId,
          },
        )}`,
      );

      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code: authCode,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      this.logger.log(
        `[Google OAuth] Token exchange response status: ${
          tokenResponse.status
        } ${tokenResponse.statusText} ${JSON.stringify({
          requestId,
        })}`,
      );

      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.json().catch(() => ({}));
        const errorMessage = errorData.error_description || errorData.error || 'Código de autorização inválido';
        
        this.logger.error(
          `Google OAuth token exchange failed: ${JSON.stringify({
            status: tokenResponse.status,
            statusText: tokenResponse.statusText,
            error: errorData,
            redirectUri,
            hasCode: !!authCode,
            allowedUris: allowedRedirectUris,
          })}`,
        );

        throw new BadRequestException(`Erro do Google OAuth: ${errorMessage}`);
      }

      const tokenData = await tokenResponse.json();
      this.logger.log(
        `[Google OAuth] Token exchange successful ${JSON.stringify({
          requestId,
          hasAccessToken: !!tokenData.access_token,
          hasRefreshToken: !!tokenData.refresh_token,
          tokenType: tokenData.token_type,
          expiresIn: tokenData.expires_in,
        })}`,
      );

      this.logger.log(
        `[Google OAuth] Fetching user information from Google... ${JSON.stringify(
          {
            requestId,
          },
        )}`,
      );

      const userResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      });

      this.logger.log(
        `[Google OAuth] User info response status: ${
          userResponse.status
        } ${userResponse.statusText} ${JSON.stringify({
          requestId,
        })}`,
      );

      if (!userResponse.ok) {
        const errorText = await userResponse.text().catch(() => 'Unknown error');
        this.logger.error(
          `[Google OAuth] Falha ao obter informações do usuário: ${JSON.stringify(
            {
              requestId,
              status: userResponse.status,
              statusText: userResponse.statusText,
              error: errorText,
            },
          )}`,
        );
        throw new BadRequestException('Falha ao obter informações do usuário do Google');
      }

      const googleUser = await userResponse.json();
      this.logger.log(
        `[Google OAuth] User information retrieved successfully ${JSON.stringify(
          {
            requestId,
            userId: googleUser.id,
            email: googleUser.email,
            name: googleUser.name,
            hasPicture: !!googleUser.picture,
          },
        )}`,
      );

      // Create profile object similar to passport strategy
      const profile = {
        id: googleUser.id,
        emails: [{ value: googleUser.email }],
        displayName: googleUser.name,
        photos: [{ value: googleUser.picture }],
      };

      this.logger.log(
        `[Google OAuth] Processing OAuth login... ${JSON.stringify({
          requestId,
          email: googleUser.email,
        })}`,
      );

      // Use existing OAuth login handler
      const authResponse = await this.handleOAuthLogin(profile, 'google', req);
      
      const duration = Date.now() - startTime;
      this.logger.log(
        `[Google OAuth] Authentication completed successfully ${JSON.stringify({
          requestId,
          duration: `${duration}ms`,
          userId: authResponse.user?.id,
          email: authResponse.user?.email,
        })}`,
      );

      return authResponse;
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(
        `[Google OAuth] Authentication failed: ${JSON.stringify({
          requestId,
          duration: `${duration}ms`,
          error: (error as Error).message,
          errorType: (error as Error).constructor.name,
          stack: (error as Error).stack,
          hasCode: !!authCode,
          redirectUriFromClient,
        })}`,
      );

      await this.logAuthAction(
        undefined,
        AuthAction.OAUTH_LOGIN,
        false,
        `Google login failed: ${error.message}`,
        req,
      );
      throw error;
    }
  }

  async facebookLogin(authCode: string, req: any): Promise<AuthResponse> {
    try {
      // Exchange authorization code for access token
      const tokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      const tokenUrl = `https://graph.facebook.com/v18.0/oauth/access_token?` +
        `client_id=${this.configService.get<string>('oauth.facebook.clientId') || ''}` +
        `&redirect_uri=${encodeURIComponent(process.env.FRONTEND_URL || 'http://localhost:3000')}/auth/callback` +
        `&client_secret=${this.configService.get<string>('oauth.facebook.clientSecret') || ''}` +
        `&code=${authCode}`;

      const tokenResponse2 = await fetch(tokenUrl);

      if (!tokenResponse2.ok) {
        throw new BadRequestException('Código de autorização inválido');
      }

      const tokenData = await tokenResponse2.json();

      // Get user info from Facebook
      const userResponse = await fetch(`https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${tokenData.access_token}`);

      if (!userResponse.ok) {
        throw new BadRequestException('Falha ao obter informações do usuário do Facebook');
      }

      const facebookUser = await userResponse.json();

      // Create profile object similar to passport strategy
      const profile = {
        id: facebookUser.id,
        emails: [{ value: facebookUser.email }],
        displayName: facebookUser.name,
        photos: [{ value: facebookUser.picture?.data?.url || '' }],
      };

      // Use existing OAuth login handler
      return await this.handleOAuthLogin(profile, 'facebook', req);
    } catch (error) {
      await this.logAuthAction(
        undefined,
        AuthAction.OAUTH_LOGIN,
        false,
        `Facebook login failed: ${error.message}`,
        req,
      );
      throw error;
    }
  }

  private async logAuthAction(
    userId: number | undefined,
    action: AuthAction,
    success: boolean,
    errorMessage?: string,
    req?: any,
  ) {
    const authLog = this.authLogRepository.create({
      user_id: userId,
      action,
      ip_address: req?.ip || req?.connection?.remoteAddress,
      user_agent: req?.get?.('User-Agent'),
      success,
      error_message: errorMessage,
    });

    await this.authLogRepository.save(authLog);
  }


}
