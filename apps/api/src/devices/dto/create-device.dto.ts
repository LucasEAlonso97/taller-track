import { IsUUID } from 'class-validator';

import { OptionalText, RequiredText } from '../../common/text.decorators';

export class CreateDeviceDto {
  @RequiredText({ name: 'El tipo', min: 2, max: 50 })
  type!: string;

  @RequiredText({ name: 'La marca', feminine: true, min: 2, max: 80 })
  brand!: string;

  @RequiredText({ name: 'El modelo', max: 100 })
  model!: string;

  @OptionalText('El número de serie', 100)
  serialNumber?: string | null;

  @OptionalText('El texto de accesorios', 300)
  accessories?: string | null;

  @OptionalText('El estado inicial', 500)
  initialCondition?: string | null;

  @IsUUID()
  clientId!: string;
}
