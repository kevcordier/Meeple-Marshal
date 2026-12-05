import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import type { Locale } from '@meeple-marshal/shared';
import { z } from 'zod';
import { AppException, Lang } from '../common/i18n.js';
import { randomSeed } from '../common/random.js';
import { csv, ZodPipe } from '../common/zod.pipe.js';
import { GamesService } from '../games/games.service.js';
import { assertExpansions, LibraryService } from '../library/library.service.js';
import { dealAutoma } from './automa-deck.js';

/** "a:x,b:y" → { a: x, b: y }; absent → undefined (an empty value gives {}) */
const pairs = <T extends z.ZodType>(value: T) =>
  z
    .string()
    .optional()
    .transform((s) =>
      s === undefined
        ? undefined
        : Object.fromEntries(
            s
              .split(',')
              .map((x) => x.trim().split(':'))
              .filter((p) => p.length === 2 && p[0] && p[1]),
          ),
    )
    .pipe(z.record(z.string(), value).optional());

const deckQuery = z.object({
  expansions: csv,
  seed: z.coerce.number().int().nonnegative().optional(),
  /** Module (scenario) whose automa to use instead of the game's own (`modules/<id>/automa.yml`) */
  module: z.string().min(1).optional(),
  /** "card:variant,…": cards dealt in a harder variant, as returned by a previous deal (keeps them on a reshuffle) */
  variants: pairs(z.string()),
  /** "variant:count,…": how many random cards to deal in each harder variant (ignored with `variants`) */
  counts: pairs(z.coerce.number().int().nonnegative()),
  /** Player count the cards' `when` is checked against; absent = 1 (solo context, see `DeckOptions.players`) */
  players: z.coerce.number().int().positive().optional(),
});

@Controller('games/:slug/automa')
export class AutomaController {
  constructor(
    private readonly games: GamesService,
    private readonly library: LibraryService,
  ) {}

  /**
   * Shuffled automa deck, shown card by card by the web; for a flip-deck automa, its definition (`flipDeck`, the
   * deck is simulated by the web with the shared helpers). With `module`, the automa that module brings.
   */
  @Get('deck')
  async deck(
    @Param('slug') slug: string,
    @Query(new ZodPipe(deckQuery)) q: z.infer<typeof deckQuery>,
    @Lang() locale: Locale,
  ) {
    // Name and expansions from the database (game.yml data), the automa from the game folder
    const summary = await this.library.catalogGame(slug, locale);
    const game = this.games.get(slug, locale);
    const automa = q.module ? game.moduleAutomas[q.module] : game.automa;
    if (!automa) throw new AppException(HttpStatus.BAD_REQUEST, 'noAutoma', { game: summary.name });
    assertExpansions(summary, q.expansions);
    return dealAutoma(automa, { seed: q.seed ?? randomSeed(), expansions: q.expansions, variants: q.variants, counts: q.counts, players: q.players });
  }
}
