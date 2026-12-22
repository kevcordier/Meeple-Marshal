import { existsSync, FSWatcher, readdirSync, readFileSync, watch } from 'node:fs';
import { join, resolve } from 'node:path';
import { HttpStatus, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  type AutomaChoice,
  type AutomaDef,
  DEFAULT_LOCALE,
  GAME_FEATURES,
  type GameCredits,
  type GameFeature,
  type GameRelationType,
  type Locale,
  LOCALES,
  type ModuleDef,
  type RuleSection,
  type SetupDef,
  bggUrl,
  type Condition,
  conditionExpansions,
  excludedExpansions,
} from '@meeple-marshal/shared';
import { parse } from 'yaml';
import { z } from 'zod';
import { AppException } from '../common/i18n.js';
import {
  automaYml,
  gameSlugError,
  gameYml,
  moduleSetupYml,
  moduleTranslationYml,
  playYml,
  scoreYml,
  setupYml,
  translationYml,
} from './games.schemas.js';
import { splitSections } from './markdown.js';
import { applyTranslation, type GameTexts, translateAutoma } from './translate.js';

/**
 * A game folder loaded in one language (translated texts when available, else the original ones).
 * At runtime, only its companion content is used (setup, score, aids, automas, rules, theme, features): the
 * game.yml data (`summary`, `description`, `credits`) is read from the database, where the seed copies it.
 */
export interface LoadedGame extends GameTexts {
  rules: RuleSection[];
  rulesLocale: Locale;
  themeCss?: string;
  /** Credited people and companies (not translated) */
  credits: GameCredits;
  /** Language of the game files (`lang` in game.yml) */
  lang: Locale;
  /** Automas brought by modules (`modules/<id>/automa.yml`), by module id, translated */
  moduleAutomas: Record<string, AutomaDef>;
  /** game.yml `relations`: games this one is a sequel, re-edition or standalone of (copied to `games_relations`) */
  relations: GameRelationDecl[];
}

/** A game.yml relation: the game is a `type` of the game `slug` or `bggId` */
export interface GameRelationDecl {
  type: GameRelationType;
  slug?: string;
  bggId?: number;
}

/** Automas a player can pick: the game's own first, then the ones brought by modules */
/** Player range and seats of an automa, only the fields it sets */
const automaSeating = (a: AutomaDef): Pick<AutomaChoice, 'players' | 'seats' | 'expansion'> => ({
  ...(a.players && { players: a.players }),
  ...(a.seats !== undefined && { seats: a.seats }),
  ...(a.expansion && { expansion: a.expansion }),
});

export const automaChoices = (g: LoadedGame): AutomaChoice[] => [
  ...(g.automa ? [{ name: g.automa.name, ...automaSeating(g.automa) }] : []),
  ...Object.entries(g.moduleAutomas).map(([module, a]) => ({ module, name: a.name, ...automaSeating(a) })),
];

/** The versions of a game, one per app language. */
export type GameVersions = Record<Locale, LoadedGame>;

export function resolveGamesDir(): string {
  // src/games or dist/games → monorepo root
  return process.env.GAMES_DIR || resolve(import.meta.dirname, '../../../../games');
}

/**
 * Expansion references that name an id missing from `declared`, as "<where>: <id>" messages.
 * `refs` lists, per place in the game files, the expansion ids it uses.
 */
export function undeclaredExpansions(declared: string[], refs: readonly (readonly [string, readonly string[]])[]): string[] {
  const known = new Set(declared);
  return refs.flatMap(([where, ids]) => ids.filter((e) => !known.has(e)).map((e) => `${where}: ${e}`));
}

/** Every expansion id a condition names: required (`expansion`) and excluded (`withoutExpansion`) */
const namedExpansions = (cond: Condition | undefined): string[] => [
  ...conditionExpansions(cond),
  ...excludedExpansions(cond),
];

/** Expansion ids an automa card names: its own `expansion` and those of its `when` */
const cardExpansions = (c: { expansion?: string; when?: Condition }): string[] => [
  ...(c.expansion ? [c.expansion] : []),
  ...namedExpansions(c.when),
];

/** Callbacks called after each (re)load, e.g. rules re-indexing. */
type ReloadListener = (games: ReadonlyMap<string, GameVersions>) => void;

