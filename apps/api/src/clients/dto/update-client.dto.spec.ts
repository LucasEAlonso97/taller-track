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

describe('invalid values', () => {
  const messagesFor = async (dto: object) =>
    (await validate(dto)).flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

  it.each([
    ['firstName', 'El nombre es obligatorio.'],
    ['lastName', 'El apellido es obligatorio.'],
    ['phone', 'El teléfono es obligatorio.'],
  ])('rejects null for %s', async (field, message) => {
    const dto = plainToInstance(UpdateClientDto, { [field]: null });

    expect(await messagesFor(dto)).toContain(message);
  });

  it('still allows omitting the required fields', async () => {
    expect(await messagesFor(plainToInstance(UpdateClientDto, {}))).toEqual([]);
  });

  it('limits the quote amount to what the database can store', async () => {
    const quote = (amount: number) =>
      messagesFor(plainToInstance(UpdateRepairQuoteDto, { amount }));

    expect(await quote(2_147_483_647)).toEqual([]);
    expect(await quote(2_147_483_648)).toEqual([
      'El presupuesto no puede superar los $2.147.483.647.',
    ]);
  });
});
