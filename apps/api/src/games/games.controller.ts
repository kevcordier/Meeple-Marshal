import { Controller, Get, Header, NotFoundException, Param } from '@nestjs/common';
import { GamesService } from './games.service.js';

/**
 * Files of a game folder served as is. The game data itself (`GET /api/games`, `GET /api/games/:slug`) is read from
 * the database by the library domain (`CatalogController`).
 */
@Controller('games')
export class GamesController {
  constructor(private readonly games: GamesService) {}

  @Get(':slug/theme.css')
  @Header('Content-Type', 'text/css; charset=utf-8')
  theme(@Param('slug') slug: string) {
    const css = this.games.get(slug).themeCss;
    if (css === undefined) throw new NotFoundException();
    return css;
  }
}
