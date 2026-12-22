import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import {
  ConfigService,
} from '@nestjs/config';

import {
  JwtService,
} from '@nestjs/jwt';

import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

jest.mock(
  '../users/users.service',
  () => ({
    UsersService: class {},
  }),
);

import {
  AuthService,
} from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;

  const usersServiceMock = {
    count:
      jest.fn<
        () => Promise<number>
      >(),

    createInitialAdmin:
      jest.fn<
        (input: {
          name: string;
          email: string;
          password: string;
        }) => Promise<unknown>
      >(),

    findByEmail:
      jest.fn<
        (
          email: string,
        ) => Promise<any>
      >(),

    verifyPassword:
      jest.fn<
        (
          password: string,
          passwordHash: string,
        ) => Promise<boolean>
      >(),

    changePassword:
      jest.fn<
        (
          userId: string,
          currentPassword: string,
          newPassword: string,
        ) => Promise<unknown>
      >(),
  };

  const jwtServiceMock = {
    signAsync:
      jest.fn<
        (
          payload:
            Record<string, unknown>,
        ) => Promise<string>
      >(),
  };

  const configServiceMock = {
    get:
      jest.fn<
        (
          key: string,
        ) => string | undefined
      >(),
  };

  const setupInput = {
    name: 'Lucas',
    email:
      'lucas@tallertrack.local',
    password:
      'TallerTrack123!',
    setupKey:
      'clave-de-instalacion',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    configServiceMock
      .get
      .mockReturnValue(
        'clave-de-instalacion',
      );

    authService =
      new AuthService(
        usersServiceMock as never,
        jwtServiceMock as unknown as JwtService,
        configServiceMock as unknown as ConfigService,
      );
  });

  it(
    'logs in an active user and includes tokenVersion',
    async () => {
      const user = {
        id: 'user-1',
        name: 'Lucas',
        email:
          'lucas@tallertrack.local',
        passwordHash:
          'stored-hash',
        role: 'ADMIN',
        isActive: true,
        tokenVersion: 3,
      };

      usersServiceMock
        .findByEmail
        .mockResolvedValue(
          user,
        );

      usersServiceMock
        .verifyPassword
        .mockResolvedValue(
          true,
        );

      jwtServiceMock
        .signAsync
        .mockResolvedValue(
          'jwt-token',
        );

      const result =
        await authService.login({
          email:
            user.email,
          password:
            'TallerTrack123!',
        });

      expect(
        jwtServiceMock.signAsync,
      ).toHaveBeenCalledWith({
        sub: 'user-1',
        email:
          'lucas@tallertrack.local',
        role: 'ADMIN',
        tokenVersion: 3,
      });

      expect(
        result.accessToken,
      ).toBe(
        'jwt-token',
      );
    },
  );

  it(
    'rejects an unknown user',
    async () => {
      usersServiceMock
        .findByEmail
        .mockResolvedValue(
          null,
        );

      await expect(
        authService.login({
          email:
            'noexiste@tallertrack.local',
          password:
            'incorrecta',
        }),
      ).rejects.toThrow(
        UnauthorizedException,
      );
    },
  );

  it(
    'rejects an inactive user',
    async () => {
      usersServiceMock
        .findByEmail
        .mockResolvedValue({
          id: 'user-1',
          name: 'Lucas',
          email:
            'lucas@tallertrack.local',
          passwordHash:
            'stored-hash',
          role: 'ADMIN',
          isActive: false,
          tokenVersion: 0,
        });

      await expect(
        authService.login({
          email:
            'lucas@tallertrack.local',
          password:
            'TallerTrack123!',
        }),
      ).rejects.toThrow(
        UnauthorizedException,
      );
    },
  );

  it(
    'rejects an incorrect password',
    async () => {
      usersServiceMock
        .findByEmail
        .mockResolvedValue({
          id: 'user-1',
          name: 'Lucas',
          email:
            'lucas@tallertrack.local',
          passwordHash:
            'stored-hash',
          role: 'ADMIN',
          isActive: true,
          tokenVersion: 0,
        });

      usersServiceMock
        .verifyPassword
        .mockResolvedValue(
          false,
        );

      await expect(
        authService.login({
          email:
            'lucas@tallertrack.local',
          password:
            'incorrecta',
        }),
      ).rejects.toThrow(
        UnauthorizedException,
      );
    },
  );

  it(
    'rejects setup when users already exist',
    async () => {
      usersServiceMock
        .count
        .mockResolvedValue(
          1,
        );

      await expect(
        authService.setup(
          setupInput,
        ),
      ).rejects.toThrow(
        ConflictException,
      );
    },
  );

  it(
    'changes the password and returns a token for the new session version',
    async () => {
      usersServiceMock
        .changePassword
        .mockResolvedValue({
          id: 'user-1',
          email:
            'lucas@tallertrack.local',
          role: 'ADMIN',
          tokenVersion: 4,
        });

      jwtServiceMock
        .signAsync
        .mockResolvedValue(
          'new-token',
        );

      const result =
        await authService.changePassword(
          'user-1',
          {
            currentPassword:
              'old-password',
            newPassword:
              'new-password',
          },
        );

      expect(
        usersServiceMock
          .changePassword,
      ).toHaveBeenCalledWith(
        'user-1',
        'old-password',
        'new-password',
      );

      expect(
        jwtServiceMock.signAsync,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: 'user-1',
          tokenVersion: 4,
        }),
      );

      expect(result).toEqual({
        message:
          'Contraseña actualizada. Se cerró la sesión en tus otros dispositivos.',
        accessToken:
          'new-token',
      });
    },
  );

  it(
    'creates the initial admin with the right setup key',
    async () => {
      usersServiceMock
        .count
        .mockResolvedValue(0);

      usersServiceMock
        .createInitialAdmin
        .mockResolvedValue({
          id: 'user-1',
        });

      await expect(
        authService.setup(
          setupInput,
        ),
      ).resolves.toEqual({
        user: {
          id: 'user-1',
        },
      });

      expect(
        usersServiceMock
          .createInitialAdmin,
      ).toHaveBeenCalledWith({
        name: setupInput.name,
        email: setupInput.email,
        password:
          setupInput.password,
      });
    },
  );

  it.each([
    ['is wrong', 'otra-clave'],
    ['is not configured', undefined],
    ['is empty', ''],
  ])(
    'rejects setup when the server setup key %s',
    async (_case, serverKey) => {
      configServiceMock
        .get
        .mockReturnValue(
          serverKey,
        );

      await expect(
        authService.setup(
          setupInput,
        ),
      ).rejects.toThrow(
        ForbiddenException,
      );

      expect(
        usersServiceMock
          .createInitialAdmin,
      ).not.toHaveBeenCalled();
    },
  );
});
