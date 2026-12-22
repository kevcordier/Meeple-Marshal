import { COMPLEXITIES, GAME_RELATION_TYPES, LOCALES, parseReleased } from '@meeple-marshal/shared';
import { z } from 'zod';

const range = z.object({ min: z.number().int().nonnegative(), max: z.number().int().positive() });
const id = z.string().regex(/^[a-z0-9-]+$/, 'id en kebab-case attendu');
/** Optional list of names (people, companies); defaults to an empty list. */
const names = z
  .array(z.string().min(1))
  .nullish()
  .transform((x) => x ?? []);
/** "YYYY" | "YYYY-MM" | "YYYY-MM-DD"; a bare YAML year (2020) is accepted too. */
const released = z
  .union([z.int().min(1000).max(9999).transform(String), z.string()])
  .refine((v) => parseReleased(v) !== undefined, 'expected a valid date "YYYY", "YYYY-MM" or "YYYY-MM-DD"');

/** Game slug (folder name): English name in kebab-case + first release year, e.g. `lost-ruins-of-arnak-2020`. */
export const GAME_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*-(\d{4})$/;

/** Why a game folder name breaks the slug convention, or undefined when it is valid. */
export function gameSlugError(slug: string, released: string | null | undefined): string | undefined {
  const m = GAME_SLUG.exec(slug);
  if (!m) return `slug "${slug}" must be <english-name>-<release-year> in kebab-case (e.g. lost-ruins-of-arnak-2020)`;
  if (!released) return `game.yml: "released" is required (its year must match the slug "${slug}")`;
  const year = parseReleased(released)?.year;
  if (year !== Number(m[1])) return `slug "${slug}" ends with ${m[1]} but game.yml "released" is ${released}`;
  return undefined;
}

/** Absolute http(s) URL (rejects other schemes such as `javascript:`, since the value ends up in an href) */
const webUrl = z.url({ protocol: /^https?$/ });

export const gameYml = z.object({
  name: z.string(),
  /** Language the game files are written in */
  lang: z.enum(LOCALES).default('en'),
  bggId: z.number().int().nullish(),
  players: range,
  duration: range,
  age: z.number().int().nullish(),
  solo: z.boolean().default(false),
  melodiceUrl: z.url().nullish(),
  /** Official website (absolute URL); absent or null = hidden */
  website: webUrl.nullish(),
  /** light | medium | hard; absent or null = hidden */
  complexity: z.enum(COMPLEXITIES).nullish(),
  description: z.string().nullish(),
  released: released.nullish(),
  designers: names,
  developers: names,
  artists: names,
  publishers: names,
  /** Genre / mechanics / theme ids; labels live in the web i18n vocabulary (`tags.<id>`) */
  tags: z
    .array(id)
    .nullish()
    .transform((x) => [...new Set(x ?? [])]),
  /**
   * `slug`: game id of the expansion's own `games` row (`<bgg-name>-<year>`), referenced by the content conditions;
   * `players`: counts it allows, widening the game's `players` when selected
   */
  expansions: z
    .array(z.object({ slug: id, name: z.string(), bggId: z.number().int().nullish(), players: range.nullish() }))
    .nullish()
    .transform((x) => x ?? []),
  /** Re-edition of this game folder: its files are inherited, the re-edition's own files override them */
  reprintOf: id.nullish(),
  /** Declared expansions that ship in this box: always in play, their conditions are resolved at load time */
  includedExpansions: z
    .array(id)
    .nullish()
    .transform((x) => x ?? []),
  /**
   * Games this one derives from: it is a `type` (sequel, reimplementation, standalone) of the game with this `slug`
   * (game id of any `games` row) or `bggId`. A game not in the database yet is skipped until the next seed.
   */
  relations: z
    .array(
      z
        .object({ type: z.enum(GAME_RELATION_TYPES), slug: id.nullish(), bggId: z.number().int().positive().nullish() })
        .refine((r) => !!r.slug || !!r.bggId, 'a relation needs a "slug" or a "bggId"'),
    )
    .nullish()
    .transform((x) => (x ?? []).map((r) => ({ type: r.type, slug: r.slug ?? undefined, bggId: r.bggId ?? undefined }))),
});

