import { RepairStatus } from '../generated/prisma/enums';
import type { Prisma } from '../generated/prisma/client';

import type { RepairFilter } from './dto/find-repair-orders.dto';

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

export const activeOrders: Prisma.RepairOrderWhereInput = {
  status: {
    notIn: [
      RepairStatus.DELIVERED,
      RepairStatus.CANCELLED,
      RepairStatus.UNREPAIRED,
    ],
  },
};

export function buildFilterWhere(
  filter: RepairFilter | undefined,
  now: Date,
): Prisma.RepairOrderWhereInput {
  if (!filter) {
    return {};
  }

  if (filter === 'OVERDUE') {
    // Una orden lista para retirar ya está terminada:
    // falta que venga el cliente.
    return {
      AND: [activeOrders, { status: { not: RepairStatus.READY_FOR_PICKUP } }],
      estimatedCompletionDate: { lt: now },
    };
  }

  if (filter === 'STALE') {
    const cutoff = new Date(now.getTime() - THREE_DAYS_MS);

    // Las notas, las fotos y los cambios de presupuesto no modifican
    // el updatedAt de la orden, así que se tienen en cuenta aparte.
    return {
      ...activeOrders,
      updatedAt: { lte: cutoff },
      OR: [{ quote: null }, { quote: { updatedAt: { lte: cutoff } } }],
      internalNotes: { none: { createdAt: { gt: cutoff } } },
      photos: { none: { createdAt: { gt: cutoff } } },
    };
  }

  // Presupuestos que el cliente respondió desde el enlace hace poco.
  if (filter === 'CLIENT_RESPONSE') {
    return {
      quote: {
        respondedByClient: true,
        respondedAt: { gte: new Date(now.getTime() - THREE_DAYS_MS) },
      },
    };
  }

  return { status: filter };
}

/** Cada palabra tiene que aparecer en alguno de los campos. */
export function buildSearchWhere(
  search: string | undefined,
): Prisma.RepairOrderWhereInput {
  const words = search?.trim().split(/\s+/).filter(Boolean) ?? [];

  return {
    AND: words.map((word) => {
      const matches = {
        // Escapa los comodines de LIKE.
        contains: word.replace(/[\\%_]/g, '\\$&'),
        mode: 'insensitive' as const,
      };

      return {
        OR: [
          { code: matches },
          { reportedIssue: matches },
          { diagnosis: matches },
          { device: { type: matches } },
          { device: { brand: matches } },
          { device: { model: matches } },
          { device: { client: { firstName: matches } } },
          { device: { client: { lastName: matches } } },
        ],
      };
    }),
  };
}
