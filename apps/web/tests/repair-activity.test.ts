import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isStale } from '../src/utils/repair-activity.ts';

const now = Date.parse('2026-12-22T12:00:00Z');
const old = '2026-12-10T12:00:00Z';
const recent = '2026-12-21T12:00:00Z';

const oldOrder = {
  updatedAt: old,
  quote: { updatedAt: old },
  internalNotes: [{ createdAt: old }],
  photos: [{ createdAt: old }],
};

test('una orden sin actividad reciente está sin actualizar', () => {
  assert.equal(isStale(oldOrder, now), true);
  assert.equal(
    isStale(
      { updatedAt: old, quote: null, internalNotes: [], photos: [] },
      now,
    ),
    true,
  );
});

test('cuenta desde los 3 días exactos', () => {
  const order = {
    ...oldOrder,
    updatedAt: '2026-12-19T12:00:00Z',
  };

  assert.equal(isStale(order, now), true);
  assert.equal(isStale(order, now - 1), false);
});

const recentActivity = {
  'un cambio en la orden': { updatedAt: recent },
  'un cambio de presupuesto': { quote: { updatedAt: recent } },
  'una nota': {
    internalNotes: [{ createdAt: recent }, { createdAt: old }],
  },
  'una foto': { photos: [{ createdAt: recent }] },
};

for (const [name, change] of Object.entries(recentActivity)) {
  test(`${name} cuenta como actividad`, () => {
    assert.equal(isStale({ ...oldOrder, ...change }, now), false);
  });
}