const condition = z.object({
  players: range.partial().optional(),
  /** One expansion slug, or a non-empty list meaning "any of these expansions is in play" */
  expansion: z.union([id, z.array(id).min(1)]).optional(),
  /** One expansion slug, or a non-empty list: the condition holds only when none of them is in play */
  withoutExpansion: z.union([id, z.array(id).min(1)]).optional(),
  /** Previous step id → accepted item ids */
  picked: z.record(id, z.array(id).min(1)).optional(),
  /** Previous step id → bounds on the number of items it drew */
  pickCount: z.record(id, range.partial()).optional(),
});

/** `when:` of an automa card: a condition without `picked` (the deck does not depend on setup draws), rejected if set */
const cardCondition = condition.extend({
  picked: z.undefined({ error: 'automa cards cannot use `picked` (the deck does not depend on setup draws)' }).optional(),
  pickCount: z.undefined({ error: 'automa cards cannot use `pickCount` (the deck does not depend on setup draws)' }).optional(),
});

const poolItem = z.object({
  id,
  name: z.string(),
  expansion: id.optional(),
  description: z.string().optional(),
  tags: z.array(id).optional(),
  difficulty: z.number().optional(),
  levels: z.array(z.number()).min(1).optional(),
});

const setupFilter = z
  .object({ id, pool: z.string(), label: z.string(), options: z.array(z.object({ id, label: z.string() })).min(1) })
  .refine((f) => new Set(f.options.map((o) => o.id)).size === f.options.length, 'filter option ids must be distinct');

const step = z.object({
  id,
  title: z.string(),
  text: z.string(),
  when: condition.optional(),
  choose: z
    .object({
      pool: z.string(),
      count: z.number().int().positive().optional(),
      perPlayer: z.number().int().positive().optional(),
      maxPerPlayer: z.number().int().positive().optional(),
    })
    .refine(
      (c) => c.maxPerPlayer === undefined || (c.perPlayer !== undefined && c.maxPerPlayer >= c.perPlayer),
      'maxPerPlayer needs perPlayer and must not be below it',
    )
    .optional(),
});

export const setupYml = z.object({
  pools: z.record(z.string(), z.array(poolItem)).nullish().transform((x) => x ?? {}),
  steps: z.array(step),
  filters: z
    .array(setupFilter)
    .optional()
    .refine((fs) => !fs || new Set(fs.map((f) => f.id)).size === fs.length, 'filter ids must be distinct'),
});

/** `modules/<id>/setup.yml`: steps grafted onto the setup when the module is drawn. */
export const moduleSetupYml = z.object({
  steps: z.array(step.extend({ after: id.optional() })).nullish().transform((x) => x ?? []),
});

/** One field of the round calculator (`score.yml` → `rounds.calculator`), see `RoundField` in @meeple-marshal/shared. */
const roundFieldBase = z.object({ id, label: z.string(), hint: z.string().optional() });
const roundField = z.discriminatedUnion('type', [
  roundFieldBase.extend({
    type: z.literal('pick'),
    values: z
      .array(z.number())
      .min(1)
      .refine((v) => new Set(v).size === v.length, 'values must be distinct'),
    unique: z.boolean().default(false),
  }),
  roundFieldBase.extend({ type: z.literal('number') }),
  roundFieldBase.extend({ type: z.literal('multiplier'), factor: z.number(), appliesTo: z.array(id).min(1) }),
  roundFieldBase.extend({
    type: z.literal('bonus'),
    points: z.number(),
    autoWhen: z.object({ field: id, count: z.int().positive() }).optional(),
  }),
  roundFieldBase.extend({ type: z.literal('zero') }),
]);

const scoreCategory = z.object({
  id,
  label: z.string(),
  multiplier: z.number().optional(),
  table: z.record(z.string(), z.number()).optional(),
  hint: z.string().optional(),
  expansion: id.optional(),
});

/**
 * Cross-references of `rounds`: unique field ids, `appliesTo` / `autoWhen.field` pointing to fields that hold points
 * (pick / number, pick only for `autoWhen`), a target `category` that takes the total as is, and alternative
 * `targets` that need a `target` and differ from it and from each other.
 */
