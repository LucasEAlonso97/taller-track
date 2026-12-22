import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { RepairStatus } from '../../generated/prisma/enums';

export const REPAIR_FILTERS = [
  ...Object.values(RepairStatus),
  'OVERDUE',
  'STALE',
  'CLIENT_RESPONSE',
] as const;

export type RepairFilter = (typeof REPAIR_FILTERS)[number];

export class FindRepairOrdersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100_000)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;

  @IsOptional()
  @IsIn(REPAIR_FILTERS)
  filter?: RepairFilter;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
