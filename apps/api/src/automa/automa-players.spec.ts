import { automaPlays, automaSeats } from '@meeple-marshal/shared';
import { automaYml } from '../games/games.schemas.js';
import { GamesService } from '../games/games.service.js';
import { servedDetail } from '../../test/served.js';

describe('automa player count (automa.yml → players)', () => {
  it('tells whether an automa can be played with a player count', () => {
    expect(automaPlays({ players: { max: 1 } }, 1)).toBe(true);
    expect(automaPlays({ players: { max: 1 } }, 2)).toBe(false);
    expect(automaPlays({ players: { min: 2, max: 2 } }, 1)).toBe(false);
    expect(automaPlays({}, 4)).toBe(true);
  });

  it('gives the automa seats in the turn order, per human player count (default 1)', () => {
    expect(automaSeats({}, 1)).toBe(1);
    expect(automaSeats({ seats: 2 }, 3)).toBe(2);
    expect(automaSeats({ seats: { 1: 2, 2: 1 } }, 1)).toBe(2);
    expect(automaSeats({ seats: { 1: 2, 2: 1 } }, 2)).toBe(1);
    expect(automaSeats({ seats: { 1: 2 } }, 3)).toBe(1);
  });

  it('rejects wrong seats', () => {
    const cards = [{ id: 'a', title: 'A', text: 'Do A' }];
    expect(automaYml.safeParse({ name: 'Bot', seats: { 1: 2 }, cards }).success).toBe(true);
    expect(automaYml.safeParse({ name: 'Bot', seats: -1, cards }).success).toBe(false);
    expect(automaYml.safeParse({ name: 'Bot', seats: { solo: 2 }, cards }).success).toBe(false);
  });

  it('parses an optional range and rejects a wrong one', () => {
    const cards = [{ id: 'a', title: 'A', text: 'Do A' }];
    const parsed = automaYml.safeParse({ name: 'Bot', players: { max: 2 }, cards });
    expect(parsed.success && parsed.data.players).toEqual({ max: 2 });
    expect(automaYml.safeParse({ name: 'Bot', players: { max: 0 }, cards }).success).toBe(false);
    expect(automaYml.safeParse({ name: 'Bot', players: { min: 'one' }, cards }).success).toBe(false);
  });

  it('serves the range in the game automas, module automas extending the game keep it', () => {
    const games = new GamesService();
    games.reload();
    const arnak = servedDetail(games, 'lost-ruins-of-arnak-2020', 'fr').automas!;
    expect(arnak.length).toBeGreaterThan(1);
    expect(arnak.every((a) => a.players?.max === 1)).toBe(true);
    const dune = servedDetail(games, 'dune-imperium-2020', 'en').automas!;
    expect(dune).toEqual([{ name: 'House Hagal', players: { max: 2 }, seats: { 1: 2, 2: 1 } }]);
    expect(automaPlays(dune[0], 2)).toBe(true);
    expect(automaPlays(dune[0], 3)).toBe(false);
    // no range: any player count
    const mageKnight = servedDetail(games, 'mage-knight-board-game-2011', 'en').automas!;
    expect(mageKnight[0].players).toBeUndefined();
  });
});