function checkRounds(
  score: {
    categories: z.infer<typeof scoreCategory>[];
    rounds?: { target?: number; targets?: number[]; category?: string; calculator?: z.infer<typeof roundField>[] };
  },
  ctx: z.RefinementCtx,
) {
  const { rounds } = score;
  if (!rounds) return;
  const issue = (message: string, path: (string | number)[]) => ctx.addIssue({ code: 'custom', message, path: ['rounds', ...path] });

  const categoryId = rounds.category ?? score.categories[0]?.id;
  const category = score.categories.find((c) => c.id === categoryId);
  if (!category) issue(categoryId ? `unknown score category "${categoryId}"` : 'rounds needs a score category', ['category']);
  else if (category.table || (category.multiplier ?? 1) !== 1) {
    issue(`category "${category.id}" must take the total as is (no multiplier nor table)`, ['category']);
  }

  if (rounds.targets) {
    if (rounds.target === undefined) issue('targets needs a target (the default one)', ['targets']);
    rounds.targets.forEach((t, i) => {
      if (t === rounds.target || rounds.targets!.indexOf(t) !== i) issue(`duplicate target ${t}`, ['targets', i]);
    });
  }

  const fields = rounds.calculator ?? [];
  const byId = new Map<string, (typeof fields)[number]>();
  fields.forEach((f, i) => {
    if (byId.has(f.id)) issue(`duplicate field id "${f.id}"`, ['calculator', i, 'id']);
    byId.set(f.id, f);
  });
  fields.forEach((f, i) => {
    if (f.type === 'multiplier') {
      f.appliesTo.forEach((ref, j) => {
        const target = byId.get(ref)?.type;
        if (target !== 'pick' && target !== 'number') {
          issue(`"${f.id}" applies to "${ref}", which is not a pick or number field`, ['calculator', i, 'appliesTo', j]);
        }
      });
    }
    if (f.type === 'bonus' && f.autoWhen && byId.get(f.autoWhen.field)?.type !== 'pick') {
      issue(`"${f.id}" depends on "${f.autoWhen.field}", which is not a pick field`, ['calculator', i, 'autoWhen', 'field']);
    }
  });
}

export const scoreYml = z
  .object({
    categories: z.array(scoreCategory),
    tiebreakers: z.array(z.string()).nullish().transform((x) => x ?? []),
    tiebreakRule: z.string().optional(),
    lowestWins: z.boolean().default(false),
    /** Live round scoring shown on the Play page */
    rounds: z
      .object({
        target: z.number().positive().optional(),
        targets: z.array(z.number().positive()).min(1).optional(),
        category: id.optional(),
        calculator: z.array(roundField).min(1).optional(),
      })
      .optional(),
  })
  .superRefine(checkRounds)
  .transform((s) => ({
    ...s,
    // default target category: the first one (checked above)
    rounds: s.rounds && { ...s.rounds, category: s.rounds.category ?? s.categories[0].id },
  }));

/** `automa.yml` → `flipDeck`: simulated deck of colored cards (see `FlipDeckDef` in @meeple-marshal/shared). */
const flipDeck = z
  .object({
    colors: z.array(z.object({ id, label: z.string(), text: z.string().optional() })).min(1),
    deck: z.record(id, z.int().nonnegative()),
    flip: z.int().positive(),
    extraPerCounter: z.boolean().default(false),
    counters: z.object({ label: z.string(), start: z.int().nonnegative().default(0) }).optional(),
    reshuffle: z.boolean().default(true),
    onEmpty: z.enum(['end-round', 'repeat']).default('end-round'),
    addCard: z.string().optional(),
    addCounter: z.string().optional(),
    emptyDeck: z.string(),
  })
  .superRefine((d, ctx) => {
    const ids = new Set<string>();
    d.colors.forEach((c, i) => {
      if (ids.has(c.id)) ctx.addIssue({ code: 'custom', message: `duplicate color id "${c.id}"`, path: ['colors', i, 'id'] });
      ids.add(c.id);
    });
    for (const color of Object.keys(d.deck)) {
      if (!ids.has(color)) ctx.addIssue({ code: 'custom', message: `unknown color "${color}"`, path: ['deck', color] });
    }
  });

