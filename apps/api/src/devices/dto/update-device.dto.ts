import { ValidateIf } from 'class-validator';

import { isPresent } from '../../common/is-present';
import { OptionalText, RequiredText } from '../../common/text.decorators';

export class UpdateDeviceDto {
  @ValidateIf(isPresent)
  @RequiredText({ name: 'El tipo', min: 2, max: 50 })
  type?: string;

  @ValidateIf(isPresent)
  @RequiredText({ name: 'La marca', feminine: true, min: 2, max: 80 })
  brand?: string;

  @ValidateIf(isPresent)
  @RequiredText({ name: 'El modelo', max: 100 })
  model?: string;

  @OptionalText('El número de serie', 100)
  serialNumber?: string | null;

  @OptionalText('El texto de accesorios', 300)
  accessories?: string | null;

  @OptionalText('El estado inicial', 500)
  initialCondition?: string | null;
}
