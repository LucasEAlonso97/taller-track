import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import type { AuthenticatedRequest } from './auth.guard';

import { type AppRole, ROLES_KEY } from '../decorators/roles.decorator';

const READ_METHODS = ['GET', 'HEAD'];

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<AppRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const user = request.user;

    // Se controla acá para que alcance a todas las rutas,
    // incluidas las que se agreguen después.
    if (user?.role === 'VIEWER' && !READ_METHODS.includes(request.method)) {
      throw new ForbiddenException(
        'Tu usuario es de solo lectura: no puede hacer cambios.',
      );
    }

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    if (!user) {
      throw new UnauthorizedException('Autenticación requerida.');
    }

    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        'No tenés permisos para realizar esta acción.',
      );
    }

    return true;
  }
}
