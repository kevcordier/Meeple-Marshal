import { COMPLEXITIES, LOCALES, parseReleased } from '@ubc/shared';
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
  /** Langue dans laquelle sont écrits les fichiers du jeu */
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
  /** Attribution of the optional cover image (cover.webp|jpg|png) */
  coverCredit: z.string().nullish(),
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
  expansions: z
    .array(z.object({ id, name: z.string(), bggId: z.number().int().nullish() }))
    .nullish()
    .transform((x) => x ?? []),
});

const condition = z.object({
  players: range.partial().optional(),
  /** One expansion id, or a non-empty list meaning "any of these expansions is in play" */
  expansion: z.union([id, z.array(id).min(1)]).optional(),
  /** id d'étape précédente → ids d'éléments acceptés */
  picked: z.record(id, z.array(id).min(1)).optional(),
});

const poolItem = z.object({
  id,
  name: z.string(),
  expansion: id.optional(),
  description: z.string().optional(),
});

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
    })
    .optional(),
});

export const setupYml = z.object({
  pools: z.record(z.string(), z.array(poolItem)).nullish().transform((x) => x ?? {}),
  steps: z.array(step),
});

/** `modules/<id>/setup.yml` : étapes greffées au setup quand le module est tiré. */
export const moduleSetupYml = z.object({
  steps: z.array(step.extend({ after: id.optional() })).nullish().transform((x) => x ?? []),
});

/** One field of the round calculator (`score.yml` → `rounds.calculator`), see `RoundField` in @ubc/shared. */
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
 * (pick / number, pick only for `autoWhen`), and a target `category` that takes the total as is.
 */
function checkRounds(
  score: { categories: z.infer<typeof scoreCategory>[]; rounds?: { category?: string; calculator?: z.infer<typeof roundField>[] } },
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

/** `automa.yml` → `flipDeck`: simulated deck of colored cards (see `FlipDeckDef` in @ubc/shared). */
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

export const automaYml = z
  .object({
    name: z.string(),
    intro: z.string().optional(),
    reshuffle: z.boolean().default(true),
    cards: z
      .array(z.object({ id, title: z.string(), text: z.string(), expansion: id.optional() }))
      .nullish()
      .transform((x) => x ?? []),
    flipDeck: flipDeck.optional(),
  })
  .refine((a) => a.cards.length > 0 || a.flipDeck, 'automa.yml needs cards or a flipDeck');

/** `play.yml` : aides de jeu affichées pendant la partie. */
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
    cards: texts({ title: z.string(), text: z.string() }),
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
 * `i18n/<langue>.yml` : traductions des textes, rangées par id. Tout est facultatif,
 * un texte absent garde la version d'origine.
 */
export const translationYml = z
  .object({
    name: z.string(),
    description: z.string(),
    melodiceUrl: z.url(),
    /** Localized official website (e.g. the local publisher's page) */
    website: webUrl,
    /** id d'extension → nom traduit */
    expansions: z.record(z.string(), z.string()),
    setup: z
      .object({
        /** id de réserve → id d'élément → textes */
        pools: z.record(z.string(), texts({ name: z.string(), description: z.string() })),
        steps: texts({ title: z.string(), text: z.string() }),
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

/** `modules/<id>/i18n/<langue>.yml` : textes des étapes du module, par id, et de son automa (`modules/<id>/automa.yml`). */
export const moduleTranslationYml = z
  .object({ steps: texts({ title: z.string(), text: z.string() }), automa: automaTexts })
  .partial();
