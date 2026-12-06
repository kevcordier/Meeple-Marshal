import { HttpStatus, Injectable } from '@nestjs/common';
import {
  DEFAULT_LOCALE,
  type GameStats,
  type GameSummary,
  type Locale,
  type Play,
  type PlayerStats,
  type PlayPlayer,
  type PlayRequest,
} from '@meeple-marshal/shared';
import { randomUUID } from 'node:crypto';
import { AppException } from '../common/i18n.js';
import { GamesService } from '../games/games.service.js';
import { assertExpansions, LibraryService, normalizeUsername } from '../library/library.service.js';
import { PopularityService } from '../popularity/popularity.service.js';
import { computeScores } from '../scoring/scoring.service.js';
import { PlaysStore, StoredPlay } from './plays.store.js';

/** What a play needs to know of its game: its name and expansions */
type GameNames = Pick<GameSummary, 'slug' | 'name' | 'expansions'>;
type ScoreDef = Parameters<typeof computeScores>[0];

/** "1, 1, 3" ranking from free scores. */
function rankByScore(scores: number[], lowestWins = false): number[] {
  const sorted = [...scores].sort((a, b) => (lowestWins ? a - b : b - a));
  return scores.map((s) => sorted.indexOf(s) + 1);
}

/**
 * Totals, ranking and winners of a play:
 * - score sheet (`values`) → score.yml computation, tiebreaks included;
 * - else free scores → ranking by score;
 * - `winner` ticked by hand always wins (e.g. Arnak: first at the Temple). Solo, there is a
 *   win only when ticked (against the automa or the game's goal).
 * - A winner picked among tied players (tiebreak rule applied by hand) keeps the shared rank; the other
 *   players of that tie move down by the number of winners picked in it (tie 1, 1 → winner 1, other 2).
 */
export function resolvePlayers(
  req: Pick<PlayRequest, 'players' | 'expansions'>,
  score?: Parameters<typeof computeScores>[0],
): PlayPlayer[] {
  const input = req.players.map((p) => ({ ...p, name: p.name.trim() }));
  let players: PlayPlayer[];

  if (score && input.some((p) => p.values)) {
    const result = computeScores(score, {
      players: input.map((p) => ({ name: p.name, values: p.values ?? {} })),
      expansions: req.expansions,
    });
    const byName = new Map(result.players.map((p) => [p.name, p]));
    players = input.map((p) => {
      const r = byName.get(p.name)!;
      return { name: p.name, score: r.total, rank: r.rank, breakdown: r.breakdown, values: p.values ?? {}, winner: false };
    });
  } else if (input.every((p) => typeof p.score === 'number')) {
    const ranks = rankByScore(input.map((p) => p.score!), score?.lowestWins);
    players = input.map((p, i) => ({ name: p.name, score: p.score, rank: ranks[i], winner: false }));
  } else {
    players = input.map((p) => ({ name: p.name, score: p.score, winner: false }));
  }

  const chosen = input.some((p) => p.winner);
  players.forEach((p, i) => {
    if (input[i].bot) p.bot = true;
    p.winner = chosen ? !!input[i].winner : players.length > 1 && p.rank === 1;
  });
  if (chosen && players.every((p) => p.rank === undefined)) {
    for (const p of players) if (p.winner) p.rank = 1;
  } else if (chosen) {
    const tied = players.map((p) => p.rank);
    const winnersAt = (rank: number) => players.filter((w, i) => w.winner && tied[i] === rank).length;
    players.forEach((p, i) => {
      const rank = tied[i];
      if (rank !== undefined && !p.winner) p.rank = rank + winnersAt(rank);
    });
  }
  return players;
}

@Injectable()
export class PlaysService {
  constructor(
    private readonly store: PlaysStore,
    private readonly games: GamesService,
    private readonly library: LibraryService,
    private readonly popularity: PopularityService,
  ) {}

  async list(username: string, slug?: string, locale: Locale = DEFAULT_LOCALE, limit?: number): Promise<Play[]> {
    const rows = (await this.store.list(normalizeUsername(username), slug)).slice(0, limit);
    const names = await this.names(locale, rows.map((p) => p.slug));
    return rows.map((p) => this.view(p, names));
  }

  async add(username: string, req: PlayRequest, locale: Locale = DEFAULT_LOCALE): Promise<Play> {
    const { game, score } = await this.playable(req.slug, locale);
    const expansions = req.expansions ?? [];
    assertExpansions(game, expansions);

    const seen = new Set<string>();
    for (const p of req.players) {
      const key = p.name.trim().toLocaleLowerCase();
      if (seen.has(key)) throw new AppException(HttpStatus.BAD_REQUEST, 'duplicatePlayers', { name: p.name.trim() });
      seen.add(key);
    }

    const play: StoredPlay = {
      id: randomUUID(),
      username: normalizeUsername(username),
      slug: req.slug,
      playedAt: req.playedAt ? new Date(req.playedAt) : new Date(),
      durationMinutes: req.durationMinutes,
      expansions,
      players: resolvePlayers({ players: req.players, expansions }, score),
      notes: req.notes?.trim() || undefined,
    };
    await this.store.add(play);
    await this.popularity.record('play', [req.slug]);
    return this.view(play, await this.names(locale, [play.slug]));
  }

