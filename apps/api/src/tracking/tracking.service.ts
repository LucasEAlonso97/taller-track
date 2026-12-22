import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../database/prisma.service';
import { QuoteStatus, RepairStatus } from '../generated/prisma/enums';

import type { RespondQuoteDto } from './dto/respond-quote.dto';

@Injectable()
export class TrackingService {
  constructor(private readonly prisma: PrismaService) {}

  async findByToken(trackingToken: string) {
    const order = await this.prisma.repairOrder.findUnique({
      where: {
        trackingToken,
      },

      select: {
        code: true,
        status: true,
        reportedIssue: true,
        diagnosis: true,
        estimatedCompletionDate: true,
        createdAt: true,
        updatedAt: true,

        device: {
          select: {
            type: true,
            brand: true,
            model: true,
          },
        },

        quote: {
          select: {
            amount: true,
            description: true,
            status: true,
            respondedAt: true,
            updatedAt: true,
          },
        },

        statusHistory: {
          select: {
            status: true,
            createdAt: true,
          },

          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(
        'No se encontró una reparación con ese código de seguimiento',
      );
    }

    return order;
  }

  async respondQuote(
    trackingToken: string,
    { status, quoteUpdatedAt }: RespondQuoteDto,
  ) {
    const order = await this.prisma.repairOrder.findUnique({
      where: {
        trackingToken,
      },

      select: {
        id: true,
      },
    });

    if (!order) {
      throw new NotFoundException(
        'No se encontró una reparación con ese código de seguimiento',
      );
    }

    const nextStatus =
      status === QuoteStatus.APPROVED
        ? RepairStatus.IN_REPAIR
        : RepairStatus.UNREPAIRED;

    await this.prisma.$transaction(async (tx) => {
      // Las condiciones van en la misma escritura: si el taller cambió el
      // presupuesto o llegaron dos respuestas juntas, no se pisa nada.
      const quote = await tx.repairQuote.updateMany({
        where: {
          repairOrderId: order.id,
          status: QuoteStatus.PENDING,
          updatedAt: new Date(quoteUpdatedAt),
        },

        data: {
          status,
          respondedAt: new Date(),
          respondedById: null,
          respondedByClient: true,
        },
      });

      const updatedOrder = await tx.repairOrder.updateMany({
        where: {
          id: order.id,
          status: RepairStatus.WAITING_APPROVAL,
        },

        data: {
          status: nextStatus,
        },
      });

      if (quote.count === 0 || updatedOrder.count === 0) {
        throw new ConflictException(
          'El presupuesto cambió o ya fue respondido. Revisá los datos actualizados.',
        );
      }

      await tx.repairStatusHistory.create({
        data: {
          repairOrderId: order.id,
          status: nextStatus,
          changedByClient: true,
        },
      });
    });

    return this.findByToken(trackingToken);
  }
}
