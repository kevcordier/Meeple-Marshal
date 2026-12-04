import { resolve } from 'node:path';
import { AuthService } from '../auth/auth.service.js';
import { MemoryAuthStore, type UserRecord } from '../auth/auth.store.js';
import { Mailer } from '../auth/mailer.js';
import { GamesService } from '../games/games.service.js';
import type { BggClient } from '../library/bgg.client.js';
import { LibraryService } from '../library/library.service.js';
import { MemoryLibraryStore } from '../library/library.store.js';
import { PlaysService } from '../plays/plays.service.js';
import { MemoryPlaysStore } from '../plays/plays.store.js';
import { AccountService } from './account.service.js';
import { PopularityService } from '../popularity/popularity.service.js';
import { MemoryPopularityStore } from '../popularity/popularity.store.js';

const FIXTURES = resolve(import.meta.dirname, '../../test/fixtures/games');
const slug = 'mist-merchants-2020';
/** Slug of the fixture game's expansion (game.yml `expansions`) */
const exp = 'mist-lighthouses-2021';

class NoMailer extends Mailer {
  async sendLoginLink() {}
}

async function setup() {
  const games = new GamesService(FIXTURES);
  games.reload();
  const authStore = new MemoryAuthStore();
  const auth = new AuthService(authStore, new NoMailer());
  const library = new LibraryService(new MemoryLibraryStore(), {} as BggClient, games, new PopularityService(new MemoryPopularityStore()));
  await library.syncCatalog(games.all());
  const plays = new PlaysService(new MemoryPlaysStore(), games, library, new PopularityService(new MemoryPopularityStore()));
  const account = new AccountService(auth, library, plays);
  const user = (id: string, email: string): UserRecord => ({ id, email, createdAt: new Date() });
  const alice = user('00000000-0000-4000-8000-000000000001', 'alice@example.org');
  const bob = user('00000000-0000-4000-8000-000000000002', 'bob@example.org');
  await authStore.saveUser(alice);
  await authStore.saveUser(bob);
  return { auth, library, plays, account, alice, bob };
}

describe('AccountService', () => {
  it('saves preferences, null clears them', async () => {
    const { account, alice } = await setup();
    const saved = await account.update(alice, { locale: 'de', pickCriteria: { players: 3 } });
    expect(saved).toMatchObject({ locale: 'de', pickCriteria: { players: 3 } });
    const cleared = await account.update({ ...alice, locale: 'de' }, { locale: null });
    expect(cleared.locale).toBeUndefined();
  });

  it('moves the anonymous library and plays of a linked BGG username into the account', async () => {
    const { account, library, plays, alice } = await setup();
    await library.setManual('Kevin', slug, true, [exp]);
    await plays.add('kevin', { slug, players: [{ name: 'Kevin', score: 10 }] });

    const saved = await account.update(alice, { bggUsername: ' Kevin ' });
    expect(saved.bggUsername).toBe('kevin');

    const owner = `user:${alice.id}`;
    const lib = await library.get(owner);
    expect(lib.items.map((i) => i.slug)).toEqual([slug]);
    expect(lib.ownedExpansions).toEqual({ [slug]: [exp] });
    expect(await plays.list(owner)).toHaveLength(1);
    // Nothing left under the anonymous username
    expect((await library.get('kevin')).items).toEqual([]);
    expect(await plays.list('kevin')).toEqual([]);
  });

  it('merges the claimed library with what the account already has', async () => {
    const { account, library, alice } = await setup();
    const owner = `user:${alice.id}`;
    await library.setManual(owner, slug, true, []);
    await library.setManual('kevin', slug, true, [exp]);
    await account.update(alice, { bggUsername: 'kevin' });
    const lib = await library.get(owner);
    expect(lib.items).toHaveLength(1);
    expect(lib.ownedExpansions).toEqual({ [slug]: [exp] });
  });

  it('refuses a BGG username linked to another account', async () => {
    const { account, alice, bob } = await setup();
    await account.update(alice, { bggUsername: 'kevin' });
    await expect(account.update(bob, { bggUsername: 'KEVIN' })).rejects.toMatchObject({ key: 'bggUsernameTaken' });
  });

  it('answers 409 when another account links the same username between the check and the save', async () => {
    const { account, auth, alice, bob } = await setup();
    const save = auth.saveUser.bind(auth);
    // Bob's link lands first; the database then refuses Alice's (unique index)
    vi.spyOn(auth, 'saveUser').mockImplementationOnce(async () => {
      await save({ ...bob, bggUsername: 'kevin' });
      throw new Error('duplicate key value violates unique constraint "users_bgg_username_unique"');
    });
    await expect(account.update(alice, { bggUsername: 'kevin' })).rejects.toMatchObject({ key: 'bggUsernameTaken' });
  });

  it('completes a claim whose move failed halfway when the username is linked again', async () => {
    const { account, library, plays, alice } = await setup();
    await library.setManual('kevin', slug, true);
    await plays.add('kevin', { slug, players: [{ name: 'Kevin', score: 10 }] });
    vi.spyOn(plays, 'moveOwner').mockRejectedValueOnce(new Error('connection lost'));
    await expect(account.update(alice, { bggUsername: 'kevin' })).rejects.toThrow('connection lost');
    const linked = await account.update({ ...alice, bggUsername: 'kevin' }, { bggUsername: 'kevin' });
    expect(linked.bggUsername).toBe('kevin');
    expect(await plays.list(`user:${alice.id}`)).toHaveLength(1);
    expect(await plays.list('kevin')).toEqual([]);
  });

  it('deletes the account with its library and plays', async () => {
    const { account, auth, library, plays, alice } = await setup();
    const owner = `user:${alice.id}`;
    await library.setManual(owner, slug, true);
    await plays.add(owner, { slug, players: [{ name: 'A' }] });
    await account.delete(alice);
    expect((await library.get(owner)).items).toEqual([]);
    expect(await plays.list(owner)).toEqual([]);
    expect(await auth.findUserByBggUsername('anything')).toBeUndefined();
  });
});
