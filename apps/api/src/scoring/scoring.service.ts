import { HttpStatus, Injectable } from '@nestjs/common';
import type { Locale, PlayerScore, ScoreCategory, ScoreDef, ScoreRequest, ScoreResult } from '@ubc/shared';
import { AppException } from '../common/i18n.js';
import { GamesService } from '../games/games.service.js';
import { assertExpansions, LibraryService } from '../library/library.service.js';

/** Points d'une catégorie : barème (palier atteint le plus haut) ou valeur × multiplicateur. */
export function categoryPoints(cat: ScoreCategory, value: number): number {
  if (cat.table) {
    const steps = Object.entries(cat.table)
      .map(([k, v]) => [Number(k), v] as const)
      .sort((a, b) => a[0] - b[0]);
    let points = 0;
    for (const [threshold, v] of steps) if (value >= threshold) points = v;
    return points;
  }
  return value * (cat.multiplier ?? 1);
}

export function computeScores(def: ScoreDef, req: ScoreRequest): ScoreResult {
  const expansions = req.expansions ?? [];
  const cats = def.categories.filter((c) => !c.expansion || expansions.includes(c.expansion));
  const dir = def.lowestWins ? 1 : -1;

  const players = req.players.map((p) => {
    const breakdown: Record<string, number> = {};
    for (const c of cats) breakdown[c.id] = categoryPoints(c, p.values[c.id] ?? 0);
    const total = Object.values(breakdown).reduce((a, b) => a + b, 0);
    return { name: p.name, breakdown, total, raw: p.values };
  });

  // Ordre : total, puis départages (valeur saisie, la plus haute gagne)
  const keys = (p: (typeof players)[number]) => [
    dir * p.total,
    ...(def.tiebreakers ?? []).map((t) => -(p.raw[t] ?? 0)),
  ];
  const cmp = (a: (typeof players)[number], b: (typeof players)[number]) => {
    const ka = keys(a);
    const kb = keys(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  };
  const sorted = [...players].sort(cmp);
  const ranked: PlayerScore[] = sorted.map((p) => ({
    name: p.name,
    breakdown: p.breakdown,
    total: p.total,
    rank: 0,
  }));
  // Classement « 1, 1, 3 » en cas d'égalité parfaite
  for (let i = 0; i < sorted.length; i++) {
    ranked[i].rank = i > 0 && cmp(sorted[i - 1], sorted[i]) === 0 ? ranked[i - 1].rank : i + 1;
  }
  return { players: ranked };
}

@Injectable()
export class ScoringService {
  constructor(
    private readonly games: GamesService,
    private readonly library: LibraryService,
  ) {}

  /** Name and expansions come from the database (game.yml data), the score sheet from the game folder */
  async compute(slug: string, req: ScoreRequest, locale?: Locale): Promise<ScoreResult> {
    const summary = await this.library.catalogGame(slug, locale);
    const game = this.games.get(slug, locale);
    if (!game.score) throw new AppException(HttpStatus.BAD_REQUEST, 'noScore', { game: summary.name });
    assertExpansions(summary, req.expansions ?? []);
    return computeScores(game.score, req);
  }
}
