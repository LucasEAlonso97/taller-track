import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

import { isPresent } from '../../common/is-present';

export class UpdateDeviceDto {
  @ValidateIf(isPresent)
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  @IsNotEmpty({
    message: 'El tipo es obligatorio.',
  })
  type?: string;

  @ValidateIf(isPresent)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  @IsNotEmpty({
    message: 'La marca es obligatoria.',
  })
  brand?: string;

  @ValidateIf(isPresent)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @IsNotEmpty({
    message: 'El modelo es obligatorio.',
  })
  model?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  serialNumber?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  accessories?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  initialCondition?: string | null;
}
