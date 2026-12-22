import { IsISO8601, ValidateIf } from 'class-validator';

export class UpdateEstimatedDateDto {
  /** null quita la fecha. */
  @ValidateIf((_dto: unknown, value: unknown) => value !== null)
  @IsISO8601({ strict: true }, { message: 'La fecha estimada no es válida.' })
  estimatedCompletionDate!: string | null;
}
