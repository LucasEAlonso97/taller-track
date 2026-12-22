import { HttpException, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { PrismaModule } from '../database/prisma.module';
import { UsersModule } from '../users/users.module';
import { UsersService } from '../users/users.service';

// Solo lo necesario: así alcanza con definir DATABASE_URL.
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UsersModule,
  ],
})
class ResetAdminPasswordModule {}

async function run(): Promise<void> {
  const app = await NestFactory.createApplicationContext(
    ResetAdminPasswordModule,
    { logger: false, abortOnError: false },
  );

  try {
    const { email, password } = await app
      .get(UsersService)
      .resetAdminPassword(process.argv[2]);

    console.log(`Contraseña temporal para ${email}: ${password}`);
    console.log(
      'Se cerraron sus sesiones. Ingresá y cambiala desde "Mi cuenta".',
    );
  } finally {
    await app.close();
  }
}

run().catch((error: unknown) => {
  if (error instanceof HttpException) {
    console.error(error.message);
  } else {
    const detail = error instanceof Error ? error.message : String(error);

    console.error(
      'No se pudo restablecer la contraseña. Revisá DATABASE_URL y que la base esté disponible.',
    );
    console.error(detail.trim().split('\n').at(-1));
  }

  process.exitCode = 1;
});