@Injectable()
export class GamesService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GamesService.name);
  private games = new Map<string, GameVersions>();
  /** Folders of the last load that could not be read (folder name → error), left out of `all()` */
  loadErrors = new Map<string, string>();
  private listeners: ReloadListener[] = [];
  private watcher?: FSWatcher;
  private reloadTimer?: NodeJS.Timeout;

  constructor(readonly dir: string = resolveGamesDir()) {}

  onModuleInit() {
    this.reload();
    const shouldWatch = process.env.GAMES_WATCH
      ? process.env.GAMES_WATCH === 'true'
      : process.env.NODE_ENV !== 'production';
    if (shouldWatch && existsSync(this.dir)) {
      this.watcher = watch(this.dir, { recursive: true }, () => {
        clearTimeout(this.reloadTimer);
        this.reloadTimer = setTimeout(() => this.reload(), 200);
      });
    }
  }

  onModuleDestroy() {
    this.watcher?.close();
    clearTimeout(this.reloadTimer);
  }

  onReload(listener: ReloadListener) {
    this.listeners.push(listener);
    listener(this.games);
  }

  reload() {
    const next = new Map<string, GameVersions>();
    const errors = new Map<string, string>();
    if (!existsSync(this.dir)) {
      this.logger.warn(`Games folder not found: ${this.dir}`);
    } else {
      for (const entry of readdirSync(this.dir, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
        try {
          next.set(entry.name, this.loadGame(entry.name));
        } catch (err) {
          // A malformed game must not stop the others from loading
          errors.set(entry.name, (err as Error).message);
          this.logger.error(`games/${entry.name} skipped: ${(err as Error).message}`);
        }
      }
    }
    this.games = next;
    this.loadErrors = errors;
    this.logger.log(`${next.size} game(s) loaded from ${this.dir}`);
    for (const l of this.listeners) l(next);
  }

  all(): ReadonlyMap<string, GameVersions> {
    return this.games;
  }

  get(slug: string, locale: Locale = DEFAULT_LOCALE): LoadedGame {
    const game = this.games.get(slug);
    if (!game) throw new AppException(HttpStatus.NOT_FOUND, 'gameNotFound', { slug });
    return game[locale];
  }

  private loadGame(slug: string): GameVersions {
    const dir = join(this.dir, slug);
    const rawYml = (d: string, file: string): unknown => {
      const p = join(d, file);
      return existsSync(p) ? parse(readFileSync(p, 'utf8')) : undefined;
    };
    const validate = <T>(file: string, data: unknown, schema: z.ZodType<T>): T => {
      const result = schema.safeParse(data);
      if (!result.success) throw new Error(`${file} : ${z.prettifyError(result.error)}`);
      return result.data;
    };

    // A re-edition (`reprintOf`) inherits the files of its base folder: base first, its own files win
    const own = rawYml(dir, 'game.yml');
    if (own == null) throw new Error('game.yml manquant');
    const baseSlug = isRecord(own) && typeof own.reprintOf === 'string' ? own.reprintOf : undefined;
    const baseDir = baseSlug ? join(this.dir, baseSlug) : undefined;
    const inherited = baseDir ? rawYml(baseDir, 'game.yml') : undefined;
    if (baseDir && !isRecord(inherited)) throw new Error(`reprintOf: no game folder "${baseSlug}"`);
    if (isRecord(inherited) && inherited.reprintOf) throw new Error(`reprintOf: "${baseSlug}" is itself a re-edition`);
    const dirs = baseDir ? [baseDir, dir] : [dir];
    /** Path of a file: the re-edition's own, else the base's */
    const pathOf = (file: string) => dirs.map((d) => join(d, file)).findLast((p) => existsSync(p));
    /** Names in a folder of the re-edition and of its base, sorted */
    const listDir = (sub: string, dirsOnly = false) =>
      [
        ...new Set(
          dirs.flatMap((d) =>
            existsSync(join(d, sub))
              ? readdirSync(join(d, sub), { withFileTypes: true })
                  .filter((e) => (dirsOnly ? e.isDirectory() : e.isFile()))
                  .map((e) => e.name)
              : [],
          ),
        ),
      ].sort();
    const read = (file: string) => {
      const p = pathOf(file);
      return p ? readFileSync(p, 'utf8') : undefined;
    };
    /** A yml file, merged key by key over the base's (lists are replaced) */
    const yml = <T>(file: string, schema: z.ZodType<T>): T | undefined => {
      const layers = dirs.map((d) => rawYml(d, file)).filter((x) => x != null); // empty file, or comments only
      return layers.length ? validate(file, layers.reduce<unknown>(mergeYml, undefined), schema) : undefined;
    };
    /** Rules of a folder; for a module, chapters prefixed by its id and sections marked. */
    const readRules = (sub: string, module?: string): RuleSection[] | undefined => {
      const files = listDir(sub).filter((f) => f.endsWith('.md'));
      if (!files.length) return undefined;
      return files.flatMap((f) => {
        const chapter = f.replace(/\.md$/, '');
        const markdown = read(join(sub, f))!;
        if (!markdown.trim()) return []; // a blank chapter drops the inherited one of the same name
        const sections = splitSections(module ? `${module}--${chapter}` : chapter, markdown);
        return module ? sections.map((s) => ({ ...s, module })) : sections;
      });
    };

    // The base's own identity (BGG id, relations) is not inherited
    const { bggId: _bggId, relations: _relations, ...shared } = isRecord(inherited) ? inherited : {};
    const meta = validate('game.yml', mergeYml(shared, own), gameYml);
    const included = new Set(meta.includedExpansions);
    const notDeclared = meta.includedExpansions.filter((e) => !meta.expansions.some((x) => x.slug === e));
    if (notDeclared.length) throw new Error(`includedExpansions not declared in expansions: ${notDeclared.join(', ')}`);
    const relations = baseSlug
      ? [{ type: 'reimplementation' as const, slug: baseSlug }, ...meta.relations.filter((r) => r.slug !== baseSlug)]
      : meta.relations;
    const slugError = gameSlugError(slug, meta.released);
    if (slugError) throw new Error(slugError);
    const setup = yml('setup.yml', setupYml);
    const score = yml('score.yml', scoreYml);
    const automa = yml('automa.yml', automaYml);
    const play = yml('play.yml', playYml);
    const themeCss = read('theme.css')?.replaceAll(`[data-game='${baseSlug}']`, `[data-game='${slug}']`);

    if (setup) {
      const previous = new Map<string, string | undefined>(); // step id → pool drawn
      for (const step of setup.steps) {
        if (step.choose && !setup.pools[step.choose.pool]) {
          throw new Error(`setup.yml : l'étape "${step.id}" tire dans la réserve inconnue "${step.choose.pool}"`);
        }
        for (const [ref, ids] of Object.entries(step.when?.picked ?? {})) {
          if (!previous.has(ref)) {
            throw new Error(`setup.yml : l'étape "${step.id}" dépend de "${ref}", qui n'est pas une étape précédente`);
          }
          const pool = previous.get(ref);
          if (!pool) throw new Error(`setup.yml : l'étape "${step.id}" dépend de "${ref}", qui ne tire rien`);
          const unknown = ids.filter((i) => !setup.pools[pool].some((p) => p.id === i));
          if (unknown.length) {
            throw new Error(`setup.yml : l'étape "${step.id}" attend dans "${ref}" des éléments inconnus : ${unknown.join(', ')}`);
          }
        }
        for (const ref of Object.keys(step.when?.pickCount ?? {})) {
          if (!previous.get(ref)) {
            throw new Error(`setup.yml: step "${step.id}" counts the draws of "${ref}", which is not an earlier drawing step`);
          }
        }
        previous.set(step.id, step.choose?.pool);
      }
      for (const f of setup.filters ?? []) {
        if (!setup.pools[f.pool]) throw new Error(`setup.yml: filter "${f.id}" targets the unknown pool "${f.pool}"`);
      }
    }

    // Modules: modules/<id>/ for a pool item of the same id
    const modules = this.loadModules(slug, listDir('modules', true), setup, yml, readRules);
    for (const [id, m] of modules) {
      if (!m.automa?.extendsGame) continue;
      if (!automa) throw new Error(`modules/${id}/automa.yml: extendsGame needs the game's own automa.yml`);
      const own = new Set(automa.cards.map((c) => c.id));
      const clash = m.automa.cards.filter((c) => own.has(c.id)).map((c) => c.id);
      if (clash.length) throw new Error(`modules/${id}/automa.yml: card ids already in automa.yml: ${clash.join(', ')}`);
    }

    // Every expansion slug used by the content (each one of an `expansion: [..]` or `withoutExpansion: [..]` list too) must be declared in game.yml
    const undeclared = undeclaredExpansions(meta.expansions.map((e) => e.slug), [
      ...(setup?.steps ?? []).map((st) => [`setup.yml step "${st.id}"`, namedExpansions(st.when)] as const),
      ...Object.entries(setup?.pools ?? {}).flatMap(([pool, items]) =>
        items.map((i) => [`setup.yml pool "${pool}" item "${i.id}"`, i.expansion ? [i.expansion] : []] as const),
      ),
      ...[...modules].flatMap(([id, m]) =>
        m.def.steps.map((st) => [`modules/${id}/setup.yml step "${st.id}"`, namedExpansions(st.when)] as const),
      ),
      ...(play?.turn ?? []).map((st) => [`play.yml turn "${st.id}"`, namedExpansions(st.when)] as const),
      ...(play?.actions ?? []).map((a) => [`play.yml action "${a.id}"`, namedExpansions(a.when)] as const),
      ...(score?.categories ?? []).map((c) => [`score.yml category "${c.id}"`, c.expansion ? [c.expansion] : []] as const),
      ...(automa?.cards ?? []).map((c) => [`automa.yml card "${c.id}"`, cardExpansions(c)] as const),
      ...(automa?.difficulty?.variants ?? []).map((v) => [`automa.yml variant "${v.id}"`, v.expansion ? [v.expansion] : []] as const),
      ['automa.yml roundDraw', automa?.roundDraw?.expansion ? [automa.roundDraw.expansion] : []] as const,
      ['automa.yml', automa?.expansion ? [automa.expansion] : []] as const,
      ...(automa?.reactions ?? []).map((r) => [`automa.yml reaction "${r.id}"`, cardExpansions(r)] as const),
      ...[...modules].flatMap(([id, m]) =>
        (m.automa?.cards ?? []).map((c) => [`modules/${id}/automa.yml card "${c.id}"`, cardExpansions(c)] as const),
      ),
      ...[...modules].flatMap(([id, m]) => [
        [`modules/${id}/automa.yml`, m.automa?.expansion ? [m.automa.expansion] : []] as const,
        ...(m.automa?.reactions ?? []).map((r) => [`modules/${id}/automa.yml reaction "${r.id}"`, cardExpansions(r)] as const),
      ]),
    ]);
    const anyAutoma = !!automa || [...modules.values()].some((m) => m.automa);
    if (undeclared.length) throw new Error(`unknown expansion slug(s), not declared in game.yml: ${undeclared.join('; ')}`);

    // Translated languages: i18n/<lang>.yml (texts) and/or rules/<lang>/*.md (rules)
    const translations = new Map(
      LOCALES.filter((l) => l !== meta.lang).flatMap((l) => {
        const tr = yml(`i18n/${l}.yml`, translationYml);
        return tr ? [[l, tr] as const] : [];
      }),
    );
    const baseRules = readRules('rules') ?? [];
    const localizedRules = new Map(
      LOCALES.flatMap((l) => {
        const rules = readRules(join('rules', l));
        return rules ? [[l, rules] as const] : [];
      }),
    );
    const available = LOCALES.filter((l) => l === meta.lang || translations.has(l) || localizedRules.has(l));

    // Rules count when the game has some in any language (a locale without them falls back to the original)
    const hasFeature: Record<GameFeature, boolean> = {
      rules: baseRules.length > 0 || localizedRules.size > 0,
      setup: !!setup?.steps.length,
      // the live round tracker (score.yml → rounds) replaces the play.yml aids on the Play page
      playAids: !!(play?.turn.length || play?.actions.length || score?.rounds),
      score: !!score?.categories.length,
      automa: anyAutoma,
    };

    const base: GameTexts = {
      summary: {
        slug,
        name: meta.name,
        bggId: meta.bggId ?? undefined,
        players: meta.players,
        duration: meta.duration,
        age: meta.age ?? undefined,
        solo: meta.solo,
        hasAutoma: anyAutoma,
        features: GAME_FEATURES.filter((f) => hasFeature[f]),
        melodiceUrl: meta.melodiceUrl ?? undefined,
        website: meta.website ?? undefined,
        bggUrl: meta.bggId ? bggUrl(meta.bggId) : undefined,
        complexity: meta.complexity ?? undefined,
        expansions: meta.expansions.map((e) => ({
          id: e.slug,
          name: e.name,
          bggId: e.bggId ?? undefined,
          ...(e.players && { players: e.players }),
        })),
        hasTheme: !!themeCss,
        released: meta.released ?? undefined,
        tags: meta.tags,
        locale: meta.lang,
        locales: available,
      },
      description: meta.description ?? undefined,
      setup: setup && modules.size ? { ...setup, modules: Object.fromEntries([...modules].map(([id, m]) => [id, m.def])) } : setup,
      score,
      play,
      automa,
    };

    const credits: GameCredits = {
      designers: meta.designers,
      developers: meta.developers,
      artists: meta.artists,
      publishers: meta.publishers,
    };
    const versions = {} as GameVersions;
    for (const locale of LOCALES) {
      let texts = base;
      const tr = translations.get(locale);
      if (tr) {
        const result = applyTranslation(base, tr, `i18n/${locale}.yml`);
        for (const w of result.warnings) this.logger.warn(`games/${slug}/${w}`);
        texts = { ...result.texts, summary: { ...result.texts.summary, locale } };
      }
      // Translated module steps (modules/<id>/i18n/<lang>.yml)
      if (texts.setup?.modules) {
        const translated = Object.fromEntries(
          Object.entries(texts.setup.modules).map(([id, def]) => {
            const tr = modules.get(id)!.translations.get(locale)?.steps ?? {};
            for (const k of Object.keys(tr)) {
              if (!def.steps.some((s) => s.id === k)) this.logger.warn(`games/${slug}/modules/${id}/i18n/${locale}.yml : id inconnu "${k}"`);
            }
            return [id, { ...def, steps: def.steps.map((s) => ({ ...s, ...tr[s.id] })) }];
          }),
        );
        texts = { ...texts, setup: { ...texts.setup, modules: translated } };
      }
      const rules = localizedRules.get(locale);
      // Module rules: in the requested language when translated, else the original ones
      const moduleRules = [...modules.values()].flatMap((m) => m.rules.get(locale) ?? m.rules.get(meta.lang) ?? m.baseRules);
      const moduleAutomas = Object.fromEntries(
        [...modules].flatMap(([id, m]) => {
          if (!m.automa) return [];
          const warnings: string[] = [];
          const tr = locale === meta.lang ? undefined : m.translations.get(locale)?.automa;
          const translated = translateAutoma(m.automa, tr, `modules/${id}/i18n/${locale}.yml automa`, warnings);
          for (const w of warnings) this.logger.warn(`games/${slug}/${w}`);
          return [[id, translated.extendsGame && texts.automa ? extendGameAutoma(texts.automa, translated) : translated] as const];
        }),
      );
      versions[locale] = withIncluded(included, {
        ...texts,
        moduleAutomas,
        rules: [...(rules ?? localizedRules.get(meta.lang) ?? baseRules), ...moduleRules],
        rulesLocale: rules ? locale : meta.lang,
        themeCss,
        credits,
        lang: meta.lang,
        relations,
      });
    }
    return versions;
  }

  /**
   * Loads `modules/<id>/`: `setup.yml` (grafted steps), `rules/*.md` (+ `rules/<lang>/`)
   * and `i18n/<lang>.yml`. The folder id must be the id of a setup.yml pool item.
   */
  private loadModules(
    slug: string,
    /** Module folder names */
    ids: string[],
    setup: SetupDef | undefined,
    yml: <T>(file: string, schema: z.ZodType<T>) => T | undefined,
    readRules: (sub: string, module?: string) => RuleSection[] | undefined,
  ) {
    const modules = new Map<
      string,
      {
        def: ModuleDef;
        baseRules: RuleSection[];
        rules: Map<Locale, RuleSection[]>;
        translations: Map<Locale, z.infer<typeof moduleTranslationYml>>;
        /** Automa brought by the module, replacing the game's own when the module is in play */
        automa?: AutomaDef;
      }
    >();
    const items = new Set(Object.values(setup?.pools ?? {}).flatMap((pool) => pool.map((i) => i.id)));
    const stepIds = new Set(setup?.steps.map((s) => s.id));
    for (const id of ids) {
      if (id.startsWith('_') || id.startsWith('.')) continue;
      const where = `modules/${id}`;
      if (!items.has(id)) throw new Error(`${where} : aucun élément de réserve "${id}" dans setup.yml`);

      const steps = yml(`${where}/setup.yml`, moduleSetupYml)?.steps ?? [];
      const local = new Set<string>();
      for (const step of steps) {
        if (local.has(step.id)) throw new Error(`${where}/setup.yml : étape "${step.id}" en double`);
        local.add(step.id);
        if (step.after && !stepIds.has(step.after)) {
          throw new Error(`${where}/setup.yml : l'étape "${step.id}" suit "${step.after}", qui n'est pas une étape de setup.yml`);
        }
        if (step.choose && !setup?.pools[step.choose.pool]) {
          throw new Error(`${where}/setup.yml : l'étape "${step.id}" tire dans la réserve inconnue "${step.choose.pool}"`);
        }
        for (const ref of Object.keys({ ...step.when?.picked, ...step.when?.pickCount })) {
          if (!stepIds.has(ref)) throw new Error(`${where}/setup.yml : l'étape "${step.id}" dépend de "${ref}", inconnue dans setup.yml`);
        }
      }

      modules.set(id, {
        def: { id, steps },
        automa: yml(`${where}/automa.yml`, automaYml),
        baseRules: readRules(`${where}/rules`, id) ?? [],
        rules: new Map(
          LOCALES.flatMap((l) => {
            const r = readRules(`${where}/rules/${l}`, id);
            return r ? [[l, r] as const] : [];
          }),
        ),
        translations: new Map(
          LOCALES.flatMap((l) => {
            const tr = yml(`${where}/i18n/${l}.yml`, moduleTranslationYml);
            return tr ? [[l, tr] as const] : [];
          }),
        ),
      });
    }
    this.logger.debug?.(`games/${slug} : ${modules.size} module(s)`);
    return modules;
  }
}

