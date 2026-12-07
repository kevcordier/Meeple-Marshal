import type { AutomaDeck, AutomaDef } from '@meeple-marshal/shared';
import { createRng, sample, shuffle } from '../common/random.js';
import { available, matches } from '../setup/setup.service.js';

export interface DeckOptions {
  seed: number;
  /** Expansions in play: cards of other expansions are left out */
  expansions: string[];
  /**
   * Player count the cards' `when` is checked against (default 1: the Solo tab is a solo context, so a card bounded
   * by `players` stays in the deck only when its bound admits 1 player)
   */
  players?: number;
  /** Card id → difficulty variant id to deal it in, as returned by a previous deal (wins over `counts`) */
  variants?: Record<string, string>;
  /** Difficulty variant id → how many cards to deal in it, picked at random */
  counts?: Record<string, number>;
}

/**
 * Deals a card-deck automa: picks the cards dealt in a harder variant (explicit `variants`, or `counts` random ones per
 * variant, the variant with the fewest cards first), shuffles the deck, leaves out `setAside` cards and spreads the tiebreaker options evenly over it.
 * Variants of expansions not in play are ignored. The same options give back the same deck.
 */
export function dealAutoma(automa: AutomaDef, o: DeckOptions): AutomaDeck {
  const rng = createRng(o.seed);
  const cards = automa.cards.filter((c) => available(c, o.expansions) && matches(c.when, o.players ?? 1, o.expansions));
  const offered = (automa.difficulty?.variants ?? []).filter((v) => available(v, o.expansions));
  const has = (cardId: string, variant: string) => !!cards.find((c) => c.id === cardId)?.variants?.[variant];
  const chosen = new Map<string, string>();
  if (o.variants) {
    for (const [cardId, variant] of Object.entries(o.variants)) {
      if (offered.some((v) => v.id === variant) && has(cardId, variant)) chosen.set(cardId, variant);
    }
  } else {
    // the variant with the fewest cards first, so a broader one does not take the cards it needs
    const eligible = (id: string) => cards.filter((c) => c.variants?.[id]).length;
    for (const v of [...offered].sort((a, b) => eligible(a.id) - eligible(b.id))) {
      const free = cards.filter((c) => c.variants?.[v.id] && !chosen.has(c.id)).map((c) => c.id);
      for (const id of sample(free, Math.min(o.counts?.[v.id] ?? 0, free.length), rng)) chosen.set(id, v.id);
    }
  }
  // the set-aside cards stay unseen: a deal (game start or reshuffle) leaves them out, at least one card is dealt
  const dealt = shuffle(cards, rng).slice(0, Math.max(1, cards.length - (automa.setAside ?? 0)));
  const options = automa.tiebreaker?.options ?? [];
  const tiebreakers = options.length ? shuffle(dealt.map((_, i) => options[i % options.length].label), rng) : [];
  return {
    name: automa.name,
    intro: automa.intro,
    reshuffle: automa.reshuffle ?? true,
    seed: o.seed,
    cards: dealt.map((c, i) => {
      const variant = chosen.get(c.id);
      const version = (variant && c.variants?.[variant]) || c;
      return {
        id: c.id,
        title: version.title,
        text: version.text,
        ...(variant && { variant }),
        ...(tiebreakers.length && { tiebreaker: tiebreakers[i] }),
        ...(c.reshuffle && { reshuffle: true }),
      };
    }),
    ...(automa.flipDeck && { flipDeck: automa.flipDeck }),
    ...(automa.difficulty &&
      offered.length && {
        difficulty: {
          label: automa.difficulty.label,
          variants: offered.map((v) => ({ ...v, max: cards.filter((c) => c.variants?.[v.id]).length })),
          cards: cards.filter((c) => offered.some((v) => c.variants?.[v.id])).length,
        },
      }),
    variants: Object.fromEntries(cards.flatMap((c) => (chosen.has(c.id) ? [[c.id, chosen.get(c.id)!] as const] : []))),
    ...(automa.tiebreaker && { tiebreaker: automa.tiebreaker.label }),
    ...(automa.roundDraw && available(automa.roundDraw, o.expansions) && { roundDraw: automa.roundDraw }),
    // reaction table: the reactions of the cards the human can play with these players and expansions
    ...(automa.reactions && {
      reactions: automa.reactions.filter((r) => available(r, o.expansions) && matches(r.when, o.players ?? 1, o.expansions)),
      dice: automa.dice ?? [],
      ...(automa.prompt && { prompt: automa.prompt }),
      ...(automa.optionPrompt && { optionPrompt: automa.optionPrompt }),
    }),
  };
}
