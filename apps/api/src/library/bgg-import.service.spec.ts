import { resolve } from 'node:path';
import { HttpStatus } from '@nestjs/common';
import type { BggImport } from '@meeple-marshal/shared';
import { GamesService } from '../games/games.service.js';
import { AppException } from '../common/i18n.js';
import { BggImportService, IMPORT_TTL_MS } from './bgg-import.service.js';
import { BggClient } from './bgg.client.js';
import { LibraryService } from './library.service.js';
import { MemoryLibraryStore } from './library.store.js';
import { PopularityService } from '../popularity/popularity.service.js';
import { MemoryPopularityStore } from '../popularity/popularity.store.js';

const FIXTURES = resolve(import.meta.dirname, '../../test/fixtures/games');

const thing = (id: number, name = 'Imported game') =>
  `<items><item type="boardgame" id="${id}"><name type="primary" value="${name}" />` +
  '<minplayers value="1" /><maxplayers value="4" /><playingtime value="60" /></item></items>';

function setup(fetchItemXml: (id: number) => Promise<string>) {
  const games = new GamesService(FIXTURES);
  games.reload();
  const store = new MemoryLibraryStore();
  const bgg = new BggClient();
  bgg.fetchItemXml = fetchItemXml;
  const library = new LibraryService(store, bgg, games, new PopularityService(new MemoryPopularityStore()));
  return { store, library, imports: new BggImportService(bgg, library) };
}

/** Waits until the import is finished, the steps it went through */
async function settle(imports: BggImportService, id: string, locale?: 'fr') {
  let job: BggImport = imports.get(id, locale);
  await vi.waitFor(() => {
    job = imports.get(id, locale);
    expect(job.status).not.toBe('running');
  });
  return job;
}

describe('BggImportService', () => {
  afterEach(() => vi.useRealTimers());

  it('answers at once, then fetches BGG and writes the game into the games table', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const { store, library, imports } = setup(async (id) => {
      await gate;
      return thing(id);
    });
    const started = imports.start(4242);
    expect(started).toMatchObject({ bggId: 4242, status: 'running' });
    expect(imports.get(started.id).step).toBe('fetching');
    release();
    const job = await settle(imports, started.id);
    expect(job).toMatchObject({ status: 'done', step: 'done', item: { bggId: 4242, name: 'Imported game', source: 'bgg' } });
    expect(await store.findGames({ bggIds: [4242] })).toEqual([
      expect.objectContaining({ bggId: 4242, name: 'Imported game', minPlayers: 1, maxPlayers: 4 }),
    ]);
    // Available in the app like any other BGG game
    expect(await library.item(4242)).toMatchObject({ name: 'Imported game', playingTime: 60 });
  });

  it('updates the row of a game already known instead of adding one', async () => {
    const { store, imports } = setup(async (id) => thing(id, 'New name'));
    await store.upsertGames([{ bggId: 5, kind: 'game', name: 'Old name', tags: [], mechanics: [] }]);
    await settle(imports, imports.start(5).id);
    expect((await store.findGames({ bggIds: [5] })).map((r) => [r.id, r.name])).toEqual([[1, 'New name']]);
  });

  it('reuses the import of an id already running', () => {
    const { imports } = setup(() => new Promise(() => {}));
    expect(imports.start(9).id).toBe(imports.start(9).id);
    expect(imports.start(10).id).not.toBe(imports.start(9).id);
  });

  it('fails on an id BGG does not know, the message in the language of the request', async () => {
    const { imports } = setup(async () => '<items></items>');
    const job = await settle(imports, imports.start(999).id, 'fr');
    expect(job).toMatchObject({ status: 'failed', step: 'fetching', error: 'Jeu BGG inconnu : 999' });
    expect(job.item).toBeUndefined();
  });

  it('reports a BGG error on the step that failed', async () => {
    const { imports } = setup(async () => {
      throw new AppException(HttpStatus.BAD_GATEWAY, 'bggForbidden');
    });
    const job = await settle(imports, imports.start(1).id);
    expect(job).toMatchObject({ status: 'failed', step: 'fetching', error: expect.stringContaining('BGG_API_TOKEN') });
  });

  it('forgets an unknown id and the imports finished long ago', async () => {
    const { imports } = setup(async (id) => thing(id));
    expect(() => imports.get('nope')).toThrow(expect.objectContaining({ key: 'bggImportNotFound' }));
    const { id } = imports.start(3);
    await settle(imports, id);
    vi.useFakeTimers({ now: Date.now() + IMPORT_TTL_MS + 1 });
    imports.start(4);
    expect(() => imports.get(id)).toThrow(expect.objectContaining({ key: 'bggImportNotFound' }));
  });
});
