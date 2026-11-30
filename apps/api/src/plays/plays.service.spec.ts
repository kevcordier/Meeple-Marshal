import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GamesService } from '../games/games.service.js';
import { PlaysService, resolvePlayers } from './plays.service.js';
import { MemoryPlaysStore } from './plays.store.js';

const score = {
  categories: [
    { id: 'points', label: 'Points' },
    { id: 'gardiens', label: 'Gardiens', multiplier: 5 },
  ],
  tiebreakers: ['points'],
};

describe('resolvePlayers', () => {
  it('calcule totaux, classement et gagnant depuis la feuille de score', () => {
    const players = resolvePlayers(
      {
        players: [
          { name: 'Kevin', values: { points: 10, gardiens: 2 } },
          { name: 'Léa', values: { points: 12, gardiens: 1 } },
        ],
      },
      score,
    );
    expect(players).toMatchObject([
      { name: 'Kevin', score: 20, rank: 1, winner: true, breakdown: { points: 10, gardiens: 10 } },
      { name: 'Léa', score: 17, rank: 2, winner: false },
    ]);
  });

  it('classe des scores libres avec égalités', () => {
    const players = resolvePlayers({ players: [{ name: 'A', score: 5 }, { name: 'B', score: 9 }, { name: 'C', score: 9 }] });
    expect(players.map((p) => [p.rank, p.winner])).toEqual([[3, false], [1, true], [1, true]]);
  });

  it('respecte un gagnant coché à la main', () => {
    const players = resolvePlayers({ players: [{ name: 'A', score: 50, winner: false }, { name: 'B', score: 40, winner: true }] });
    expect(players.map((p) => p.winner)).toEqual([false, true]);
    const noScore = resolvePlayers({ players: [{ name: 'A' }, { name: 'B', winner: true }] });
    expect(noScore.map((p) => [p.rank, p.winner])).toEqual([[undefined, false], [1, true]]);
  });

  it('breaks a tie with the winner picked by hand, the other tied players move down', () => {
    const players = resolvePlayers({
      players: [
        { name: 'A', score: 9 },
        { name: 'B', score: 9, winner: true },
        { name: 'C', score: 9 },
        { name: 'D', score: 5 },
      ],
    });
    expect(players.map((p) => [p.rank, p.winner])).toEqual([[2, false], [1, true], [2, false], [4, false]]);
  });

  it('breaks a tie on the score sheet with the winner picked by hand', () => {
    const players = resolvePlayers(
      {
        players: [
          { name: 'A', values: { points: 10, gardiens: 0 } },
          { name: 'B', values: { points: 10, gardiens: 0 }, winner: true },
        ],
      },
      score,
    );
    expect(players.map((p) => [p.rank, p.winner])).toEqual([[2, false], [1, true]]);
  });

  it("en solo, ne compte une victoire que si elle est cochée", () => {
    expect(resolvePlayers({ players: [{ name: 'A', score: 80 }] })[0].winner).toBe(false);
    expect(resolvePlayers({ players: [{ name: 'A', score: 80, winner: true }] })[0].winner).toBe(true);
  });
});

describe('PlaysService', () => {
  let dir: string;
  let plays: PlaysService;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'ubc-plays-'));
    mkdirSync(join(dir, 'test-game-2020'));
    writeFileSync(
      join(dir, 'test-game-2020', 'game.yml'),
      'name: Jeu test\nreleased: 2020\nplayers: { min: 1, max: 4 }\nduration: { min: 30, max: 60 }\nexpansions:\n  - { id: ext, name: Extension }\n',
    );
    writeFileSync(
      join(dir, 'test-game-2020', 'score.yml'),
      'categories:\n  - { id: points, label: Points }\n  - { id: gardiens, label: Gardiens, multiplier: 5 }\n',
    );
    const games = new GamesService(dir);
    games.reload();
    plays = new PlaysService(new MemoryPlaysStore(), games);
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('enregistre, liste (plus récentes d’abord) et supprime des parties', async () => {
    const first = await plays.add('Kevin', {
      slug: 'test-game-2020',
      playedAt: '2026-11-01T20:00:00Z',
      durationMinutes: 45,
      players: [
        { name: 'Kevin', values: { points: 10 } },
        { name: 'Léa', values: { points: 3, gardiens: 1 } },
      ],
    });
    expect(first).toMatchObject({ gameName: 'Jeu test', username: 'kevin', expansions: [] });
    await plays.add('kevin', {
      slug: 'test-game-2020',
      playedAt: '2026-11-20T20:00:00Z',
      expansions: ['ext'],
      players: [{ name: 'Léa', score: 30 }, { name: 'kevin', score: 12 }],
      notes: '  Revanche  ',
    });

    const list = await plays.list('KEVIN', 'test-game-2020');
    expect(list.map((p) => p.playedAt)).toEqual(['2026-11-20T20:00:00.000Z', '2026-11-01T20:00:00.000Z']);
    expect(list[0].notes).toBe('Revanche');

    const [stats] = await plays.stats('kevin');
    expect(stats).toMatchObject({ slug: 'test-game-2020', plays: 2, totalMinutes: 45, highScore: { name: 'Léa', score: 30 } });
    expect(stats.players).toEqual([
      { name: 'kevin', plays: 2, wins: 1, bestScore: 12, averageScore: 11 },
      { name: 'Léa', plays: 2, wins: 1, bestScore: 30, averageScore: 19 },
    ]);

    await plays.delete('kevin', first.id);
    expect(await plays.list('kevin')).toHaveLength(1);
    await expect(plays.delete('kevin', first.id)).rejects.toMatchObject({ key: 'playNotFound' });
  });

  it('refuse deux joueurs du même nom et les extensions inconnues', async () => {
    await expect(
      plays.add('kevin', { slug: 'test-game-2020', players: [{ name: 'Léa' }, { name: 'léa ' }] }),
    ).rejects.toMatchObject({ key: 'duplicatePlayers' });
    await expect(
      plays.add('kevin', { slug: 'test-game-2020', expansions: ['nope'], players: [{ name: 'A' }] }),
    ).rejects.toMatchObject({ key: 'unknownExpansions' });
  });

  it("n'affiche que les parties du joueur demandé", async () => {
    expect(await plays.list('quelquun')).toEqual([]);
    expect(await plays.stats('quelquun')).toEqual([]);
  });
});
