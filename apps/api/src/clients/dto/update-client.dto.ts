import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

import { isPresent } from '../../common/is-present';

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
