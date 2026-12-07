import { Body, Controller, Param, Post } from '@nestjs/common';
import type { Locale, SetupRequest } from '@meeple-marshal/shared';
import { Lang } from '../common/i18n.js';
import { z } from 'zod';
import { ZodPipe } from '../common/zod.pipe.js';
import { SetupService } from './setup.service.js';

const setupRequest = z.object({
  players: z.number().int().min(1),
  expansions: z.array(z.string()).default([]),
  seed: z.number().int().nonnegative().optional(),
  choices: z.record(z.string(), z.array(z.string().nullable())).optional(),
  counts: z.record(z.string(), z.array(z.number().int().nonnegative())).optional(),
  filters: z.record(z.string(), z.array(z.string())).optional(),
  difficulty: z
    .object({ min: z.number().optional(), max: z.number().optional() })
    .refine((d) => d.min === undefined || d.max === undefined || d.min <= d.max, 'min must not exceed max')
    .optional(),
});

@Controller('games/:slug/setup')
export class SetupController {
  constructor(private readonly setup: SetupService) {}

  /** Step-by-step setup; sending the same seed back gives the same draw. */
  @Post()
  resolve(@Param('slug') slug: string, @Body(new ZodPipe(setupRequest)) body: SetupRequest, @Lang() locale: Locale) {
    return this.setup.resolve(slug, body, locale);
  }
}
