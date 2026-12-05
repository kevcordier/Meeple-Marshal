import { upgradeCriteria, type Library, type LibraryItem } from '@meeple-marshal/shared';
import type { LibraryService } from '../library/library.service.js';
import { eligible, PickerService, pickOptions } from './picker.service.js';

const setCollection = { id: 2004, name: 'Set Collection' };
const drafting = { id: 2041, name: 'Open Drafting' };

const game = (o: Partial<LibraryItem>): LibraryItem => ({ kind: 'game', name: 'x', ...o });

describe('eligible', () => {
  it('keeps every game when no criterion is set, never an expansion', () => {
    expect(eligible(game({}))).toBe(true);
    expect(eligible(game({}), {})).toBe(true);
    expect(eligible(game({ kind: 'expansion' }))).toBe(false);
  });

  it('filters on the number of players', () => {
    expect(eligible(game({ minPlayers: 2, maxPlayers: 4 }), { players: 3 })).toBe(true);
    expect(eligible(game({ minPlayers: 2, maxPlayers: 4 }), { players: 5 })).toBe(false);
    expect(eligible(game({ minPlayers: 2, maxPlayers: 4 }), { players: 1 })).toBe(false);
    expect(eligible(game({}), { players: 7 })).toBe(true);
  });

  it('filters on the playing time bounds', () => {
    const g = game({ playingTime: 60 });
    expect(eligible(g, { minTime: 30, maxTime: 60 })).toBe(true);
    expect(eligible(g, { minTime: 90 })).toBe(false);
    expect(eligible(g, { maxTime: 45 })).toBe(false);
    expect(eligible(game({}), { minTime: 90, maxTime: 30 })).toBe(true);
  });

  it('filters on the complexity bounds (light < medium < hard), keeping games of unknown complexity', () => {
    const g = game({ weight: 'medium' });
    expect(eligible(g, { minWeight: 'medium', maxWeight: 'medium' })).toBe(true);
    expect(eligible(g, { minWeight: 'light', maxWeight: 'hard' })).toBe(true);
    expect(eligible(g, { minWeight: 'hard' })).toBe(false);
    expect(eligible(g, { maxWeight: 'light' })).toBe(false);
    expect(eligible(game({}), { minWeight: 'hard' })).toBe(true);
  });

  it('filters on tags and mechanic ids, the game having all of them', () => {
    const g = game({ tags: ['abstract', 'drafting'], mechanics: [setCollection, drafting] });
    expect(eligible(g, { tags: ['drafting'], mechanicIds: [drafting.id] })).toBe(true);
    expect(eligible(g, { tags: ['abstract', 'drafting'], mechanicIds: [setCollection.id, drafting.id] })).toBe(true);
    expect(eligible(g, { tags: ['abstract', 'cooperative'] })).toBe(false);
    expect(eligible(g, { mechanicIds: [drafting.id, 999] })).toBe(false);
    expect(eligible(g, { tags: [], mechanicIds: [] })).toBe(true);
    expect(eligible(game({}), { tags: ['abstract'] })).toBe(false);
    expect(eligible(game({}), { mechanicIds: [setCollection.id] })).toBe(false);
  });
});

describe('upgradeCriteria', () => {
  it('turns the saved single tag and mechanic into lists', () => {
    expect(upgradeCriteria({ players: 2, tag: 'abstract', mechanicId: 7 } as never)).toEqual({
      players: 2,
      tags: ['abstract'],
      mechanicIds: [7],
    });
    expect(upgradeCriteria({ tags: ['a'] })).toEqual({ tags: ['a'] });
  });
});

describe('PickerService.pick', () => {
  const items = [
    game({ name: 'Azul', weight: 'light', tags: ['abstract'], mechanics: [setCollection] }),
    game({ name: 'Brass', weight: 'hard', tags: ['economic'], mechanics: [drafting, setCollection] }),
    game({ name: 'Ext', kind: 'expansion', tags: ['abstract'] }),
  ];
  const library = { get: async () => ({ username: 'k', items, ownedExpansions: {} }) as Library };
  const picker = new PickerService(library as unknown as LibraryService);

  it('draws one game among those matching every criterion', async () => {
    const res = await picker.pick({ username: 'k', tags: ['abstract'], maxWeight: 'medium', seed: 1 });
    expect(res.candidates).toBe(1);
    expect(res.picks.map((p) => p.name)).toEqual(['Azul']);
  });

  it('returns no pick when nothing matches', async () => {
    const res = await picker.pick({ username: 'k', tags: ['horror'], seed: 1 });
    expect(res).toEqual({ candidates: 0, picks: [] });
  });
});

describe('pickOptions', () => {
  it('lists the distinct tags (by id) and mechanics (by name) of games only', () => {
    const items = [
      game({ tags: ['puzzle', 'abstract'], mechanics: [setCollection, drafting] }),
      game({ tags: ['abstract'], mechanics: [setCollection] }),
      game({ kind: 'expansion', tags: ['expansion-only'] }),
    ];
    expect(pickOptions(items, 'en')).toEqual({ tags: ['abstract', 'puzzle'], mechanics: [drafting, setCollection] });
  });
});
