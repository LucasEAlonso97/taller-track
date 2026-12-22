import { IsDateString, IsOptional } from 'class-validator';

import { RequiredText } from '../../common/text.decorators';

export class UpdateRepairDiagnosisDto {
  @RequiredText({ name: 'El diagnóstico', min: 3, max: 2000 })
  diagnosis!: string;

  @IsOptional()
  @IsDateString()
  estimatedCompletionDate?: string;
}
