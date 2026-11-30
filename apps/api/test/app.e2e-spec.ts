import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { resolve } from 'node:path';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

describe('API (e2e)', () => {
  let app: INestApplication;

  const slug = 'mist-merchants-2020';

  beforeAll(async () => {
    delete process.env.DATABASE_URL; // in-memory storage
    // Fixture games only: the suite must not depend on the real games/ content (BLK-002)
    process.env.GAMES_DIR = resolve(import.meta.dirname, 'fixtures/games');
    process.env.GAMES_WATCH = 'false';
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(() => app.close());

  it('lists the games', async () => {
    const res = await request(app.getHttpServer()).get('/api/games').expect(200);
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
      .send({ owned: true, expansions: ['lighthouses'] })
      .expect(200);
    const res = await request(app.getHttpServer())
      .post('/api/picker')
      .send({ username: 'Kevin', players: 2, maxDuration: 60 })
      .expect(201);
    expect(res.body.picks[0].slug).toBe(slug);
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
        ],
      })
      .expect(201);
    expect(created.body.players.map((p: { score: number; winner: boolean }) => [p.score, p.winner])).toEqual([
      [11, true],
      [8, false],
    ]);

    const list = await request(server).get(`/api/plays/kevin?game=${slug}`).expect(200);
    expect(list.body).toHaveLength(1);
    const stats = await request(server).get('/api/plays/kevin/stats').expect(200);
    expect(stats.body[0]).toMatchObject({ slug, plays: 1, totalMinutes: 90 });

    await request(server).delete(`/api/plays/kevin/${created.body.id}`).expect(204);
    const missing = await request(server).delete(`/api/plays/kevin/${created.body.id}?lang=en`).expect(404);
    expect(missing.body.message).toMatch(/^Play not found/);
  });
});
