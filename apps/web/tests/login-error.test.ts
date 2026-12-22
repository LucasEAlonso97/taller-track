import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getLoginErrorMessage } from '../src/utils/login-error.ts';

test('distingue el bloqueo por intentos de una contraseña incorrecta', () => {
  assert.match(getLoginErrorMessage(429), /Demasiados intentos/);
  assert.match(getLoginErrorMessage(401), /contraseña incorrectos/);
});

test('un error del servidor no culpa a la contraseña', () => {
  assert.doesNotMatch(getLoginErrorMessage(500), /contraseña/);
});
