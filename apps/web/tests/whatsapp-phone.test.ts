import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toWhatsAppPhone } from '../src/utils/whatsapp-phone.ts';

const cases: [string, string | null][] = [
  // Buenos Aires
  ['11 2345-6789', '5491123456789'],
  ['011 2345-6789', '5491123456789'],
  ['011 15 2345-6789', '5491123456789'],
  ['11 15 2345-6789', '5491123456789'],
  ['9 11 2345-6789', '5491123456789'],
  ['+54 9 11 2345-6789', '5491123456789'],
  ['+54 11 2345-6789', '5491123456789'],
  ['54 11 15 2345-6789', '5491123456789'],
  ['0054 9 11 2345-6789', '5491123456789'],
  // Interior, con código de área de 3 y 4 dígitos
  ['(0351) 15 234-5678', '5493512345678'],
  ['351 234-5678', '5493512345678'],
  ['02954 15 23-4567', '5492954234567'],
  ['2954 234567', '5492954234567'],
  // El 15 puede ser parte del número
  ['11 1523-4567', '5491115234567'],
  // Otros países
  ['+598 99 123 456', '59899123456'],
  ['598 99 123 456', '59899123456'],
  ['+1 305 555 1234', '13055551234'],
  // Sin código de área no se puede saber
  ['2345-6789', null],
  ['15 2345-6789', null],
  ['+54 2345', null],
  ['sin teléfono', null],
];

for (const [input, expected] of cases) {
  test(`${input} -> ${expected}`, () => {
    assert.equal(toWhatsAppPhone(input), expected);
  });
}
