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
} from '@ubc/shared';
import { randomUUID } from 'node:crypto';
import { AppException } from '../common/i18n.js';
import { GamesService } from '../games/games.service.js';
import { normalizeUsername } from '../library/library.service.js';
import { computeScores } from '../scoring/scoring.service.js';
import { PlaysStore, StoredPlay } from './plays.store.js';

/** Classement « 1, 1, 3 » à partir de scores libres. */
function rankByScore(scores: number[], lowestWins = false): number[] {
  const sorted = [...scores].sort((a, b) => (lowestWins ? a - b : b - a));
  return scores.map((s) => sorted.indexOf(s) + 1);
}

/**
 * Totaux, classement et gagnants d'une partie :
 * - feuille de score (`values`) → calcul de score.yml, départages compris ;
 * - sinon scores libres → classement par score ;
 * - `winner` coché à la main l'emporte toujours (ex. Arnak : premier au Temple). En solo, il n'y a
 *   de victoire que cochée (contre l'automa ou l'objectif du jeu).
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
  ) {}

  async list(username: string, slug?: string, locale: Locale = DEFAULT_LOCALE, limit?: number): Promise<Play[]> {
    const rows = await this.store.list(normalizeUsername(username), slug);
    const names = this.names(locale);
    return rows.slice(0, limit).map((p) => this.view(p, names));
  }

  async add(username: string, req: PlayRequest, locale: Locale = DEFAULT_LOCALE): Promise<Play> {
    const game = this.games.get(req.slug, locale);
    const expansions = req.expansions ?? [];
    this.games.assertExpansions(game, expansions);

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
      players: resolvePlayers({ players: req.players, expansions }, game.score),
      notes: req.notes?.trim() || undefined,
    };
    await this.store.add(play);
    return this.view(play, this.names(locale));
  }

  async delete(username: string, id: string): Promise<void> {
    if (!(await this.store.delete(normalizeUsername(username), id))) {
      throw new AppException(HttpStatus.NOT_FOUND, 'playNotFound', { id });
    }
  }

  /** Statistiques par jeu, du plus récemment joué au plus ancien. */
  async stats(username: string, slug?: string, locale: Locale = DEFAULT_LOCALE): Promise<GameStats[]> {
    const rows = await this.store.list(normalizeUsername(username), slug);
    const names = this.names(locale);
    const bySlug = new Map<string, StoredPlay[]>();
    for (const p of rows) bySlug.set(p.slug, [...(bySlug.get(p.slug) ?? []), p]);
    return [...bySlug.entries()].map(([s, list]) => gameStats(s, names.get(s)?.name ?? s, list));
  }

  private names(locale: Locale) {
    return new Map(this.games.list(locale).map((g) => [g.slug, g]));
  }

  private view(p: StoredPlay, catalog: Map<string, GameSummary>): Play {
    const game = catalog.get(p.slug);
    return {
      ...p,
      gameName: game?.name ?? p.slug,
      expansionNames: p.expansions.map((id) => game?.expansions.find((e) => e.id === id)?.name ?? id),
      playedAt: p.playedAt.toISOString(),
    };
  }
}

/** `plays` : les parties d'un même jeu, les plus récentes d'abord. */
export function gameStats(slug: string, gameName: string, plays: StoredPlay[]): GameStats {
  const players = new Map<string, PlayerStats & { sum: number; scored: number }>();
  let highScore: GameStats['highScore'];

  for (const play of plays) {
    for (const p of play.players) {
      // Même joueur quelle que soit la casse ; on garde l'orthographe la plus récente
      const key = p.name.toLocaleLowerCase();
      const s = players.get(key) ?? { name: p.name, plays: 0, wins: 0, sum: 0, scored: 0 };
      s.plays++;
      if (p.winner) s.wins++;
      if (typeof p.score === 'number') {
        s.sum += p.score;
        s.scored++;
        s.bestScore = Math.max(s.bestScore ?? -Infinity, p.score);
        if (!highScore || p.score > highScore.score) {
          highScore = { name: p.name, score: p.score, playedAt: play.playedAt.toISOString() };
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
