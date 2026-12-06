import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GamesService } from '../games/games.service.js';
import type { BggClient } from '../library/bgg.client.js';
import { LibraryService } from '../library/library.service.js';
import { MemoryLibraryStore } from '../library/library.store.js';
import { gameStats, PlaysService, resolvePlayers } from './plays.service.js';
import { MemoryPlaysStore } from './plays.store.js';
import { PopularityService } from '../popularity/popularity.service.js';
import { MemoryPopularityStore } from '../popularity/popularity.store.js';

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

  it('keeps the bot flag of the automa seats', () => {
    const sheet = resolvePlayers({ players: [{ name: 'A', values: { points: 3 } }, { name: 'Robo', values: { points: 5 }, bot: true }] }, score);
    expect(sheet.map((p) => p.bot)).toEqual([undefined, true]);
    const free = resolvePlayers({ players: [{ name: 'A', score: 3 }, { name: 'Robo', score: 5, bot: true }] });
    expect(free.map((p) => p.bot)).toEqual([undefined, true]);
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
  let library: LibraryService;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'mm-plays-'));
    mkdirSync(join(dir, 'test-game-2020'));
    writeFileSync(
      join(dir, 'test-game-2020', 'game.yml'),
      'name: Jeu test\nreleased: 2020\nplayers: { min: 1, max: 4 }\nduration: { min: 30, max: 60 }\nexpansions:\n  - { slug: ext, name: Extension }\n',
    );
    writeFileSync(
      join(dir, 'test-game-2020', 'score.yml'),
      'categories:\n  - { id: points, label: Points }\n  - { id: gardiens, label: Gardiens, multiplier: 5 }\n',
    );
    const games = new GamesService(dir);
    games.reload();
    library = new LibraryService(new MemoryLibraryStore(), {} as BggClient, games, new PopularityService(new MemoryPopularityStore()));
    await library.syncCatalog(games.all());
    plays = new PlaysService(new MemoryPlaysStore(), games, library, new PopularityService(new MemoryPopularityStore()));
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

  it('lists the human player names of the owner, most recent first, case ignored', async () => {
    await plays.add('names', { slug: 'test-game-2020', playedAt: '2026-10-01T20:00:00Z', players: [{ name: 'Léa' }, { name: 'Robo', bot: true }] });
    await plays.add('names', { slug: 'test-game-2020', playedAt: '2026-10-02T20:00:00Z', players: [{ name: 'Max' }, { name: 'léa' }] });
    expect(await plays.playerNames('names')).toEqual(['Max', 'léa']);
  });

  it("n'affiche que les parties du joueur demandé", async () => {
    expect(await plays.list('quelquun')).toEqual([]);
    expect(await plays.stats('quelquun')).toEqual([]);
  });

  it('records a game only known from BGG (no folder): no expansion, no score sheet, named from the database', async () => {
    const store = new MemoryLibraryStore();
    const games = new GamesService(dir);
    games.reload();
    const lib = new LibraryService(store, {} as BggClient, games, new PopularityService(new MemoryPopularityStore()));
    const service = new PlaysService(new MemoryPlaysStore(), games, lib, new PopularityService(new MemoryPopularityStore()));
    await lib.syncCatalog(games.all());
    await store.upsertGames([{ bggId: 42, slug: 'bgg-only-2021', kind: 'game', name: 'BGG Only', tags: [], mechanics: [] }]);

    const play = await service.add('kevin', {
      slug: 'bgg-only-2021',
      durationMinutes: 50,
      players: [{ name: 'A', score: 3 }, { name: 'B', score: 7 }],
    });
    expect(play).toMatchObject({ gameName: 'BGG Only', durationMinutes: 50, expansions: [] });
    expect(play.players.map((p) => [p.name, p.rank, p.winner])).toEqual([['A', 2, false], ['B', 1, true]]);
    expect((await service.list('kevin', 'bgg-only-2021'))[0].gameName).toBe('BGG Only');
    expect((await service.stats('kevin'))[0]).toMatchObject({ slug: 'bgg-only-2021', gameName: 'BGG Only', plays: 1 });

    await expect(
      service.add('kevin', { slug: 'bgg-only-2021', expansions: ['ext'], players: [{ name: 'A' }] }),
    ).rejects.toMatchObject({ key: 'unknownExpansions' });
    await expect(service.add('kevin', { slug: 'nowhere', players: [{ name: 'A' }] })).rejects.toMatchObject({
      key: 'gameNotFound',
    });
    // An expansion is played with its base game, never on its own
    await store.upsertGames([{ bggId: 43, slug: 'an-expansion-2022', kind: 'expansion', name: 'Exp', tags: [], mechanics: [] }]);
    await expect(service.add('kevin', { slug: 'an-expansion-2022', players: [{ name: 'A' }] })).rejects.toMatchObject({
      key: 'gameNotFound',
    });
  });

  it('names the games from the database, not from games/', async () => {
    const store = new MemoryLibraryStore();
    const games = new GamesService(dir);
    games.reload();
    const lib = new LibraryService(store, {} as BggClient, games, new PopularityService(new MemoryPopularityStore()));
    const service = new PlaysService(new MemoryPlaysStore(), games, lib, new PopularityService(new MemoryPopularityStore()));
    await lib.syncCatalog(games.all());
    const [row] = await store.findGames({ slugs: ['test-game-2020'] });
    await store.upsertGames([{ ...row, name: 'Renamed in DB', catalog: { ...row.catalog!, texts: {} } }]);
    const play = await service.add('kevin', { slug: 'test-game-2020', players: [{ name: 'A', score: 1 }] });
    expect(play.gameName).toBe('Renamed in DB');
  });

  it('records a popularity event for each play', async () => {
    const games = new GamesService(dir);
    games.reload();
    const popularity = new PopularityService(new MemoryPopularityStore());
    const lib = new LibraryService(new MemoryLibraryStore(), {} as BggClient, games, popularity);
    const service = new PlaysService(new MemoryPlaysStore(), games, lib, popularity);
    await lib.syncCatalog(games.all());
    const record = vi.spyOn(popularity, 'record');
    await service.add('kevin', { slug: 'test-game-2020', players: [{ name: 'A', score: 1 }] });
    expect(record).toHaveBeenCalledWith('play', ['test-game-2020']);
    expect((await popularity.scores('week')).entries).toEqual([
      { id: 'test-game-2020', score: 5, views: 0, libraryAdds: 0, plays: 1 },
    ]);
  });
});

