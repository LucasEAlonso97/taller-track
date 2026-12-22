import { IsEmail, IsOptional, MaxLength, ValidateIf } from 'class-validator';

import { isPresent } from '../../common/is-present';
import { OptionalText, RequiredText, Trim } from '../../common/text.decorators';

export class UpdateClientDto {
  @ValidateIf(isPresent)
  @RequiredText({ name: 'El nombre', min: 2, max: 80 })
  firstName?: string;

  @ValidateIf(isPresent)
  @RequiredText({ name: 'El apellido', min: 2, max: 80 })
  lastName?: string;

  @ValidateIf(isPresent)
  @RequiredText({ name: 'El teléfono', min: 6, max: 30 })
  phone?: string;

  @Trim()
  @IsOptional()
  @IsEmail({}, { message: 'El email no es válido.' })
  @MaxLength(150)
  email?: string | null;

  @OptionalText('Las notas', 500)
  notes?: string | null;
}
