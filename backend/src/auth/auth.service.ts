import {
  Injectable,
  Logger,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { UsersService } from '../users/users.service';
import { RegisterDto, LoginDto, AuthResponseDto } from './dto/auth.dto';
import { User, UserRole } from '../entities/user.entity';
import { RefreshToken } from '../entities/refresh-token.entity';

/**
 * Roles allowed for public self-registration. Every other role must be
 * created through the authenticated users API by an owner/super admin.
 */
const PUBLIC_ROLES = [UserRole.CUSTOMER, UserRole.RESTAURANT_OWNER];

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly loginAttempts = new Map<string, {
    count: number;
    resetAt: number;
  }>();
  private readonly MAX_ATTEMPTS = 5;
  private readonly WINDOW_MS = 15 * 60 * 1000; // 15 minutes

  constructor(
    private readonly usersService: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokens: Repository<RefreshToken>,
  ) {}

  private secret(): string {
    return this.config.get<string>('JWT_SECRET') ?? 'dev-change-me-in-production';
  }

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    if (!PUBLIC_ROLES.includes(dto.role)) {
      throw new ConflictException(
        'Public registration is limited to customer and restaurant owner roles',
      );
    }
    const user = await this.usersService.create({
      email: dto.email,
      password: dto.password,
      name: dto.name,
      phone: dto.phone,
      role: dto.role,
      branchId: dto.branchId ?? undefined,
    });
    return this.loginResponse(user);
  }

  async login(dto: LoginDto, ip?: string): Promise<AuthResponseDto> {
    const key = `login:${ip ?? 'unknown'}:${dto.email.toLowerCase()}`;
    const now = Date.now();
    const record = this.loginAttempts.get(key);
    if (record && now > record.resetAt) {
      this.loginAttempts.delete(key);
    }
    const current = this.loginAttempts.get(key);
    if (current && current.count >= this.MAX_ATTEMPTS) {
      throw new HttpException(
        'Too many login attempts. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      this.recordFailure(key);
      throw new UnauthorizedException('Invalid credentials');
    }
    const valid =
      (await this.usersService.validatePassword(dto.password, user.passwordHash)) &&
      user.isActive;
    if (!valid) {
      this.recordFailure(key);
      throw new UnauthorizedException('Invalid credentials');
    }
    this.loginAttempts.delete(key);
    return this.loginResponse(user, ip);
  }

  async refresh(refreshToken: string, ip?: string): Promise<AuthResponseDto> {
    let payload: any;
    try {
      payload = this.jwt.verify(refreshToken, { secret: this.secret() });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (payload.type !== 'refresh' || !payload.sub || !payload.jti) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const token = await this.refreshTokens.findOneBy({ jti: payload.jti });
    if (!token || token.revoked || new Date(token.expiresAt) < new Date()) {
      if (token && token.revoked) {
        await this.refreshTokens.update(
          { userId: token.userId, revoked: false },
          { revoked: true },
        );
        this.logger.warn(`Refresh token reuse detected for user ${token.userId}`);
      }
      throw new UnauthorizedException('Invalid or revoked refresh token');
    }

    token.revoked = true;
    token.replacedByToken = refreshToken;
    await this.refreshTokens.save(token);

    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User inactive');
    }
    return this.loginResponse(user, ip);
  }

  async logout(refreshToken: string) {
    try {
      const payload = this.jwt.verify(refreshToken, { secret: this.secret() });
      if (payload.jti) {
        await this.refreshTokens.update({ jti: payload.jti }, { revoked: true });
      }
    } catch {
      // Token cannot be verified: nothing to revoke.
    }
    return { revoked: true };
  }

  async me(id: string): Promise<AuthResponseDto> {
    const user = await this.usersService.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.loginResponse(user);
  }

  private async loginResponse(
    user: User,
    ip?: string,
  ): Promise<AuthResponseDto> {
    const { accessToken, refreshToken } = await this.issueTokens(user, ip);
    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        branchId: user.branchId ?? null,
        restaurantId: user.restaurantId ?? null,
        branchIds: user.branchIds ?? [],
      },
    };
  }

  private async issueTokens(
    user: User,
    ip?: string,
  ): Promise<TokenPair> {
    const branchIds: string[] = user.branchIds?.length
      ? user.branchIds
      : user.branchId
      ? [user.branchId]
      : [];

    const accessPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurantId ?? null,
      branchIds,
      type: 'access',
    };
    const accessToken = await this.jwt.signAsync(accessPayload, {
      secret: this.secret(),
      expiresIn: '15m',
    });

    const jti = randomUUID();
    const refreshPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurantId ?? null,
      branchIds,
      type: 'refresh',
      jti,
    };
    const refreshToken = await this.jwt.signAsync(refreshPayload, {
      secret: this.secret(),
      expiresIn: '7d',
    });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.refreshTokens.save(
      this.refreshTokens.create({
        jti,
        userId: user.id,
        expiresAt,
        ip: ip ?? null,
        userAgent: null,
      }),
    );

    return { accessToken, refreshToken };
  }

  private recordFailure(key: string): void {
    const now = Date.now();
    const record = this.loginAttempts.get(key);
    this.loginAttempts.set(key, {
      count: (record?.count ?? 0) + 1,
      resetAt: record?.resetAt ?? now + this.WINDOW_MS,
    });
  }
}