describe('gameStats', () => {
  const play = (day: number, scores: [string, number][]) => ({
    id: `p${day}`,
    username: 'kevin',
    slug: 'golf-2020',
    playedAt: new Date(`2026-11-${10 + day}T20:00:00Z`),
    expansions: [],
    players: scores.map(([name, score]) => ({ name, score, winner: false })),
  });
  const plays = [play(2, [['Léa', 4], ['Kevin', 9]]), play(1, [['Léa', 7], ['Kevin', 2]])];

  it('keeps the highest scores as the best ones by default', () => {
    const stats = gameStats('golf-2020', 'Golf', plays);
    expect(stats.highScore).toMatchObject({ name: 'Kevin', score: 9 });
    expect(stats.players.map((p) => [p.name, p.bestScore])).toEqual([['Kevin', 9], ['Léa', 7]]);
  });

  it('groups every bot in one entry, humans stay by name', () => {
    const withBots = [
      { ...play(2, [['Léa', 4]]), players: [{ name: 'Léa', score: 4, winner: false }, { name: 'Robo', score: 6, winner: true, bot: true }] },
      { ...play(1, [['Léa', 7]]), players: [{ name: 'Léa', score: 7, winner: true }, { name: 'Bip', score: 3, winner: false, bot: true }] },
    ];
    const stats = gameStats('golf-2020', 'Golf', withBots);
    expect(stats.players).toEqual([
      { name: 'Léa', plays: 2, wins: 1, bestScore: 7, averageScore: 5.5 },
      { name: 'Robo', bot: true, plays: 2, wins: 1, bestScore: 6, averageScore: 4.5 },
    ]);
  });

  it('keeps the lowest scores as the best ones when the lowest score wins', () => {
    const stats = gameStats('golf-2020', 'Golf', plays, true);
    expect(stats.highScore).toMatchObject({ name: 'Kevin', score: 2 });
    expect(stats.players.map((p) => [p.name, p.bestScore])).toEqual([['Kevin', 2], ['Léa', 4]]);
  });
});
