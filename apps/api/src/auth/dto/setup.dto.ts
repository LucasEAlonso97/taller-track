import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { RequiredText } from '../../common/text.decorators';

export class SetupDto {
  @RequiredText({ name: 'El nombre', min: 2, max: 100 })
  name!: string;

  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  setupKey!: string;
}
