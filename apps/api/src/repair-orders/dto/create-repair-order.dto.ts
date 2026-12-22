import { IsDateString, IsOptional, IsUUID } from 'class-validator';

import { RequiredText } from '../../common/text.decorators';

export class CreateRepairOrderDto {
  @IsUUID()
  deviceId!: string;

  @RequiredText({ name: 'El problema informado', min: 5, max: 1000 })
  reportedIssue!: string;

  @IsOptional()
  @IsDateString()
  estimatedCompletionDate?: string;
}
