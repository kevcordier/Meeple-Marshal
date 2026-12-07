import type { AutomaDef, GameSummary, PlayAidDef, ScoreDef, SetupDef } from '@meeple-marshal/shared';
import type { AutomaTexts, TranslationYml } from './games.schemas.js';

/** Texts of a game in a given language (without the rules, handled apart). */
export interface GameTexts {
  summary: GameSummary;
  description?: string;
  setup?: SetupDef;
  score?: ScoreDef;
  play?: PlayAidDef;
  automa?: AutomaDef;
}

/** For an `id → texts` table, reports the translated ids that do not exist in the game. */
function checkIds(where: string, known: Iterable<string>, translated: object | undefined, warnings: string[]) {
  if (!translated) return;
  const ids = new Set(known);
  for (const id of Object.keys(translated)) if (!ids.has(id)) warnings.push(`${where} : id inconnu "${id}"`);
}

/**
 * Overlays a translation on the original texts. Ids, conditions, scales, etc.
 * stay those of the original files; only the texts change.
 * Returns the warnings (translated ids that do not exist) to help the author.
 */
export function applyTranslation(base: GameTexts, tr: TranslationYml, file: string): { texts: GameTexts; warnings: string[] } {
  const warnings: string[] = [];
  const { summary } = base;

  checkIds(`${file} expansions`, summary.expansions.map((e) => e.id), tr.expansions, warnings);
  const texts: GameTexts = {
    summary: {
      ...summary,
      name: tr.name ?? summary.name,
      website: tr.website ?? summary.website,
      expansions: summary.expansions.map((e) => ({ ...e, name: tr.expansions?.[e.id] ?? e.name })),
    },
    description: tr.description ?? base.description,
  };

  if (base.setup) {
    const pools = tr.setup?.pools ?? {};
    checkIds(`${file} setup.pools`, Object.keys(base.setup.pools), pools, warnings);
    checkIds(`${file} setup.steps`, base.setup.steps.map((s) => s.id), tr.setup?.steps, warnings);
    texts.setup = {
      ...base.setup, // modules: translated apart (modules/<id>/i18n/)
      pools: Object.fromEntries(
        Object.entries(base.setup.pools).map(([poolId, items]) => {
          checkIds(`${file} setup.pools.${poolId}`, items.map((i) => i.id), pools[poolId], warnings);
          return [poolId, items.map((item) => ({ ...item, ...pools[poolId]?.[item.id] }))];
        }),
      ),
      steps: base.setup.steps.map((step) => ({ ...step, ...tr.setup?.steps?.[step.id] })),
    };
    if (base.setup.filters) {
      const filters = tr.setup?.filters;
      checkIds(`${file} setup.filters`, base.setup.filters.map((f) => f.id), filters, warnings);
      texts.setup.filters = base.setup.filters.map((f) => {
        const t = filters?.[f.id];
        checkIds(`${file} setup.filters.${f.id}.options`, f.options.map((o) => o.id), t?.options, warnings);
        return {
          ...f,
          label: t?.label ?? f.label,
          options: f.options.map((o) => ({ ...o, label: t?.options?.[o.id] ?? o.label })),
        };
      });
    }
  }

  if (base.score) {
    const cats = tr.score?.categories;
    checkIds(`${file} score.categories`, base.score.categories.map((c) => c.id), cats, warnings);
    texts.score = {
      ...base.score,
      categories: base.score.categories.map((c) => ({ ...c, ...cats?.[c.id] })),
      tiebreakRule: tr.score?.tiebreakRule ?? base.score.tiebreakRule,
    };
    const { rounds } = base.score;
    if (rounds) {
      const fields = tr.score?.rounds?.calculator;
      checkIds(`${file} score.rounds.calculator`, rounds.calculator?.map((f) => f.id) ?? [], fields, warnings);
      texts.score.rounds = rounds.calculator
        ? { ...rounds, calculator: rounds.calculator.map((f) => ({ ...f, ...fields?.[f.id] })) }
        : rounds;
    } else if (tr.score?.rounds) {
      warnings.push(`${file} score.rounds : score.yml has no rounds block`);
    }
  }

  if (base.play) {
    const { turn, actions } = tr.play ?? {};
    checkIds(`${file} play.turn`, base.play.turn.map((s) => s.id), turn, warnings);
    checkIds(`${file} play.actions`, base.play.actions.map((a) => a.id), actions, warnings);
    texts.play = {
      ...base.play,
      turn: base.play.turn.map((s) => ({ ...s, ...turn?.[s.id] })),
      actions: base.play.actions.map((a) => ({ ...a, ...actions?.[a.id] })),
    };
  }

  if (base.automa) texts.automa = translateAutoma(base.automa, tr.automa, `${file} automa`, warnings);

  return { texts, warnings };
}

