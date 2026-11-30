import type { LibraryItem } from '@ubc/shared';
import { eligible } from './picker.service.js';

const game = (o: Partial<LibraryItem>): LibraryItem => ({ kind: 'game', source: 'bgg', name: 'x', ...o });

describe('eligible', () => {
  it('filtre sur le nombre de joueurs et la durée', () => {
    expect(eligible(game({ minPlayers: 2, maxPlayers: 4, playingTime: 45 }), 3, 60)).toBe(true);
    expect(eligible(game({ minPlayers: 2, maxPlayers: 4 }), 5)).toBe(false);
    expect(eligible(game({ playingTime: 90 }), 2, 60)).toBe(false);
    expect(eligible(game({ kind: 'expansion' }), 2)).toBe(false);
    expect(eligible(game({}), 2, 30)).toBe(true);
  });
});