/** `automa.yml` → `dice`: dice of a reaction-table automa; faces are ids (numbers allowed), a face may repeat. */
const automaDie = z
  .object({
    id,
    name: z.string(),
    faces: z.array(z.union([z.string(), z.number()]).transform(String)).min(1),
    labels: z.record(z.string(), z.string()).optional(),
  })
  .superRefine((d, ctx) => {
    for (const face of Object.keys(d.labels ?? {})) {
      if (!d.faces.includes(face)) ctx.addIssue({ code: 'custom', message: `label of unknown face "${face}"`, path: ['labels', face] });
    }
  });

const dieIds = z.array(id).min(1).optional();

/** `automa.yml` → `reactions`: what the automa does after the human played this card. */
const automaReaction = z
  .object({
    id,
    title: z.string(),
    text: z.string().optional(),
    dice: dieIds,
    options: z.array(z.object({ id, label: z.string(), text: z.string().optional(), dice: dieIds })).optional(),
    expansion: id.optional(),
    when: cardCondition.optional(),
  })
  .superRefine((r, ctx) => {
    if ((r.text === undefined) === (r.options === undefined)) {
      ctx.addIssue({ code: 'custom', message: `reaction "${r.id}" needs either a text or options` });
    }
    if (r.options && r.options.length < 2) ctx.addIssue({ code: 'custom', message: `reaction "${r.id}" needs at least 2 options`, path: ['options'] });
    if (r.options && r.dice) ctx.addIssue({ code: 'custom', message: `reaction "${r.id}": put the dice on its options`, path: ['dice'] });
    const ids = r.options?.map((o) => o.id) ?? [];
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: `reaction "${r.id}": duplicate option id`, path: ['options'] });
  });

