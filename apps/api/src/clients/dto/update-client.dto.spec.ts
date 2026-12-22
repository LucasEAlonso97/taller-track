import 'reflect-metadata';

import { describe, expect, it } from '@jest/globals';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UpdateRepairQuoteDto } from '../../repair-orders/dto/update-repair-quote.dto';

import { UpdateClientDto } from './update-client.dto';

describe('clearing optional fields with null', () => {
  it('accepts null for the client email and notes', async () => {
    const dto = plainToInstance(UpdateClientDto, {
      email: null,
      notes: null,
    });

    await expect(validate(dto)).resolves.toEqual([]);
    expect(dto).toEqual({ email: null, notes: null });
  });

  it('accepts null for the quote description', async () => {
    const dto = plainToInstance(UpdateRepairQuoteDto, {
      amount: 100,
      description: null,
    });

    await expect(validate(dto)).resolves.toEqual([]);
    expect(dto.description).toBeNull();
  });
});
