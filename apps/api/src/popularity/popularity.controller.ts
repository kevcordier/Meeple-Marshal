import { Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { POPULARITY_PERIODS } from '@meeple-marshal/shared';
import { z } from 'zod';
import { ZodPipe } from '../common/zod.pipe.js';
import { PopularityService } from './popularity.service.js';

const scoresQuery = z.object({ period: z.enum(POPULARITY_PERIODS).default('all') });

/** A game id by its format; unknown ids are harmless (the web only lists the games it knows) */
const gameId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,199}$/);

@Controller('popularity')
export class PopularityController {
  constructor(private readonly popularity: PopularityService) {}

  @Get()
  scores(@Query(new ZodPipe(scoresQuery)) query: z.infer<typeof scoresQuery>) {
    return this.popularity.scores(query.period);
  }

  /** A game page was opened (the "searched" signal) */
  @Post(':id/view')
  @HttpCode(204)
  async view(@Param('id', new ZodPipe(gameId)) id: string): Promise<void> {
    await this.popularity.record('view', [id]);
  }
}
