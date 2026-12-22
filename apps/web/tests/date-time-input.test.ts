import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toDateTimeInputValue } from '../src/utils/date-time-input.ts';

test('sin fecha deja el campo vacío', () => {
  assert.equal(toDateTimeInputValue(null), '');
});

test('conserva el mismo momento al ir y volver', () => {
  const iso = new Date(2026, 0, 5, 9, 7).toISOString();
  const value = toDateTimeInputValue(iso);

  assert.equal(value, '2026-01-05T09:07');
  assert.equal(new Date(value).toISOString(), iso);
});
