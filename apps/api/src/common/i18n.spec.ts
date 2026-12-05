import { negotiateLocale } from '@meeple-marshal/shared';
import { translate } from './i18n.js';

describe('negotiateLocale', () => {
  it('lit Accept-Language en respectant les poids', () => {
    expect(negotiateLocale('de-DE,de;q=0.9,en;q=0.8')).toBe('de');
    expect(negotiateLocale('it-IT,it;q=0.9,es;q=0.5,en;q=0.7')).toBe('en');
    expect(negotiateLocale('ES')).toBe('es');
  });

  it('falls back to English', () => {
    expect(negotiateLocale(undefined)).toBe('en');
    expect(negotiateLocale('ja,zh;q=0.5')).toBe('en');
  });
});

describe('translate', () => {
  it('remplace les paramètres', () => {
    expect(translate('en', 'playerCount', { game: 'Azul', min: 2, max: 4 })).toBe('Azul plays with 2 to 4 players');
  });
});
