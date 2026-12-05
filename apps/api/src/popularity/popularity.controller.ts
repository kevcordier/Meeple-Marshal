import { Controller, Get, Query } from '@nestjs/common';
import { POPULARITY_PERIODS } from '@meeple-marshal/shared';
import { z } from 'zod';
import { ZodPipe } from '../common/zod.pipe.js';
import { PopularityService } from './popularity.service.js';

const scoresQuery = z.object({ period: z.enum(POPULARITY_PERIODS).default('all') });

@Controller('popularity')
export class PopularityController {
  constructor(private readonly popularity: PopularityService) {}

  @Get()
  scores(@Query(new ZodPipe(scoresQuery)) query: z.infer<typeof scoresQuery>) {
    return this.popularity.scores(query.period);
  }
}
