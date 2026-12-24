import { BadRequestException } from '@nestjs/common';

import type { PrismaService } from '../database/prisma.service';

import {
  demoClients,
  demoDevices,
  demoOrders,
  type DemoOrder,
} from './demo-data';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Los ids fijos permiten volver a correr la carga sin duplicar nada y
 * reconocer qué registros son de ejemplo.
 */
const demoId = (group: 'c' | 'd' | 'e' | 'f', index: number): string =>
  `de300000-000${group}-4000-8000-${String(index + 1).padStart(12, '0')}`;

const clientId = (index: number) => demoId('c', index);
const deviceId = (index: number) => demoId('d', index);
const orderId = (index: number) => demoId('e', index);
const trackingToken = (index: number) => demoId('f', index);

/**
 * Carga las órdenes de ejemplo con fechas relativas a hoy.
 * Si ya estaban, las renueva. Nunca modifica otras órdenes.
 */
export async function seedDemoData(
  prisma: PrismaService,
  { force = false, now = new Date() } = {},
): Promise<{ orders: number }> {
  const demoOrderIds = demoOrders.map((_, index) => orderId(index));

  const otherOrders = await prisma.repairOrder.count({
    where: { id: { notIn: demoOrderIds } },
  });

  if (otherOrders > 0 && !force) {
    throw new BadRequestException(
      `La base ya tiene ${otherOrders} órdenes que no son de ejemplo. Para agregar los ejemplos igual, sin modificarlas, usá --force.`,
    );
  }

  const admin = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });

  const userId = admin?.id ?? null;
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS);

  await prisma.$transaction(
    async (tx) => {
      await tx.repairOrder.deleteMany({ where: { id: { in: demoOrderIds } } });

      for (const [index, client] of demoClients.entries()) {
        await tx.client.upsert({
          where: { id: clientId(index) },
          create: { id: clientId(index), ...client },
          update: client,
        });
      }

      for (const [index, { client, ...device }] of demoDevices.entries()) {
        const data = { ...device, clientId: clientId(client) };

        await tx.device.upsert({
          where: { id: deviceId(index) },
          create: { id: deviceId(index), ...data },
          update: data,
        });
      }

      for (const [index, order] of demoOrders.entries()) {
        await tx.repairOrder.create({
          data: buildOrder(index, order, userId, daysAgo),
        });
      }
    },
    { timeout: 60_000 },
  );

  return { orders: demoOrders.length };
}

function buildOrder(
  index: number,
  order: DemoOrder,
  userId: string | null,
  daysAgo: (days: number) => Date,
) {
  const { diagnosis, quote, history, notes = [], estimatedInDays } = order;
  const createdAt = daysAgo(history[0].daysAgo);
  const last = history[history.length - 1];

  return {
    id: orderId(index),
    trackingToken: trackingToken(index),
    code: `TT-${createdAt.getFullYear()}-${order.suffix}`,
    deviceId: deviceId(order.device),
    reportedIssue: order.issue,
    status: last.status,
    createdAt,
    updatedAt: daysAgo(last.daysAgo),
    deliveredAt: last.status === 'DELIVERED' ? daysAgo(last.daysAgo) : null,

    estimatedCompletionDate:
      estimatedInDays === undefined ? null : daysAgo(-estimatedInDays),

    ...(diagnosis && {
      diagnosis: diagnosis.text,
      diagnosisUpdatedAt: daysAgo(diagnosis.daysAgo),
      diagnosisUpdatedById: userId,
    }),

    statusHistory: {
      create: history.map((item) => ({
        status: item.status,
        createdAt: daysAgo(item.daysAgo),
        changedById: item.byClient ? null : userId,
        changedByClient: item.byClient ?? false,
      })),
    },

    internalNotes: {
      create: notes.map((note) => ({
        content: note.content,
        createdAt: daysAgo(note.daysAgo),
        createdById: userId,
      })),
    },

    ...(quote && {
      quote: {
        create: {
          amount: quote.amount,
          description: quote.description,
          status: quote.status,
          createdAt: daysAgo(quote.daysAgo),
          updatedAt: daysAgo(quote.respondedDaysAgo ?? quote.daysAgo),
          updatedById: userId,

          ...(quote.respondedDaysAgo !== undefined && {
            respondedAt: daysAgo(quote.respondedDaysAgo),
            respondedById: quote.byClient ? null : userId,
            respondedByClient: quote.byClient ?? false,
          }),
        },
      },
    }),
  };
}
