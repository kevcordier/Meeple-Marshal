import { BadRequestException, PipeTransform } from '@nestjs/common';
import { z } from 'zod';

/** Valide et type un body/query avec un schéma zod. */
export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: z.ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) throw new BadRequestException(z.prettifyError(result.error));
    return result.data;
  }
}

/** "a,b,c" → ['a','b','c'] pour les paramètres de query */
export const csv = z
  .string()
  .optional()
  .transform((s) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : []));
