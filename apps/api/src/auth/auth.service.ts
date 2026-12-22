import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import {
  createHash,
  timingSafeEqual,
} from 'node:crypto';

import { UsersService } from '../users/users.service';

import type { AppRole } from './decorators/roles.decorator';

import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { SetupDto } from './dto/setup.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async setup(input: SetupDto) {
    this.assertSetupKey(
      input.setupKey,
    );

    const userCount =
      await this.usersService.count();

    if (userCount > 0) {
      throw new ConflictException(
        'La configuración inicial ya fue realizada.',
      );
    }

    const user =
      await this.usersService.createInitialAdmin({
        name: input.name,
        email: input.email,
        password: input.password,
      });

    return {
      user,
    };
  }

  private assertSetupKey(
    providedKey: string,
  ): void {
    const expectedKey =
      this.configService.get<string>(
        'SETUP_KEY',
      );

    if (!expectedKey) {
      throw new ForbiddenException(
        'La configuración inicial está deshabilitada. Definí SETUP_KEY en el servidor.',
      );
    }

    const hash = (value: string) =>
      createHash('sha256')
        .update(value)
        .digest();

    if (
      !timingSafeEqual(
        hash(providedKey),
        hash(expectedKey),
      )
    ) {
      throw new ForbiddenException(
        'La clave de configuración es incorrecta.',
      );
    }
  }

  async login(input: LoginDto) {
    const user =
      await this.usersService.findByEmail(
        input.email,
      );

    if (!user || !user.isActive) {
      throw new UnauthorizedException(
        'Email o contraseña incorrectos.',
      );
    }

    const passwordIsValid =
      await this.usersService.verifyPassword(
        input.password,
        user.passwordHash,
      );

    if (!passwordIsValid) {
      throw new UnauthorizedException(
        'Email o contraseña incorrectos.',
      );
    }

    const accessToken =
      await this.signAccessToken(user);

    return {
      accessToken,

      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async changePassword(
    userId: string,
    input: ChangePasswordDto,
  ) {
    const user =
      await this.usersService.changePassword(
        userId,
        input.currentPassword,
        input.newPassword,
      );

    return {
      message:
        'Contraseña actualizada. Se cerró la sesión en tus otros dispositivos.',

      accessToken:
        await this.signAccessToken(user),
    };
  }

  private signAccessToken(user: {
    id: string;
    email: string;
    role: AppRole;
    tokenVersion: number;
  }): Promise<string> {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenVersion:
        user.tokenVersion,
    });
  }
}