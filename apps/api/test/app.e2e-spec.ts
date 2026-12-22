import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { resolve } from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { Mailer } from '../src/auth/mailer.js';
import { BggClient } from '../src/library/bgg.client.js';

/** Keeps the sign-in links instead of sending them */
class CaptureMailer extends Mailer {
  links: string[] = [];
  async sendLoginLink(_to: string, link: string) {
    this.links.push(link);
  }
}

describe('API (e2e)', () => {
  let app: INestApplication;
  const mailer = new CaptureMailer();

  const slug = 'mist-merchants-2020';
  /** Slug of the fixture game's expansion (game.yml `expansions`) */
  const exp = 'mist-lighthouses-2021';

  beforeAll(async () => {
    delete process.env.DATABASE_URL; // in-memory storage
    // Fixture games only: the suite must not depend on the real games/ content (BLK-002)
    process.env.GAMES_DIR = resolve(import.meta.dirname, 'fixtures/games');
    process.env.GAMES_WATCH = 'false';
    process.env.ADMIN_EMAILS = 'admin@example.org';
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue(mailer)
      .compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(() => app.close());

  /** Sessions already opened, by lowercased email (magic links are rate-limited per email) */
  const sessions = new Map<string, { account: { role: string }; session: string }>();

  /** Signs `email` in through the magic link; returns the account and the session cookie */
  const signIn = async (email: string) => {
    const known = sessions.get(email.toLowerCase());
    if (known) return known;
    const server = app.getHttpServer();
    await request(server).post('/api/auth/link').send({ email }).expect(204);
    const token = new URL(mailer.links.at(-1)!).searchParams.get('token')!;
    const res = await request(server).post('/api/auth/verify').send({ token }).expect(200);
    const signedIn = { account: res.body, session: (res.headers['set-cookie'][0] as string).split(';')[0] };
    sessions.set(email.toLowerCase(), signedIn);
    return signedIn;
  };

  it('lists the games', async () => {
    const res = await request(app.getHttpServer()).get('/api/games').expect(200);
    expect(res.body.map((g: { slug: string }) => g.slug)).toEqual([slug]);
  });

  it('reloads the games/ folder for admins only', async () => {
    const server = app.getHttpServer();
    await request(server).post('/api/games/reload').expect(401);
    const player = await signIn('reload-player@example.org');
    await request(server).post('/api/games/reload').set('cookie', player.session).expect(403);
    const admin = await signIn('admin@example.org');
    const res = await request(server).post('/api/games/reload').set('cookie', admin.session).expect(201);
    expect(res.body.map((g: { slug: string }) => g.slug)).toEqual([slug]);
  });

  it('searches the rules ignoring accents', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/games/${slug}/rules/search?q=egalite&lang=fr`)
      .expect(200);
    expect(res.body[0].title).toBe('Égalité');
  });

  it('adds a game to the library then picks it', async () => {
    await request(app.getHttpServer())
      .put(`/api/library/kevin/games/${slug}`)
      .send({ owned: true, expansions: [exp] })
      .expect(200);
    const res = await request(app.getHttpServer())
      .post('/api/picker')
      .send({ username: 'Kevin', players: 2, maxTime: 60 })
      .expect(201);
    expect(res.body.picks[0].slug).toBe(slug);
    // The library listing comes from the database copy of game.yml, translated
    const lib = await request(app.getHttpServer()).get('/api/library/kevin?lang=de').expect(200);
    expect(lib.body.items).toEqual([expect.objectContaining({ slug, name: 'Die Nebelhändler', tags: ['strategy'] })]);
    expect(lib.body.ownedExpansions).toEqual({ [slug]: [exp] });
  });

  it('marks a game as a favourite then unmarks it', async () => {
    const server = app.getHttpServer();
    const added = await request(server).put(`/api/library/fan/favorites/${slug}`).send({ favorite: true }).expect(200);
    expect(added.body.favorites).toEqual([slug]);
    expect(added.body.items).toEqual([]);
    expect((await request(server).get('/api/library/fan').expect(200)).body.favorites).toEqual([slug]);
    const removed = await request(server).put(`/api/library/fan/favorites/${slug}`).send({ favorite: false }).expect(200);
    expect(removed.body.favorites).toEqual([]);
    await request(server).put('/api/library/fan/favorites/nope').send({ favorite: true }).expect(404);
    await request(server).put(`/api/library/fan/favorites/${slug}`).send({}).expect(400);
  });

  it('returns 404 for a BGG game the app does not know', async () => {
    const res = await request(app.getHttpServer()).get('/api/bgg/items/999999?lang=fr').expect(404);
    expect(res.body.error).toBe('bggItemNotFound');
    // Not a BGG id: looked up as a game id
    expect((await request(app.getHttpServer()).get('/api/bgg/items/abc').expect(404)).body.error).toBe('bggItemNotFound');
  });

  it('imports a BGG game in the background and serves it afterwards', async () => {
    // No network in the suite: BGG answers through the injected client
    const bgg = app.get(BggClient);
    vi.spyOn(bgg, 'fetchItemXml').mockResolvedValue(
      '<items><item type="boardgame" id="777"><name type="primary" value="Imported" /><minplayers value="2" /></item></items>',
    );
    // Admins only
    await request(app.getHttpServer()).post('/api/bgg/imports').send({ bggId: 777 }).expect(401);
    const player = await signIn('import-player@example.org');
    const denied = await request(app.getHttpServer())
      .post('/api/bgg/imports')
      .set('cookie', player.session)
      .send({ bggId: 777 })
      .expect(403);
    expect(denied.body.error).toBe('adminOnly');
    const { session } = await signIn('admin@example.org');
    await request(app.getHttpServer()).post('/api/bgg/imports').set('cookie', session).send({ bggId: 'abc' }).expect(400);
    const started = await request(app.getHttpServer())
      .post('/api/bgg/imports')
      .set('cookie', session)
      .send({ bggId: 777 })
      .expect(202);
    expect(started.body).toMatchObject({ bggId: 777, status: 'running' });
    await request(app.getHttpServer()).get(`/api/bgg/imports/${started.body.id}`).expect(401);
    await request(app.getHttpServer()).get(`/api/bgg/imports/${started.body.id}`).set('cookie', player.session).expect(403);
    await vi.waitFor(async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/bgg/imports/${started.body.id}`)
        .set('cookie', session)
        .expect(200);
      expect(res.body).toMatchObject({ status: 'done', step: 'done', item: { bggId: 777, name: 'Imported' } });
    });
    const item = await request(app.getHttpServer()).get('/api/bgg/items/777').expect(200);
    // Without year on BGG, the game id ends with the BGG id
    expect(item.body).toMatchObject({ id: 'imported-777', name: 'Imported', minPlayers: 2 });
    const byId = await request(app.getHttpServer()).get('/api/bgg/items/imported-777').expect(200);
    expect(byId.body).toMatchObject({ bggId: 777, name: 'Imported' });
    // Listed with the other BGG games the app does not support
    const list = await request(app.getHttpServer()).get('/api/bgg/items').expect(200);
    expect(list.body).toEqual([expect.objectContaining({ bggId: 777, name: 'Imported' })]);
    // A game the app does not support can still be played and logged in the history
    const play = await request(app.getHttpServer())
      .post('/api/plays/bgg-player')
      .send({ slug: 'imported-777', durationMinutes: 40, players: [{ name: 'A' }, { name: 'B', winner: true }] })
      .expect(201);
    expect(play.body).toMatchObject({ slug: 'imported-777', gameName: 'Imported', durationMinutes: 40 });
    const history = await request(app.getHttpServer()).get('/api/plays/bgg-player?game=imported-777').expect(200);
    expect(history.body).toEqual([expect.objectContaining({ gameName: 'Imported' })]);
    const missing = await request(app.getHttpServer()).get('/api/bgg/imports/nope?lang=de').set('cookie', session).expect(404);
    expect(missing.body.error).toBe('bggImportNotFound');
    vi.restoreAllMocks();
  });

  it('picks nothing when no game matches the criteria', async () => {
    // The catalogue game added by hand (from the database copy of games/) only has the "strategy" tag
    const res = await request(app.getHttpServer())
      .post('/api/picker')
      .send({ username: 'kevin', tags: ['cooperative'] })
      .expect(201);
    expect(res.body).toEqual({ candidates: 0, picks: [] });
  });

  it('rejects inverted criteria bounds', async () => {
    await request(app.getHttpServer())
      .post('/api/picker')
      .send({ username: 'kevin', minTime: 90, maxTime: 30 })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/picker')
      .send({ username: 'kevin', minWeight: 'hard', maxWeight: 'light' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/picker')
      .send({ username: 'kevin', minWeight: 2.5 })
      .expect(400);
  });

  it('lists the advanced filter options of a library', async () => {
    const res = await request(app.getHttpServer()).get('/api/picker/options/kevin').expect(200);
    expect(res.body).toEqual({ tags: ['strategy'], mechanics: [] });
  });

  it('computes a score', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/games/${slug}/score`)
      .send({ players: [{ name: 'A', values: { deliveries: 2, coins: 11 } }] })
      .expect(201);
    expect(res.body.players[0].total).toBe(9);
  });

  it('returns the game in the requested language', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/games/${slug}`)
      .set('Accept-Language', 'de-DE,de;q=0.9')
      .expect(200);
    expect(res.body.name).toBe('Die Nebelhändler');
    const es = await request(app.getHttpServer()).get(`/api/games/${slug}?lang=es`).expect(200);
    expect(es.body.name).toBe('Los Mercaderes de la Bruma');
  });

  it('searches the rules of the requested language', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/games/${slug}/rules/search?q=tie&lang=en`)
      .expect(200);
    expect(res.body[0].title).toBe('Tie');
  });

  it('translates error messages', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/games/${slug}/setup`)
      .set('Accept-Language', 'en')
      .send({ players: 9 })
      .expect(400);
    expect(res.body.message).toBe('The Mist Merchants plays with 1 to 4 players');
    const missing = await request(app.getHttpServer()).get('/api/games/nope?lang=es').expect(404);
    expect(missing.body.message).toBe('Juego desconocido: nope');
  });

  it('widens the setup player count with a selected expansion declaring players (BLK-060)', async () => {
    const setup = (body: object) => request(app.getHttpServer()).post(`/api/games/${slug}/setup`).send(body);
    await setup({ players: 5, expansions: [exp] }).expect(201);
    await setup({ players: 5 }).expect(400);
    const game = await request(app.getHttpServer()).get(`/api/games/${slug}`).expect(200);
    expect(game.body.expansions[0].players).toEqual({ min: 1, max: 5 });
  });

  it('records a play in the history then deletes it', async () => {
    const server = app.getHttpServer();
    const created = await request(server)
      .post('/api/plays/Kevin')
      .send({
        slug,
        playedAt: '2026-11-28T18:00:00+01:00',
        durationMinutes: 90,
        players: [
          { name: 'Kevin', values: { deliveries: 3, coins: 10 } },
          { name: 'Léa', values: { deliveries: 4 } },
          { name: 'Robo', values: { deliveries: 1 }, bot: true },
        ],
      })
      .expect(201);
    expect(created.body.players.map((p: { score: number; winner: boolean; bot?: boolean }) => [p.score, p.winner, p.bot])).toEqual([
      [11, true, undefined],
      [8, false, undefined],
      [2, false, true],
    ]);
    const names = await request(server).get('/api/plays/kevin/players').expect(200);
    expect(names.body).toEqual(['Kevin', 'Léa']);

    const list = await request(server).get(`/api/plays/kevin?game=${slug}`).expect(200);
    expect(list.body).toHaveLength(1);
    const stats = await request(server).get('/api/plays/kevin/stats').expect(200);
    expect(stats.body[0]).toMatchObject({ slug, plays: 1, totalMinutes: 90 });
    expect(stats.body[0].players.filter((p: { bot?: boolean }) => p.bot)).toHaveLength(1);

    await request(server).delete(`/api/plays/kevin/${created.body.id}`).expect(204);
    const missing = await request(server).delete(`/api/plays/kevin/${created.body.id}?lang=en`).expect(404);
    expect(missing.body.message).toMatch(/^Play not found/);
  });

  it('signs in by email link, claims a BGG username and reaches the account data with @me', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/me').expect(401);
    await request(server).get('/api/library/@me').expect(401);
    await request(server).post('/api/auth/link').send({ email: 'not-an-email' }).expect(400);

    // Anonymous data of a BGG username, claimed later
    await request(server).put(`/api/library/claimed-user/games/${slug}`).send({ owned: true }).expect(200);

    await request(server).post('/api/auth/link').send({ email: 'Player@Example.org', next: '/library' }).expect(204);
    const link = new URL(mailer.links.at(-1)!);
    expect(link.pathname).toBe('/auth/verify');
    expect(link.searchParams.get('next')).toBe('/library');
    const token = link.searchParams.get('token')!;

    const verified = await request(server).post('/api/auth/verify').send({ token }).expect(200);
    expect(verified.body.email).toBe('player@example.org');
    const cookie = verified.headers['set-cookie'][0] as string;
    expect(cookie).toMatch(/^mm_session=.+HttpOnly/);
    const session = cookie.split(';')[0];
    // Single use
    await request(server).post('/api/auth/verify').send({ token }).expect(400);

    const linked = await request(server)
      .patch('/api/me')
      .set('cookie', session)
      .send({ bggUsername: 'Claimed-User', locale: 'fr', pickCriteria: { players: 2 } })
      .expect(200);
    expect(linked.body).toMatchObject({ bggUsername: 'claimed-user', locale: 'fr', pickCriteria: { players: 2 } });
    await request(server).patch('/api/me').set('cookie', session).send({ bggUsername: 'a:b' }).expect(400);

    const lib = await request(server).get('/api/library/@me').set('cookie', session).expect(200);
    expect(lib.body.items.map((i: { slug: string }) => i.slug)).toEqual([slug]);
    // The claimed username is closed to anonymous requests
    const closed = await request(server).get('/api/library/claimed-user').expect(403);
    expect(closed.body.error).toBe('ownerClaimed');

    await request(server)
      .post('/api/plays/@me')
      .set('cookie', session)
      .send({ slug, players: [{ name: 'A', score: 3 }] })
      .expect(201);
    const picked = await request(server).post('/api/picker').set('cookie', session).send({ username: '@me' }).expect(201);
    expect(picked.body.picks[0].slug).toBe(slug);

    await request(server).delete('/api/me').set('cookie', session).expect(204);
    await request(server).get('/api/me').set('cookie', session).expect(401);
    // Once the account is gone, the username is anonymous again and empty
    const freed = await request(server).get('/api/library/claimed-user').expect(200);
    expect(freed.body.items).toEqual([]);
  });

  it('scores the games by popularity: page view, library add and play, weighted', async () => {
    const server = app.getHttpServer();
    const score = async () => {
      const res = await request(server).get('/api/popularity?period=week').expect(200);
      expect(res.body.period).toBe('week');
      return res.body.entries.find((e: { id: string }) => e.id === slug) ?? { score: 0, views: 0, libraryAdds: 0, plays: 0 };
    };
    const before = await score();

    await request(server).post(`/api/games/${slug}/view`).expect(204);
    // An id that is not a game of the catalogue is not recorded
    await request(server).post('/api/games/not-a-game-1999/view').expect(404);
    await request(server).put(`/api/library/popular-user/games/${slug}`).send({ owned: true }).expect(200);
    await request(server)
      .post('/api/plays/popular-user')
      .send({ slug, players: [{ name: 'A', score: 1 }] })
      .expect(201);

    const after = await score();
    expect(after.score - before.score).toBe(1 + 3 + 5);
    expect([after.views - before.views, after.libraryAdds - before.libraryAdds, after.plays - before.plays]).toEqual([1, 1, 1]);
    // All time includes the week; the period defaults to all time
    const all = await request(server).get('/api/popularity').expect(200);
    expect(all.body.period).toBe('all');
    expect(all.body.entries.find((e: { id: string }) => e.id === slug).score).toBeGreaterThanOrEqual(after.score);
    await request(server).get('/api/popularity?period=year').expect(400);
  });

  it('lets admins only relate two games', async () => {
    const server = app.getHttpServer();
    const body = { relatedId: 'imported-777', type: 'sequel', reverse: true };
    const url = `/api/games/${slug}/relations`;

    await request(server).post(url).send(body).expect(401);
    const player = await signIn('relations-player@example.org');
    expect(player.account.role).toBe('user');
    expect((await request(server).post(url).set('cookie', player.session).send(body).expect(403)).body.error).toBe('adminOnly');

    const admin = await signIn('Admin@Example.org');
    expect(admin.account.role).toBe('admin');
    await request(server).post(url).set('cookie', admin.session).send({ ...body, type: 'prequel' }).expect(400);
    await request(server).post(url).set('cookie', admin.session).send({ ...body, relatedId: slug }).expect(400);
    await request(server).post(url).set('cookie', admin.session).send({ ...body, relatedId: 'nope' }).expect(404);
    await request(server).post(url).set('cookie', admin.session).send({ ...body, relatedId: exp }).expect(409);

    const created = await request(server).post(url).set('cookie', admin.session).send(body).expect(201);
    expect(created.body).toEqual([expect.objectContaining({ type: 'sequel', reverse: true, id: 'imported-777', name: 'Imported' })]);
    const detail = await request(server).get(`/api/games/${slug}`).expect(200);
    expect(detail.body.relations).toEqual(created.body);
    const other = await request(server).get('/api/bgg/items/imported-777').expect(200);
    expect(other.body.relations).toEqual([expect.objectContaining({ type: 'sequel', reverse: false, id: slug })]);
  });

  it('logs out', async () => {
    const server = app.getHttpServer();
    await request(server).post('/api/auth/link').send({ email: 'other@example.org' }).expect(204);
    const token = new URL(mailer.links.at(-1)!).searchParams.get('token')!;
    const res = await request(server).post('/api/auth/verify').send({ token }).expect(200);
    const session = (res.headers['set-cookie'][0] as string).split(';')[0];
    await request(server).get('/api/me').set('cookie', session).expect(200);
    await request(server).post('/api/auth/logout').set('cookie', session).expect(204);
    await request(server).get('/api/me').set('cookie', session).expect(401);
  });
});
