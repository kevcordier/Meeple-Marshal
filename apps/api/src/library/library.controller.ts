import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Put } from '@nestjs/common';
import { GamesService } from '../games/games.service.js';
import { z } from 'zod';
import { type FavoriteRequest, GAME_RELATION_TYPES, type Locale, type OwnedRequest } from '@meeple-marshal/shared';
import { AuthService } from '../auth/auth.service.js';
import { SessionToken } from '../auth/session.js';
import { AppException, Lang } from '../common/i18n.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { BggImportService } from './bgg-import.service.js';
import { LibraryService } from './library.service.js';

const importBody = z.object({ bggId: z.number().int().positive().max(Number.MAX_SAFE_INTEGER) });

const relationBody = z
  .object({
    relatedId: z.string().trim().min(1).max(200),
    type: z.enum(GAME_RELATION_TYPES),
    reverse: z.boolean(),
  })
  .strict();

const manualBody = z.object({
  owned: z.boolean(),
  expansions: z.array(z.string()).optional(),
}) satisfies z.ZodType<OwnedRequest>;

const favoriteBody = z.object({ favorite: z.boolean() }).strict() satisfies z.ZodType<FavoriteRequest>;

/** `:username` is a BGG username (anonymous library) or `@me` (the signed-in account) */
@Controller('library/:username')
export class LibraryController {
  constructor(
    private readonly library: LibraryService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  async get(@Param('username') username: string, @SessionToken() token: string | undefined, @Lang() locale: Locale) {
    const owner = await this.auth.resolveOwner(username, token);
    return this.library.get(owner.key, locale);
  }

  @Post('sync')
  async sync(@Param('username') username: string, @SessionToken() token: string | undefined, @Lang() locale: Locale) {
    const owner = await this.auth.resolveOwner(username, token);
    if (!owner.bggUsername) throw new AppException(HttpStatus.BAD_REQUEST, 'noBggUsername');
    return this.library.syncBgg(owner.key, locale, owner.bggUsername);
  }

  @Put('games/:slug')
  async setManual(
    @Param('username') username: string,
    @Param('slug') slug: string,
    @Body(new ZodPipe(manualBody)) body: z.infer<typeof manualBody>,
    @SessionToken() token: string | undefined,
    @Lang() locale: Locale,
  ) {
    const owner = await this.auth.resolveOwner(username, token);
    return this.library.setManual(owner.key, slug, body.owned, body.expansions, locale);
  }

  /** `:id` is a game id (`LibraryItem.id`): a supported game or one only known from BGG */
  @Put('favorites/:id')
  async setFavorite(
    @Param('username') username: string,
    @Param('id') id: string,
    @Body(new ZodPipe(favoriteBody)) body: z.infer<typeof favoriteBody>,
    @SessionToken() token: string | undefined,
    @Lang() locale: Locale,
  ) {
    const owner = await this.auth.resolveOwner(username, token);
    return this.library.setFavorite(owner.key, id, body.favorite, locale);
  }
}

/**
 * The games the app supports, read from the shared `games` table (the `games/` files only add their companion content:
 * setup, score, aids, rules, automas)
 */
@Controller('games')
export class CatalogController {
  constructor(
    private readonly library: LibraryService,
    private readonly games: GamesService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  list(@Lang() locale: Locale) {
    return this.library.catalogGames(locale);
  }

  /**
   * Reloads the games/ folder without restarting the API and returns the supported games. With a database, the
   * game.yml data changes only after `pnpm db:seed`; the in-memory storage is filled again at once. Admins only: the
   * reload reads every game file synchronously.
   */
  @Post('reload')
  async reload(@SessionToken() token: string | undefined, @Lang() locale: Locale) {
    await this.auth.requireAdmin(token);
    this.games.reload();
    return this.library.catalogGames(locale);
  }

  /**
   * Relates a game (`:id`: game id of any `games` row, supported or not) to another one; admins only. Returns the
   * game's relations.
   */
  @Post(':id/relations')
  async addRelation(
    @Param('id') id: string,
    @Body(new ZodPipe(relationBody)) body: z.infer<typeof relationBody>,
    @SessionToken() token: string | undefined,
    @Lang() locale: Locale,
  ) {
    await this.auth.requireAdmin(token);
    return this.library.addRelation(id, body, locale);
  }

  /** A game page was opened (the "searched" popularity signal); 404 for an id that is not a game */
  @Post(':id/view')
  @HttpCode(HttpStatus.NO_CONTENT)
  async view(@Param('id') id: string): Promise<void> {
    await this.library.recordView(id);
  }

  @Get(':slug')
  detail(@Param('slug') slug: string, @Lang() locale: Locale) {
    return this.library.catalogDetail(slug, locale);
  }
}

/** Games and expansions known from BGG, shared by every library (a page per game, supported by the app or not) */
@Controller('bgg/items')
export class BggItemController {
  constructor(private readonly library: LibraryService) {}

  /** The BGG games the app does not support (supported games are listed by `GET /api/games`) */
  @Get()
  list(@Lang() locale: Locale) {
    return this.library.bggGames(locale);
  }

  /** By game id (`LibraryItem.id`, e.g. `brass-birmingham-2018`) or by BGG id */
  @Get(':id')
  get(@Param('id') id: string, @Lang() locale: Locale) {
    return this.library.item(/^[1-9]\d*$/.test(id) ? Number(id) : id, locale);
  }
}

/**
 * Imports of a BGG game into the shared `games` table: started here, followed step by step by polling.
 * Admins only (401 signed out, 403 `adminOnly` for the other accounts).
 */
@Controller('bgg/imports')
export class BggImportController {
  constructor(
    private readonly imports: BggImportService,
    private readonly auth: AuthService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  async start(
    @Body(new ZodPipe(importBody)) body: z.infer<typeof importBody>,
    @SessionToken() token: string | undefined,
    @Lang() locale: Locale,
  ) {
    await this.auth.requireAdmin(token);
    return this.imports.start(body.bggId, locale);
  }

  @Get(':id')
  async get(@Param('id') id: string, @SessionToken() token: string | undefined, @Lang() locale: Locale) {
    await this.auth.requireAdmin(token);
    return this.imports.get(id, locale);
  }
}
