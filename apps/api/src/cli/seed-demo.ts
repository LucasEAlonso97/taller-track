import { HttpException, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { PrismaModule } from '../database/prisma.module';
import { PrismaService } from '../database/prisma.service';
import { seedDemoData } from '../demo/demo-seeder';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
})
class SeedDemoModule {}

async function run(): Promise<void> {
  const app = await NestFactory.createApplicationContext(SeedDemoModule, {
    logger: false,
    abortOnError: false,
  });

  try {
    const { orders } = await seedDemoData(app.get(PrismaService), {
      force: process.argv.includes('--force'),
    });

    console.log(`Listo: ${orders} órdenes de ejemplo con fechas de hoy.`);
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
      'No se pudieron cargar los ejemplos. Revisá DATABASE_URL y que la base esté disponible.',
    );
    console.error(detail.trim().split('\n').at(-1));
  }

  process.exitCode = 1;
});
