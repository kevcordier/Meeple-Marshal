import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import type { Locale } from '@ubc/shared';
import { z } from 'zod';
import { Lang } from '../common/i18n.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { PlaysService } from './plays.service.js';

const playRequest = z.object({
  slug: z.string().min(1),
  playedAt: z.iso.datetime({ offset: true }).optional(),
  durationMinutes: z.number().int().positive().max(24 * 60).optional(),
  expansions: z.array(z.string()).default([]),
  players: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        values: z.record(z.string(), z.number()).optional(),
        score: z.number().optional(),
        winner: z.boolean().optional(),
      }),
    )
    .min(1)
    .max(20),
  notes: z.string().max(2000).optional(),
});

const listQuery = z.object({
  game: z.string().optional(),
  limit: z.coerce.number().int().positive().max(500).optional(),
});

@Controller('plays/:username')
export class PlaysController {
  constructor(private readonly plays: PlaysService) {}

  @Get()
  list(
    @Param('username') username: string,
    @Query(new ZodPipe(listQuery)) query: z.infer<typeof listQuery>,
    @Lang() locale: Locale,
  ) {
    return this.plays.list(username, query.game, locale, query.limit);
  }

  @Get('stats')
  stats(@Param('username') username: string, @Query('game') game: string | undefined, @Lang() locale: Locale) {
    return this.plays.stats(username, game || undefined, locale);
  }

  @Post()
  add(
    @Param('username') username: string,
    @Body(new ZodPipe(playRequest)) body: z.infer<typeof playRequest>,
    @Lang() locale: Locale,
  ) {
    return this.plays.add(username, body, locale);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('username') username: string, @Param('id', new ZodPipe(z.uuid())) id: string) {
    return this.plays.delete(username, id);
  }
}
