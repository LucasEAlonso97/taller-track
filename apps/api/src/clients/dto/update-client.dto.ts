import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

// A diferencia de IsOptional, rechaza null: se pueden omitir,
// pero no borrar.
const isPresent = (
  _dto: unknown,
  value: unknown,
): boolean => value !== undefined;

export class UpdateClientDto {
  @ValidateIf(isPresent)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @IsNotEmpty({
    message: 'El nombre es obligatorio.',
  })
  firstName?: string;

  @ValidateIf(isPresent)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @IsNotEmpty({
    message: 'El apellido es obligatorio.',
  })
  lastName?: string;

  @ValidateIf(isPresent)
  @IsString()
  @MinLength(6)
  @MaxLength(30)
  @IsNotEmpty({
    message: 'El teléfono es obligatorio.',
  })
  phone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}