import type { ScoreDef } from '@meeple-marshal/shared';
import { categoryPoints, computeScores } from './scoring.service.js';

const def: ScoreDef = {
  categories: [
    { id: 'livraisons', label: 'Livraisons', multiplier: 3 },
    { id: 'pieces', label: 'Pièces', table: { '0': 0, '5': 1, '10': 3 } },
    { id: 'amendes', label: 'Amendes', multiplier: -1, expansion: 'contrebande' },
  ],
  tiebreakers: ['pieces'],
};

describe('scoring', () => {
  it('applique barèmes et multiplicateurs', () => {
    expect(categoryPoints(def.categories[1], 7)).toBe(1);
    expect(categoryPoints(def.categories[1], 12)).toBe(3);
    expect(categoryPoints(def.categories[0], 4)).toBe(12);
  });

  it("ignore les catégories d'extensions non jouées", () => {
    const r = computeScores(def, { players: [{ name: 'A', values: { livraisons: 1, amendes: 5 } }] });
    expect(r.players[0].breakdown).toEqual({ livraisons: 3, pieces: 0 });
  });

  it('départage puis gère les égalités parfaites', () => {
    const r = computeScores(def, {
      players: [
        { name: 'A', values: { livraisons: 2, pieces: 6 } }, // 6 + 1 = 7
        { name: 'B', values: { livraisons: 2, pieces: 9 } }, // 7, more coins
        { name: 'C', values: { livraisons: 2, pieces: 6 } }, // 7, perfect tie with A
      ],
    });
    expect(r.players.map((p) => [p.name, p.rank])).toEqual([['B', 1], ['A', 2], ['C', 2]]);
  });
});
