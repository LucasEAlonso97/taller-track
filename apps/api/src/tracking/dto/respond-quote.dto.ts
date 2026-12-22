import { IsIn, IsISO8601 } from 'class-validator';

import { QuoteStatus } from '../../generated/prisma/enums';

export class RespondQuoteDto {
  @IsIn([QuoteStatus.APPROVED, QuoteStatus.REJECTED])
  status!: 'APPROVED' | 'REJECTED';

  /** El updatedAt del presupuesto que el cliente tiene en pantalla. */
  @IsISO8601({ strict: true })
  quoteUpdatedAt!: string;
}