  /**
   * The game a play is recorded for: a supported game (expansions from the database, score sheet from its folder),
   * else a game only known from BGG (a `games` row without folder: no expansion, no score sheet). An expansion is
   * not a game: it is played with its base game.
   */
  private async playable(slug: string, locale: Locale): Promise<{ game: GameNames; score?: ScoreDef }> {
    let game: GameSummary;
    try {
      game = await this.library.catalogGame(slug, locale);
    } catch (e) {
      if (!(e instanceof AppException) || e.key !== 'gameNotFound') throw e;
      const [item] = await this.library.items([slug], locale);
      if (!item || item.kind === 'expansion') throw e;
      return { game: { slug, name: item.name, expansions: [] } };
    }
    return { game, score: this.games.get(slug, locale).score };
  }

  async delete(username: string, id: string): Promise<void> {
    if (!(await this.store.delete(normalizeUsername(username), id))) {
      throw new AppException(HttpStatus.NOT_FOUND, 'playNotFound', { id });
    }
  }

  /** Moves the plays of `from` to `to` (account claiming anonymous data) */
  moveOwner(from: string, to: string): Promise<void> {
    return this.store.moveOwner(normalizeUsername(from), normalizeUsername(to));
  }

  /** Deletes the plays of an owner (account deletion) */
  deleteOwner(owner: string): Promise<void> {
    return this.store.deleteOwner(normalizeUsername(owner));
  }

  /** Distinct human player names of the owner's plays (case ignored), most recent first */
  async playerNames(username: string): Promise<string[]> {
    // shortcut: scans every play of the owner, move to a SQL DISTINCT if histories grow large
    const names = new Map<string, string>();
    for (const play of await this.store.list(normalizeUsername(username))) {
      for (const p of play.players) {
        const key = p.name.toLocaleLowerCase();
        if (!p.bot && !names.has(key)) names.set(key, p.name);
      }
    }
    return [...names.values()];
  }

  /** Statistics per game, from the most recently played to the oldest. */
  async stats(username: string, slug?: string, locale: Locale = DEFAULT_LOCALE): Promise<GameStats[]> {
    const rows = await this.store.list(normalizeUsername(username), slug);
    const names = await this.names(locale, rows.map((p) => p.slug));
    const bySlug = new Map<string, StoredPlay[]>();
    for (const p of rows) {
      const list = bySlug.get(p.slug);
      if (list) list.push(p);
      else bySlug.set(p.slug, [p]);
    }
    const lowestWins = (s: string) => !!this.games.all().get(s)?.[locale].score?.lowestWins;
    return [...bySlug.entries()].map(([s, list]) => gameStats(s, names.get(s)?.name ?? s, list, lowestWins(s)));
  }

  /**
   * Names (and expansion names) of the games of `slugs`, from the database like every game listing: the supported
   * games, then the games only known from BGG
   */
  private async names(locale: Locale, slugs: string[]): Promise<Map<string, GameNames>> {
    const names = new Map<string, GameNames>((await this.library.catalogGames(locale)).map((g) => [g.slug, g]));
    const missing = [...new Set(slugs)].filter((s) => !names.has(s));
    for (const item of await this.library.items(missing, locale)) {
      if (item.id) names.set(item.id, { slug: item.id, name: item.name, expansions: [] });
    }
    return names;
  }

  private view(p: StoredPlay, catalog: Map<string, GameNames>): Play {
    const game = catalog.get(p.slug);
    return {
      ...p,
      gameName: game?.name ?? p.slug,
      expansionNames: p.expansions.map((id) => game?.expansions.find((e) => e.id === id)?.name ?? id),
      playedAt: p.playedAt.toISOString(),
    };
  }
}

/**
 * `plays`: the plays of one game, most recent first. The best scores are the lowest ones when the
 * game's lowest score wins (score.yml `lowestWins`).
 */
export function gameStats(slug: string, gameName: string, plays: StoredPlay[], lowestWins = false): GameStats {
  const better = (a: number, b: number) => (lowestWins ? a < b : a > b);
  const players = new Map<string, PlayerStats & { sum: number; scored: number }>();
  let highScore: GameStats['highScore'];

  for (const play of plays) {
    for (const p of play.players) {
      // Same player whatever the case; the most recent spelling is kept. All the bots are one entry.
      const key = p.bot ? '\0bot' : p.name.toLocaleLowerCase();
      const s = players.get(key) ?? { name: p.name, ...(p.bot && { bot: true }), plays: 0, wins: 0, sum: 0, scored: 0 };
      s.plays++;
      if (p.winner) s.wins++;
      if (typeof p.score === 'number') {
        s.sum += p.score;
        s.scored++;
        if (s.bestScore === undefined || better(p.score, s.bestScore)) s.bestScore = p.score;
        if (!highScore || better(p.score, highScore.score)) {
          highScore = { name: p.name, score: p.score, playedAt: play.playedAt.toISOString(), ...(p.bot && { bot: true }) };
        }
      }
      players.set(key, s);
    }
  }

  return {
    slug,
    gameName,
    plays: plays.length,
    lastPlayedAt: plays[0].playedAt.toISOString(),
    totalMinutes: plays.reduce((t, p) => t + (p.durationMinutes ?? 0), 0),
    highScore,
    players: [...players.values()]
      .map(({ sum, scored, ...s }) => ({ ...s, averageScore: scored ? Math.round((sum / scored) * 10) / 10 : undefined }))
      .sort((a, b) => b.wins - a.wins || b.plays - a.plays || a.name.localeCompare(b.name)),
  };
}
