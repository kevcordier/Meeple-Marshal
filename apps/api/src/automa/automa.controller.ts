import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import type { Locale } from '@ubc/shared';
import { z } from 'zod';
import { AppException, Lang } from '../common/i18n.js';
import { createRng, randomSeed, shuffle } from '../common/random.js';
import { csv, ZodPipe } from '../common/zod.pipe.js';
import { GamesService } from '../games/games.service.js';
import { available } from '../setup/setup.service.js';

const deckQuery = z.object({
  expansions: csv,
  seed: z.coerce.number().int().nonnegative().optional(),
  /** Module (scenario) whose automa to use instead of the game's own (`modules/<id>/automa.yml`) */
  module: z.string().min(1).optional(),
});

@Controller('games/:slug/automa')
export class AutomaController {
  constructor(private readonly games: GamesService) {}

  /**
   * Shuffled automa deck, shown card by card by the web; for a flip-deck automa, its definition (`flipDeck`, the
   * deck is simulated by the web with the shared helpers). With `module`, the automa that module brings.
   */
  @Get('deck')
  deck(
    @Param('slug') slug: string,
    @Query(new ZodPipe(deckQuery)) q: z.infer<typeof deckQuery>,
    @Lang() locale: Locale,
  ) {
    const game = this.games.get(slug, locale);
    const automa = q.module ? game.moduleAutomas[q.module] : game.automa;
    if (!automa) throw new AppException(HttpStatus.BAD_REQUEST, 'noAutoma', { game: game.summary.name });
    this.games.assertExpansions(game, q.expansions);
    const seed = q.seed ?? randomSeed();
    const cards = automa.cards.filter((c) => available(c, q.expansions));
    return {
      name: automa.name,
      intro: automa.intro,
      reshuffle: automa.reshuffle ?? true,
      seed,
      cards: shuffle(cards, createRng(seed)),
      ...(automa.flipDeck && { flipDeck: automa.flipDeck }),
    };
  }
}
