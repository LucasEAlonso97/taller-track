import { IsEmail, IsOptional, MaxLength } from 'class-validator';

import { OptionalText, RequiredText, Trim } from '../../common/text.decorators';

export class CreateClientDto {
  @RequiredText({ name: 'El nombre', min: 2, max: 80 })
  firstName!: string;

  @RequiredText({ name: 'El apellido', min: 2, max: 80 })
  lastName!: string;

  @RequiredText({ name: 'El teléfono', min: 6, max: 30 })
  phone!: string;

  @Trim()
  @IsOptional()
  @IsEmail({}, { message: 'El email no es válido.' })
  @MaxLength(150)
  email?: string | null;

  @OptionalText('Las notas', 500)
  notes?: string | null;
}