/** Overlays translated texts on an automa (game or module); ids, counts and rules stay those of the original. */
export function translateAutoma(base: AutomaDef, tr: AutomaTexts | undefined, where: string, warnings: string[]): AutomaDef {
  if (!tr) return base;
  const cards = tr.cards;
  checkIds(`${where}.cards`, base.cards.map((c) => c.id), cards, warnings);
  const automa: AutomaDef = {
    ...base,
    name: tr.name ?? base.name,
    intro: tr.intro ?? base.intro,
    // the app's own (translated) question applies when the automa has none
    ...(base.prompt && { prompt: tr.prompt ?? base.prompt }),
    ...(base.optionPrompt && { optionPrompt: tr.optionPrompt ?? base.optionPrompt }),
    cards: base.cards.map((c) => {
      const { variants, ...t } = cards?.[c.id] ?? {};
      const title = t.title ?? c.title;
      for (const v of Object.keys(variants ?? {})) {
        if (!c.variants?.[v]) warnings.push(`${where}.cards.${c.id}.variants.${v}: the card has no such variant`);
      }
      if (!c.variants) return { ...c, ...t };
      const translated = Object.fromEntries(
        Object.entries(c.variants).map(([v, x]) => {
          const tv = variants?.[v];
          // a variant without its own title follows the card's (translated) title
          return [v, { title: tv?.title ?? (x.title === c.title ? title : x.title), text: tv?.text ?? x.text }];
        }),
      );
      return { ...c, ...t, variants: translated };
    }),
  };
  if (base.difficulty) {
    const trVariants = tr.difficulty?.variants;
    checkIds(`${where}.difficulty.variants`, base.difficulty.variants.map((v) => v.id), trVariants, warnings);
    automa.difficulty = {
      label: tr.difficulty?.label ?? base.difficulty.label,
      variants: base.difficulty.variants.map((v) => ({
        ...v,
        label: trVariants?.[v.id]?.label ?? v.label,
        ...(v.tag && { tag: trVariants?.[v.id]?.tag ?? v.tag }),
      })),
    };
  }
  const draw = base.roundDraw;
  if (draw && tr.roundDraw) {
    checkIds(`${where}.roundDraw.cards`, draw.cards.map((c) => c.id), tr.roundDraw.cards, warnings);
    automa.roundDraw = {
      ...draw,
      label: tr.roundDraw.label ?? draw.label,
      intro: draw.intro && (tr.roundDraw.intro ?? draw.intro),
      cards: draw.cards.map((c) => ({ ...c, ...tr.roundDraw?.cards?.[c.id] })),
    };
  }
  const tie = base.tiebreaker;
  if (tie && tr.tiebreaker) {
    checkIds(`${where}.tiebreaker.options`, tie.options.map((o) => o.id), tr.tiebreaker.options, warnings);
    automa.tiebreaker = {
      label: tr.tiebreaker.label ?? tie.label,
      options: tie.options.map((o) => ({ ...o, label: tr.tiebreaker?.options?.[o.id] ?? o.label })),
    };
  }
  if (base.dice && tr.dice) {
    const trDice = tr.dice;
    checkIds(`${where}.dice`, base.dice.map((d) => d.id), trDice, warnings);
    automa.dice = base.dice.map((d) => {
      const t = trDice[d.id];
      for (const face of Object.keys(t?.labels ?? {})) {
        if (!d.faces.includes(face)) warnings.push(`${where}.dice.${d.id}.labels.${face}: the die has no such face`);
      }
      return { ...d, name: t?.name ?? d.name, ...((d.labels || t?.labels) && { labels: { ...d.labels, ...t?.labels } }) };
    });
  }
  if (base.reactions && tr.reactions) {
    const trReactions = tr.reactions;
    checkIds(`${where}.reactions`, base.reactions.map((r) => r.id), trReactions, warnings);
    automa.reactions = base.reactions.map((r) => {
      const { options, ...t } = trReactions[r.id] ?? {};
      if (r.options) checkIds(`${where}.reactions.${r.id}.options`, r.options.map((o) => o.id), options, warnings);
      else if (options) warnings.push(`${where}.reactions.${r.id}.options: the reaction has no options`);
      return {
        ...r,
        title: t.title ?? r.title,
        ...(r.text !== undefined && { text: t.text ?? r.text }),
        ...(r.options && { options: r.options.map((o) => ({ ...o, ...options?.[o.id] })) }),
      };
    });
  }
  const flip = base.flipDeck;
  const trFlip = tr.flipDeck;
  if (flip && trFlip) {
    checkIds(`${where}.flipDeck.colors`, flip.colors.map((c) => c.id), trFlip.colors, warnings);
    automa.flipDeck = {
      ...flip,
      colors: flip.colors.map((c) => {
        const t = trFlip.colors?.[c.id];
        return typeof t === 'string' ? { ...c, label: t } : { ...c, ...t };
      }),
      counters: flip.counters && { ...flip.counters, label: trFlip.counters ?? flip.counters.label },
      addCard: flip.addCard && (trFlip.addCard ?? flip.addCard),
      addCounter: flip.addCounter && (trFlip.addCounter ?? flip.addCounter),
      emptyDeck: trFlip.emptyDeck ?? flip.emptyDeck,
    };
  }
  return automa;
}
