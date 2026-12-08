/**
 * BGG classification names (categories, mechanics, families) that match a tag of the app vocabulary (`TAGS` in
 * `@meeple-marshal/shared`). Names are compared lowercased; a BGG name missing from this table brings no tag.
 */
export const BGG_TAGS: Record<string, string> = {
  // Categories
  'abstract strategy': 'abstract',
  adventure: 'adventure',
  animals: 'animals',
  bluffing: 'bluffing',
  'card game': 'card-game',
  deduction: 'deduction',
  dice: 'dice',
  economic: 'economic',
  exploration: 'exploration',
  fantasy: 'fantasy',
  horror: 'horror',
  mythology: 'mythology',
  negotiation: 'negotiation',
  'party game': 'party',
  puzzle: 'puzzle',
  racing: 'racing',
  'action / dexterity': 'dexterity',
  flicking: 'dexterity',
  'science fiction': 'sci-fi',
  wargame: 'wargame',
  ancient: 'historical',
  'american west': 'historical',
  'civil war': 'historical',
  'world war i': 'historical',
  'world war ii': 'historical',
  medieval: 'historical',
  renaissance: 'historical',
  napoleonic: 'historical',
  'industry / manufacturing': 'economic',
  "children's game": 'family',
  // Mechanics
  'worker placement': 'worker-placement',
  'deck, bag, and pool building': 'deck-building',
  'area majority / influence': 'area-control',
  'set collection': 'set-collection',
  'tile placement': 'tile-placement',
  'cooperative game': 'cooperative',
  'solo / solitaire game': 'solo',
  'open drafting': 'drafting',
  'closed drafting': 'drafting',
  'dice rolling': 'dice',
  'push your luck': 'push-your-luck',
  'hand management': 'hand-management',
  'network and route building': 'route-building',
  'legacy game': 'legacy',
  'scenario / mission / campaign game': 'campaign',
  'hidden roles': 'hidden-roles',
  trading: 'trading',
  'trick-taking': 'trick-taking',
  'real-time': 'real-time',
  'engine building': 'engine-building',
  // Families
  'mechanism: roll-and-write': 'roll-and-write',
  'mechanism: engine building': 'engine-building',
  'mechanism: tableau building': 'engine-building',
  'theme: animals': 'animals',
  'theme: mythology': 'mythology',
};

/** Tag ids matching BGG classification names, without duplicates, in first-seen order */
export function tagsFromBgg(names: readonly string[]): string[] {
  const tags = new Set<string>();
  for (const name of names) {
    const tag = BGG_TAGS[name.trim().toLowerCase()];
    if (tag) tags.add(tag);
  }
  return [...tags];
}
