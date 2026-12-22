import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fitWithin } from '../src/utils/prepare-photo.ts';

test('achica manteniendo la proporción', () => {
  assert.deepEqual(fitWithin(4000, 3000), { width: 2000, height: 1500 });
  assert.deepEqual(fitWithin(3000, 4000), { width: 1500, height: 2000 });
});

test('no agranda las fotos chicas', () => {
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
});

test('nunca deja un lado en cero', () => {
  assert.deepEqual(fitWithin(10000, 1), { width: 2000, height: 1 });
});
