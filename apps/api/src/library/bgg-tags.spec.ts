import { TAGS } from '@meeple-marshal/shared';
import { BGG_TAGS, tagsFromBgg } from './bgg-tags.js';

describe('tagsFromBgg', () => {
  it('maps BGG categories, mechanics and families to app tags, ignoring case and unknown names', () => {
    expect(
      tagsFromBgg(['Science Fiction', 'Cooperative Game', 'Theme: Art', 'Open Drafting', 'Closed Drafting', ' DICE ']),
    ).toEqual(['sci-fi', 'cooperative', 'drafting', 'dice']);
  });

  it('only yields tags of the app vocabulary', () => {
    const vocabulary = new Set<string>(TAGS);
    expect(Object.values(BGG_TAGS).filter((t) => !vocabulary.has(t))).toEqual([]);
  });
});
