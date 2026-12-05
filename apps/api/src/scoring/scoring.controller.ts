import { Body, Controller, Param, Post } from '@nestjs/common';
import type { Locale, ScoreRequest } from '@meeple-marshal/shared';
import { Lang } from '../common/i18n.js';
import { z } from 'zod';
import { ZodPipe } from '../common/zod.pipe.js';
import { ScoringService } from './scoring.service.js';

const scoreRequest = z.object({
  players: z
    .array(z.object({ name: z.string().min(1), values: z.record(z.string(), z.number()) }))
    .min(1),
  expansions: z.array(z.string()).default([]),
});

@Controller('games/:slug/score')
export class ScoringController {
  constructor(private readonly scoring: ScoringService) {}

  @Post()
  compute(@Param('slug') slug: string, @Body(new ZodPipe(scoreRequest)) body: ScoreRequest, @Lang() locale: Locale) {
    return this.scoring.compute(slug, body, locale);
  }
}
