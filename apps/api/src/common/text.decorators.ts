import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

interface RequiredTextOptions {
  /** Con artículo, por ejemplo "La marca". */
  name: string;
  feminine?: boolean;
  min?: number;
  max: number;
}

/** Quita los espacios de los extremos antes de validar. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

export function RequiredText({
  name,
  feminine = false,
  min = 1,
  max,
}: RequiredTextOptions) {
  const required = `${name} es ${feminine ? 'obligatoria' : 'obligatorio'}.`;

  return applyDecorators(
    Trim(),
    IsString({ message: required }),
    MinLength(min, {
      message: ({ value }) =>
        value ? `${name} debe tener al menos ${min} caracteres.` : required,
    }),
    MaxLength(max, {
      message: `${name} no puede superar los ${max} caracteres.`,
    }),
  );
}

/** Un texto vacío o con solo espacios se guarda como null. */
export function OptionalText(name: string, max: number) {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim() || null : value,
    ),
    IsOptional(),
    IsString({ message: `${name} no es un texto válido.` }),
    MaxLength(max, {
      message: `${name} no puede superar los ${max} caracteres.`,
    }),
  );
}
