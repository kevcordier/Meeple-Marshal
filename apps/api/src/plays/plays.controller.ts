import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import type { Locale } from '@meeple-marshal/shared';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service.js';
import { SessionToken } from '../auth/session.js';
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
        bot: z.boolean().optional(),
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

/** `:username` is a BGG username (anonymous history) or `@me` (the signed-in account) */
@Controller('plays/:username')
export class PlaysController {
  constructor(
    private readonly plays: PlaysService,
    private readonly auth: AuthService,
  ) {}

  private async owner(username: string, token?: string) {
    return (await this.auth.resolveOwner(username, token)).key;
  }

  @Get()
  async list(
    @Param('username') username: string,
    @Query(new ZodPipe(listQuery)) query: z.infer<typeof listQuery>,
    @SessionToken() token: string | undefined,
    @Lang() locale: Locale,
  ) {
    return this.plays.list(await this.owner(username, token), query.game, locale, query.limit);
  }

  @Get('stats')
  async stats(
    @Param('username') username: string,
    @Query('game') game: string | undefined,
    @SessionToken() token: string | undefined,
    @Lang() locale: Locale,
  ) {
    return this.plays.stats(await this.owner(username, token), game || undefined, locale);
  }

  /** Human player names of the owner's plays, to pick them again on the Play page */
  @Get('players')
  async players(@Param('username') username: string, @SessionToken() token: string | undefined) {
    return this.plays.playerNames(await this.owner(username, token));
  }

  @Post()
  async add(
    @Param('username') username: string,
    @Body(new ZodPipe(playRequest)) body: z.infer<typeof playRequest>,
    @SessionToken() token: string | undefined,
    @Lang() locale: Locale,
  ) {
    return this.plays.add(await this.owner(username, token), body, locale);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param('username') username: string,
    @Param('id', new ZodPipe(z.uuid())) id: string,
    @SessionToken() token: string | undefined,
  ) {
    return this.plays.delete(await this.owner(username, token), id);
  }
}