/** A module automa that extends the game's own: the game's cards, difficulty and tiebreaker, plus the module's cards. */
export function extendGameAutoma(game: AutomaDef, module: AutomaDef): AutomaDef {
  return {
    ...game,
    name: module.name,
    intro: module.intro ?? game.intro,
    players: module.players ?? game.players,
    seats: module.seats ?? game.seats,
    cards: [...game.cards, ...module.cards],
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * `over` merged into `base` key by key: nested objects are merged, lists replace, and `key: null` removes the
 * base's key (a null with nothing to remove is kept, e.g. `melodiceUrl: null`).
 */
export function mergeYml(base: unknown, over: unknown): unknown {
  if (!isRecord(base) || !isRecord(over)) return over === undefined ? base : over;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (v === null && k in base) delete out[k];
    else out[k] = mergeYml(base[k], v);
  }
  return out;
}

/**
 * A game whose box ships some of its expansions (`includedExpansions`): they are always in play, so their conditions
 * are resolved once: `expansion:` naming one is dropped (always holds), an element whose `when.withoutExpansion`
 * names one is removed (never holds), and they leave the list of optional expansions.
 */
export function withIncluded(included: ReadonlySet<string>, game: LoadedGame): LoadedGame {
  if (!included.size) return game;
  const hits = (x: unknown) => [x].flat().some((e) => typeof e === 'string' && included.has(e));
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.filter((x) => !(isRecord(x) && isRecord(x.when) && hits(x.when.withoutExpansion))).map(walk);
    if (!isRecord(v)) return v;
    return Object.fromEntries(Object.entries(v).filter(([k, x]) => !(k === 'expansion' && hits(x))).map(([k, x]) => [k, walk(x)]));
  };
  const resolve = <T>(x: T): T => walk(x) as T;
  return {
    ...game,
    summary: { ...game.summary, expansions: game.summary.expansions.filter((e) => !included.has(e.id)) },
    setup: resolve(game.setup),
    score: resolve(game.score),
    play: resolve(game.play),
    automa: resolve(game.automa),
    moduleAutomas: resolve(game.moduleAutomas),
  };
}
