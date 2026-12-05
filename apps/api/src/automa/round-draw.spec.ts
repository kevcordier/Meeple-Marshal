import { type RoundDrawDef, roundDrawDeal, roundDrawReplace, roundDrawResolve } from '@meeple-marshal/shared';
import { parse } from 'yaml';
import { createRng } from '../common/random.js';
import { automaYml } from '../games/games.schemas.js';
import { GamesService } from '../games/games.service.js';
import { translateAutoma } from '../games/translate.js';
import { dealAutoma } from './automa-deck.js';

// Same shape as the `roundDraw` of games/lost-ruins-of-arnak-2020/automa.yml (rival objectives).
const OBJECTIVES = `
name: Rival
cards: [{ id: a, title: A, text: a }]
roundDraw:
  label: Objectives
  count: 3
  counts: [2, 4]
  points: 2
  optional: true
  expansion: my-expansion
  cards:
    - { id: o1, title: One, text: one }
    - { id: o2, title: Two, text: two }
    - { id: o3, title: Three, text: three }
    - { id: o4, title: Four, text: four }
    - { id: o5, title: Five, text: five }
`;

const parseAutoma = (yml: string) => automaYml.safeParse(parse(yml));
const automa = () => {
  const r = parseAutoma(OBJECTIVES);
  if (!r.success) throw r.error;
  return r.data;
};
const def = (): RoundDrawDef => automa().roundDraw!;

describe('automa round draw (rival objectives)', () => {
  it('parses, merging the default count into the sorted counts', () => {
    expect(def()).toMatchObject({ count: 3, counts: [2, 3, 4], points: 2, optional: true });
    const plain = parseAutoma('name: R\ncards: [{ id: a, title: A, text: a }]\nroundDraw: { label: L, count: 1, points: 1, cards: [{ id: x, title: X, text: x }] }');
    expect(plain.success && plain.data.roundDraw).toMatchObject({ counts: [1], optional: false });
  });

  it('rejects counts above the pool size and duplicate ids', () => {
    expect(parseAutoma(OBJECTIVES.replace('counts: [2, 4]', 'counts: [2, 6]')).success).toBe(false);
    expect(parseAutoma(OBJECTIVES.replace('id: o2', 'id: o1')).success).toBe(false);
  });

  it('deals count cards, keeps the rest as the pool, and carries the points over to the next round', () => {
    const d = def();
    const first = roundDrawDeal(d, 3, createRng(1));
    expect(first.round).toBe(1);
    expect(first.dealt).toHaveLength(3);
    expect(first.dealt.every((x) => x.status === 'open')).toBe(true);
    expect([...first.dealt.map((x) => x.id), ...first.pool].sort((a, b) => a.localeCompare(b))).toEqual(['o1', 'o2', 'o3', 'o4', 'o5']);
    const scored = roundDrawResolve(d, first, first.dealt[0].id, 'automa');
    const second = roundDrawDeal(d, 4, createRng(2), scored);
    expect(second).toMatchObject({ round: 2, points: 2 });
    expect(second.dealt).toHaveLength(4);
    expect(second.dealt.every((x) => x.status === 'open')).toBe(true);
  });

  it('scores the automa only for the cards it completes first, and undoes', () => {
    const d = def();
    let s = roundDrawDeal(d, 3, createRng(3));
    const [a, b] = s.dealt.map((x) => x.id);
    s = roundDrawResolve(d, s, a, 'automa');
    s = roundDrawResolve(d, s, b, 'player');
    expect(s.points).toBe(2);
    expect(roundDrawResolve(d, s, a, 'automa')).toBe(s); // same status: unchanged
    s = roundDrawResolve(d, s, a, 'open');
    expect(s.points).toBe(0);
    expect(s.dealt[0].status).toBe('open');
    expect(roundDrawResolve(d, s, 'unknown', 'automa')).toBe(s);
  });

  it('replaces an open card by one of the pool; the replaced card is out for the round', () => {
    const d = def();
    const s = roundDrawDeal(d, 3, createRng(4));
    const out = s.dealt[1].id;
    const r = roundDrawReplace(s, out, createRng(5));
    expect(r.dealt).toHaveLength(3);
    expect(r.dealt.map((x) => x.id)).not.toContain(out);
    expect(r.pool).toHaveLength(1);
    expect(r.pool).not.toContain(out);
    // a done card, or an empty pool: nothing to replace
    const done = roundDrawResolve(d, s, out, 'player');
    expect(roundDrawReplace(done, out, Math.random)).toBe(done);
    const empty = roundDrawReplace(roundDrawReplace(s, s.dealt[0].id, Math.random), s.dealt[2].id, Math.random);
    expect(roundDrawReplace(empty, empty.dealt[0].id, Math.random)).toBe(empty);
  });

  it('is served only with its expansion in play, and translated', () => {
    expect(dealAutoma(automa(), { seed: 1, expansions: [] }).roundDraw).toBeUndefined();
    expect(dealAutoma(automa(), { seed: 1, expansions: ['my-expansion'] }).roundDraw?.cards).toHaveLength(5);
    const warnings: string[] = [];
    const fr = translateAutoma(automa(), { roundDraw: { label: 'Objectifs', cards: { o1: { title: 'Un' }, zz: { title: '?' } } } }, 'fr', warnings);
    expect(fr.roundDraw).toMatchObject({ label: 'Objectifs', count: 3, points: 2 });
    expect(fr.roundDraw?.cards[0]).toEqual({ id: 'o1', title: 'Un', text: 'one' });
    expect(warnings.some((w) => w.includes('zz'))).toBe(true);
  });

  it('serves the Arnak rival objectives with Twisted Paths, also in the temple rivals', () => {
    const games = new GamesService();
    games.reload();
    const twisted = 'lost-ruins-of-arnak-twisted-paths-2025';
    const fr = games.get('lost-ruins-of-arnak-2020', 'fr');
    const draw = fr.automa!.roundDraw!;
    expect(draw).toMatchObject({ label: 'Objectifs du rival', count: 3, counts: [2, 3, 4], points: 2, optional: true, expansion: twisted });
    expect(draw.cards).toHaveLength(5);
    expect(dealAutoma(fr.automa!, { seed: 1, expansions: [] }).roundDraw).toBeUndefined();
    expect(dealAutoma(fr.moduleAutomas.owl, { seed: 1, expansions: [twisted] }).roundDraw?.label).toBe('Objectifs du rival');
  });
});