export const automaYml = z
  .object({
    name: z.string(),
    intro: z.string().optional(),
    /** Human player counts the automa is played with (absent: any count) */
    players: range.partial().optional(),
    /** Seats it takes in the turn order: one number, or per human player count (`{ 1: 2, 2: 1 }`) */
    seats: z.union([z.int().nonnegative(), z.record(z.string().regex(/^\d+$/), z.int().nonnegative())]).optional(),
    reshuffle: z.boolean().default(true),
    /** Cards set aside unseen at every shuffle, the game's start included */
    setAside: z.int().nonnegative().default(0),
    cards: z
      .array(
        z.object({
          id,
          title: z.string(),
          text: z.string(),
          expansion: id.optional(),
          /** In the deck only when this holds (player count, expansions in play or absent) */
          when: cardCondition.optional(),
          /** Drawing this card reshuffles the whole deck (this card included) before the next draw */
          reshuffle: z.boolean().optional(),
          /** Harder versions, by difficulty variant id */
          variants: z.record(id, z.object({ title: z.string().optional(), text: z.string() })).optional(),
        }),
      )
      .nullish()
      .transform((x) => x ?? []),
    difficulty: z
      .object({
        label: z.string(),
        variants: z
          .array(
            z.object({
              id,
              label: z.string(),
              tag: z.string().optional(),
              color: z.string().optional(),
              points: z.number().positive().default(1),
              expansion: id.optional(),
            }),
          )
          .min(1),
      })
      .optional(),
    /** Cards dealt at each new round (rival objectives) */
    roundDraw: z
      .object({
        label: z.string(),
        intro: z.string().optional(),
        count: z.int().positive(),
        counts: z.array(z.int().positive()).optional(),
        points: z.number().nonnegative(),
        optional: z.boolean().default(false),
        expansion: id.optional(),
        cards: z.array(z.object({ id, title: z.string(), text: z.string() })).min(1),
      })
      .superRefine((d, ctx) => {
        const ids = d.cards.map((c) => c.id);
        if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: 'duplicate roundDraw card id', path: ['cards'] });
        for (const n of [d.count, ...(d.counts ?? [])]) {
          if (n > d.cards.length) ctx.addIssue({ code: 'custom', message: `roundDraw count ${n} is more than its ${d.cards.length} cards`, path: ['counts'] });
        }
      })
      .transform((d) => ({ ...d, counts: [...new Set([d.count, ...(d.counts ?? [])])].sort((a, b) => a - b) }))
      .optional(),
    /** Module automa only: the game's own automa (cards, difficulty, tiebreaker) plus the cards of this file */
    extendsGame: z.boolean().default(false),
    tiebreaker: z
      .object({ label: z.string(), options: z.array(z.object({ id, label: z.string() })).min(2) })
      .optional(),
    flipDeck: flipDeck.optional(),
    /** Offered only with this expansion in play */
    expansion: id.optional(),
    /** Reaction-table automa: one reaction per card the human can play */
    reactions: z.array(automaReaction).min(1).optional(),
    dice: z.array(automaDie).min(1).optional(),
    /** Reaction table: replaces "Which card did you play?" */
    prompt: z.string().optional(),
    /** Reaction table: replaces "What did you do with the {card}?" (`{card}` = the picked reaction's title) */
    optionPrompt: z.string().optional(),
  })
  .refine((a) => a.cards.length > 0 || a.flipDeck || a.reactions, 'automa.yml needs cards, a flipDeck or reactions')
  .refine((a) => !a.setAside || a.setAside < a.cards.length, 'automa.yml: setAside must leave at least one card')
  .superRefine((a, ctx) => {
    const ids = new Set<string>();
    a.cards.forEach((c, i) => {
      if (ids.has(c.id)) ctx.addIssue({ code: 'custom', message: `duplicate card id "${c.id}"`, path: ['cards', i, 'id'] });
      ids.add(c.id);
    });
    const variants = new Set<string>();
    a.difficulty?.variants.forEach((v, i) => {
      if (variants.has(v.id)) ctx.addIssue({ code: 'custom', message: `duplicate variant id "${v.id}"`, path: ['difficulty', 'variants', i, 'id'] });
      variants.add(v.id);
    });
    a.cards.forEach((c, i) => {
      for (const v of Object.keys(c.variants ?? {})) {
        if (!variants.has(v)) ctx.addIssue({ code: 'custom', message: `unknown difficulty variant "${v}"`, path: ['cards', i, 'variants', v] });
      }
    });
    if (a.difficulty && !a.extendsGame && !a.cards.some((c) => c.variants)) {
      ctx.addIssue({ code: 'custom', message: '`difficulty` needs cards with variants', path: ['difficulty'] });
    }
    if (a.extendsGame && (a.difficulty || a.tiebreaker || a.flipDeck || a.roundDraw)) {
      ctx.addIssue({ code: 'custom', message: '`extendsGame` takes difficulty and tiebreaker from the game automa', path: ['extendsGame'] });
    }
    if (a.reactions && (a.cards.length || a.flipDeck || a.difficulty || a.tiebreaker || a.roundDraw || a.setAside || a.extendsGame)) {
      ctx.addIssue({ code: 'custom', message: '`reactions` cannot be combined with cards, flipDeck, difficulty, tiebreaker, roundDraw, setAside or extendsGame', path: ['reactions'] });
    }
    if (a.dice && !a.reactions) ctx.addIssue({ code: 'custom', message: '`dice` are only rolled by `reactions`', path: ['dice'] });
    for (const key of ['prompt', 'optionPrompt'] as const) {
      if (a[key] !== undefined && !a.reactions) ctx.addIssue({ code: 'custom', message: `\`${key}\` is only used by \`reactions\``, path: [key] });
    }
    const dice = new Set<string>();
    a.dice?.forEach((d, i) => {
      if (dice.has(d.id)) ctx.addIssue({ code: 'custom', message: `duplicate die id "${d.id}"`, path: ['dice', i, 'id'] });
      dice.add(d.id);
    });
    const reactions = new Set<string>();
    a.reactions?.forEach((r, i) => {
      if (reactions.has(r.id)) ctx.addIssue({ code: 'custom', message: `duplicate reaction id "${r.id}"`, path: ['reactions', i, 'id'] });
      reactions.add(r.id);
      for (const die of [...(r.dice ?? []), ...(r.options ?? []).flatMap((o) => o.dice ?? [])]) {
        if (!dice.has(die)) ctx.addIssue({ code: 'custom', message: `reaction "${r.id}": unknown die "${die}"`, path: ['reactions', i] });
      }
    });
    const options = a.tiebreaker?.options.map((o) => o.id) ?? [];
    if (new Set(options).size !== options.length) {
      ctx.addIssue({ code: 'custom', message: 'duplicate tiebreaker option id', path: ['tiebreaker', 'options'] });
    }
  })
  // a harder version keeps the card's title unless it has its own
  .transform((a) => ({
    ...a,
    cards: a.cards.map(({ variants, ...c }) => ({
      ...c,
      ...(variants && {
        variants: Object.fromEntries(Object.entries(variants).map(([v, x]) => [v, { title: x.title ?? c.title, text: x.text }])),
      }),
    })),
  }));

