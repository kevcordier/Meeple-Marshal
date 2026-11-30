import { splitSections } from './markdown.js';

describe('splitSections', () => {
  it('crée une section par titre et ignore les # dans les blocs de code', () => {
    const md = '# Tour\nintro\n## Déplacement\n```\n# pas un titre\n```\n## Déplacement\nbis';
    const s = splitSections('02-tour', md);
    expect(s.map((x) => x.id)).toEqual(['02-tour--tour', '02-tour--deplacement', '02-tour--deplacement-2']);
    expect(s[1].markdown).toContain('# pas un titre');
    expect(s[1].level).toBe(2);
  });
});
