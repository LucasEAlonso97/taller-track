import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Max,
  Min,
} from 'class-validator';

// Máximo que admite la columna INTEGER de Postgres.
const MAX_QUOTE_AMOUNT = 2_147_483_647;

export class UpdateRepairQuoteDto {
  @IsInt()
  @Min(1)
  @Max(MAX_QUOTE_AMOUNT, {
    message:
      'El presupuesto no puede superar los $2.147.483.647.',
  })
  amount!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null;
}