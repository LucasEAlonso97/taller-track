import type { RepairOrder } from '../types/repair-order';

const STALE_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

type OrderActivity = Pick<RepairOrder, 'updatedAt'> & {
  quote: Pick<
    NonNullable<RepairOrder['quote']>,
    'updatedAt'
  > | null;
  internalNotes: Pick<
    RepairOrder['internalNotes'][number],
    'createdAt'
  >[];
  photos: Pick<
    RepairOrder['photos'][number],
    'createdAt'
  >[];
};

/**
 * Las notas, las fotos y los cambios de presupuesto no modifican
 * el updatedAt de la orden, así que se tienen en cuenta aparte.
 */
export function getLastActivityTime(
  order: OrderActivity,
): number {
  return Math.max(
    ...[
      order.updatedAt,
      order.quote?.updatedAt,
      ...order.internalNotes.map(
        (note) => note.createdAt,
      ),
      ...order.photos.map(
        (photo) => photo.createdAt,
      ),
    ]
      .filter((date) => date !== undefined)
      .map((date) => new Date(date).getTime()),
  );
}

export function isStale(
  order: OrderActivity,
  now: number,
): boolean {
  return (
    now - getLastActivityTime(order) >=
    STALE_AFTER_MS
  );
}
