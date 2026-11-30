import { createReadStream, existsSync, statSync } from 'node:fs';
import { Controller, Get, Header, NotFoundException, Param, Post, StreamableFile } from '@nestjs/common';
import type { Locale } from '@ubc/shared';
import { Lang } from '../common/i18n.js';
import { GamesService } from './games.service.js';

@Controller('games')
export class GamesController {
  constructor(private readonly games: GamesService) {}

  @Get()
  list(@Lang() locale: Locale) {
    return this.games.list(locale);
  }

  /** Relit le dossier games/ sans redémarrer l'API */
  @Post('reload')
  reload(@Lang() locale: Locale) {
    this.games.reload();
    return this.games.list(locale);
  }

  @Get(':slug')
  detail(@Param('slug') slug: string, @Lang() locale: Locale) {
    return this.games.detail(slug, locale);
  }

  @Get(':slug/theme.css')
  @Header('Content-Type', 'text/css; charset=utf-8')
  theme(@Param('slug') slug: string) {
    const css = this.games.get(slug).themeCss;
    if (css === undefined) throw new NotFoundException();
    return css;
  }

  /** Streams the game's cover image; only the file detected at load time can ever be served. */
  @Get(':slug/cover')
  @Header('Cache-Control', 'public, max-age=86400')
  cover(@Param('slug') slug: string) {
    const cover = this.games.get(slug).cover;
    // The file may have been removed since the last reload
    if (!cover || !existsSync(cover.path)) throw new NotFoundException();
    return new StreamableFile(createReadStream(cover.path), { type: cover.mime, length: statSync(cover.path).size });
  }
}
