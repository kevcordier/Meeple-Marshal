import { Controller, Get, Param, Query } from '@nestjs/common';
import { z } from 'zod';
import type { Locale } from '@meeple-marshal/shared';
import { Lang } from '../common/i18n.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { GamesService } from '../games/games.service.js';
import { RulesService } from './rules.service.js';

/** `?modules=a,b`: rules of the game + those of these modules only (`?modules=` = no module) */
const modulesParam = z
  .string()
  .optional()
  .transform((m) => (m === undefined ? undefined : m.split(',').filter(Boolean)));

const searchQuery = z.object({
  q: z.string().default(''),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  modules: modulesParam,
});

const listQuery = z.object({ modules: modulesParam });

@Controller('games/:slug/rules')
export class RulesController {
  constructor(
    private readonly games: GamesService,
    private readonly rules: RulesService,
  ) {}

  @Get()
  list(
    @Param('slug') slug: string,
    @Query(new ZodPipe(listQuery)) query: z.infer<typeof listQuery>,
    @Lang() locale: Locale,
  ) {
    const { rules } = this.games.get(slug, locale);
    const { modules } = query;
    return modules ? rules.filter((r) => !r.module || modules.includes(r.module)) : rules;
  }

  @Get('search')
  search(
    @Param('slug') slug: string,
    @Query(new ZodPipe(searchQuery)) query: z.infer<typeof searchQuery>,
    @Lang() locale: Locale,
  ) {
    this.games.get(slug); // 404 for an unknown game
    return this.rules.search(slug, query.q, query.limit, locale, query.modules);
  }
}
