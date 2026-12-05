import type { AutomaDef } from '@meeple-marshal/shared';
import { dealAutoma } from './automa-deck.js';

/** Card-level `when` (players, expansion, withoutExpansion) and `reshuffle` of a card-deck automa */
describe('dealAutoma — card conditions and reshuffle cards', () => {
  const card = (id: string, extra: Partial<AutomaDef['cards'][number]> = {}) => ({ id, title: id, text: id, ...extra });
  const automa: AutomaDef = {
    name: 'Rival',
    reshuffle: true,
    cards: [
      card('base'),
      card('solo-only', { when: { players: { max: 1 } } }),
      card('duel-only', { when: { players: { min: 2, max: 2 } } }),
      card('duel-reshuffle', { when: { players: { min: 2 } }, reshuffle: true }),
      card('not-with-ix', { when: { withoutExpansion: 'ix' } }),
      card('not-with-any', { when: { withoutExpansion: ['ix', 'immortality'] } }),
      card('with-immortality', { when: { expansion: 'immortality' } }),
      card('own-expansion', { expansion: 'ix' }),
    ],
  };
  const ids = (players: number | undefined, expansions: string[] = []) =>
    dealAutoma(automa, { seed: 1, expansions, players })
      .cards.map((c) => c.id)
      .sort();

  it('deals for 1 player when no player count is given', () => {
    expect(ids(undefined)).toEqual(ids(1));
    expect(ids(undefined)).toContain('solo-only');
    expect(ids(undefined)).not.toContain('duel-only');
    expect(ids(undefined)).not.toContain('duel-reshuffle');
  });

  it('keeps only the cards whose player bounds admit the player count', () => {
    expect(ids(2)).toEqual(['base', 'duel-only', 'duel-reshuffle', 'not-with-any', 'not-with-ix']);
    expect(ids(3)).toEqual(['base', 'duel-reshuffle', 'not-with-any', 'not-with-ix']);
  });

  it('drops a withoutExpansion card as soon as one of its expansions is in play', () => {
    expect(ids(1, ['ix'])).toEqual(['base', 'own-expansion', 'solo-only']);
    expect(ids(1, ['immortality'])).toEqual(['base', 'not-with-ix', 'solo-only', 'with-immortality']);
    expect(ids(1, ['ix', 'immortality'])).toEqual(['base', 'own-expansion', 'solo-only', 'with-immortality']);
  });

  it('flags the reshuffle cards in the dealt deck, and only them', () => {
    const cards = dealAutoma(automa, { seed: 7, expansions: [], players: 2 }).cards;
    expect(cards.filter((c) => c.reshuffle).map((c) => c.id)).toEqual(['duel-reshuffle']);
    expect(cards.filter((c) => c.id !== 'duel-reshuffle').every((c) => !('reshuffle' in c))).toBe(true);
  });

  it('deals the same deck for the same seed, players and expansions', () => {
    const a = dealAutoma(automa, { seed: 42, expansions: ['immortality'], players: 2 });
    const b = dealAutoma(automa, { seed: 42, expansions: ['immortality'], players: 2 });
    expect(a.cards).toEqual(b.cards);
  });
});
