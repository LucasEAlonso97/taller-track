import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { RequiredText } from '../../common/text.decorators';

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
}
