import { GamesService } from './games.service.js';
import { servedDetail } from '../../test/served.js';

describe('game translations (Lost Ruins of Arnak)', () => {
  const games = new GamesService();
  games.reload();

  it('overlays i18n/<lang>.yml on the original files', () => {
    const fr = servedDetail(games, 'lost-ruins-of-arnak-2020', 'fr');
    expect(fr.name).toBe('Les Ruines Perdues de Narak');
    expect(fr.locale).toBe('fr');
    expect(fr.locales).toEqual(['en', 'fr']);
    expect(fr.expansions.find((e) => e.id === 'lost-ruins-of-arnak-twisted-paths-2025')?.name).toBe('Sentiers Sinueux');
    expect(fr.setup!.steps[0]).toMatchObject({ id: 'board', title: 'Plateau principal' });
    // Anything that is not text stays as in the original files
    expect(fr.score!.categories.find((c) => c.id === 'idols')).toMatchObject({ multiplier: 3, label: 'Idoles' });
    expect(fr.rulesLocale).toBe('fr');
    expect(fr.rules[0].title).toBe('Aperçu');
  });

  it('translates the game aids of play.yml', () => {
    const en = servedDetail(games, 'lost-ruins-of-arnak-2020');
    const fr = servedDetail(games, 'lost-ruins-of-arnak-2020', 'fr');
    expect(en.play).toMatchObject({ rounds: 5, rotateFirstPlayer: true });
    expect(en.play!.actions.find((a) => a.id === 'dig')).toMatchObject({ title: 'Dig at a site', tag: 'Main' });
    expect(fr.play!.actions.find((a) => a.id === 'dig')).toMatchObject({ title: 'Fouiller un site', tag: 'Principale' });
    // Conditions stay those of the original file
    expect(fr.play!.turn.find((s) => s.id === 'solo-rival')).toMatchObject({ title: 'Le rival', when: { players: { max: 1 } } });
    expect(fr.play!.turn.map((s) => s.id)).toEqual(en.play!.turn.map((s) => s.id));
  });

  it('keeps the original language by default', () => {
    const en = servedDetail(games, 'lost-ruins-of-arnak-2020');
    expect(en.name).toBe('Lost Ruins of Arnak');
    expect(en.rules[0].title).toBe('Overview');
  });
});

describe('game translations (score tiebreak rule)', () => {
  const games = new GamesService();
  games.reload();

  it('translates score.tiebreakRule', () => {
    const slug = 'dune-imperium-uprising-2023';
    expect(servedDetail(games, slug).score!.tiebreakRule).toMatch(/^Tied players compare/);
    expect(servedDetail(games, slug, 'fr').score!.tiebreakRule).toMatch(/^Les joueurs à égalité/);
  });
});
