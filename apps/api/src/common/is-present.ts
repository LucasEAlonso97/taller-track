/**
 * Para usar con ValidateIf en datos obligatorios de un PATCH.
 * A diferencia de IsOptional, rechaza null: se pueden omitir,
 * pero no borrar.
 */
export const isPresent = (_dto: unknown, value: unknown): boolean =>
  value !== undefined;