/** `play.yml`: play aids shown during the game. */
export const playYml = z.object({
  rounds: z.number().int().positive().optional(),
  rotateFirstPlayer: z.boolean().default(false),
  turn: z
    .array(z.object({ id, title: z.string(), text: z.string(), when: condition.optional() }))
    .nullish()
    .transform((x) => x ?? []),
  actions: z
    .array(z.object({ id, title: z.string(), text: z.string(), tag: z.string().optional(), when: condition.optional() }))
    .nullish()
    .transform((x) => x ?? []),
});

const texts = <T extends z.ZodRawShape>(shape: T) => z.record(z.string(), z.object(shape).partial());

/** Translated texts of an automa (`automa:` in `i18n/<lang>.yml` or `modules/<id>/i18n/<lang>.yml`). */
const automaTexts = z
  .object({
    name: z.string(),
    intro: z.string(),
    prompt: z.string(),
    optionPrompt: z.string(),
    cards: texts({
      title: z.string(),
      text: z.string(),
      variants: z.record(z.string(), z.object({ title: z.string(), text: z.string() }).partial()),
    }),
    /** label, and variant id → { label, tag } */
    difficulty: z
      .object({ label: z.string(), variants: texts({ label: z.string(), tag: z.string() }) })
      .partial(),
    roundDraw: z.object({ label: z.string(), intro: z.string(), cards: texts({ title: z.string(), text: z.string() }) }).partial(),
    /** label, and option id → label */
    tiebreaker: z.object({ label: z.string(), options: z.record(z.string(), z.string()) }).partial(),
    /** die id → { name, labels: face → label } */
    dice: texts({ name: z.string(), labels: z.record(z.string(), z.string()) }),
    /** reaction id → { title, text, options: option id → { label, text } } */
    reactions: texts({
      title: z.string(),
      text: z.string(),
      options: z.record(z.string(), z.object({ label: z.string(), text: z.string() }).partial()),
    }),
    flipDeck: z
      .object({
        /** color id → label, or { label, text } */
        colors: z.record(z.string(), z.union([z.string(), z.object({ label: z.string(), text: z.string() }).partial()])),
        counters: z.string(),
        addCard: z.string(),
        addCounter: z.string(),
        emptyDeck: z.string(),
      })
      .partial(),
  })
  .partial();

export type AutomaTexts = z.infer<typeof automaTexts>;

/**
 * `i18n/<lang>.yml`: translations of the texts, by id. Everything is optional,
 * a missing text keeps the original version.
 */
export const translationYml = z
  .object({
    name: z.string(),
    description: z.string(),
    /** Localized official website (e.g. the local publisher's page) */
    website: webUrl,
    /** Expansion slug → translated name */
    expansions: z.record(z.string(), z.string()),
    setup: z
      .object({
        /** Pool id → item id → texts */
        pools: z.record(z.string(), texts({ name: z.string(), description: z.string() })),
        steps: texts({ title: z.string(), text: z.string() }),
        /** Filter id → label and option id → label */
        filters: z.record(z.string(), z.object({ label: z.string(), options: z.record(z.string(), z.string()) }).partial()),
      })
      .partial(),
    score: z
      .object({
        categories: texts({ label: z.string(), hint: z.string() }),
        tiebreakRule: z.string(),
        /** field id → texts of the round calculator */
        rounds: z.object({ calculator: texts({ label: z.string(), hint: z.string() }) }).partial(),
      })
      .partial(),
    play: z
      .object({
        turn: texts({ title: z.string(), text: z.string() }),
        actions: texts({ title: z.string(), text: z.string(), tag: z.string() }),
      })
      .partial(),
    automa: automaTexts,
  })
  .partial();

export type TranslationYml = z.infer<typeof translationYml>;

/** `modules/<id>/i18n/<lang>.yml`: texts of the module's steps, by id, and of its automa (`modules/<id>/automa.yml`). */
export const moduleTranslationYml = z
  .object({ steps: texts({ title: z.string(), text: z.string() }), automa: automaTexts })
  .partial();
