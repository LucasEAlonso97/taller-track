import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { RequiredText } from '../../common/text.decorators';

import { ASSIGNABLE_ROLES } from './update-user-role.dto';
import type { AssignableRole } from './update-user-role.dto';

export class CreateTechnicianDto {
  @RequiredText({ name: 'El nombre', min: 2, max: 100 })
  name!: string;

  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsIn(ASSIGNABLE_ROLES, { message: 'El rol no es válido.' })
  role?: AssignableRole;
}
