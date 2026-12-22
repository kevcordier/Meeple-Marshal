import { HttpStatus, Injectable } from '@nestjs/common';
import {
  available,
  choiceSlots,
  playerCounts,
  playerRange,
  type Locale,
  matches,
  passesFilters,
  hasDifficulty,
  pickDifficulty,
  type SetupDef,
  type PoolItem,
  type ResolvedSetup,
  type ModuleStepDef,
  type ResolvedSetupStep,
  type SetupRequest,
  type SetupStepDef,
} from '@meeple-marshal/shared';
import { AppException } from '../common/i18n.js';
import { createRng, randomSeed, sample } from '../common/random.js';
import { GamesService } from '../games/games.service.js';
import { assertExpansions, LibraryService } from '../library/library.service.js';

// Re-exported for the modules that imported them from here (automa…)
export { available, matches } from '@meeple-marshal/shared';

/** Redraws allowed to meet a requested difficulty range */
const MAX_ATTEMPTS = 50;

@Injectable()
export class SetupService {
  constructor(
    private readonly games: GamesService,
    private readonly library: LibraryService,
  ) {}

  /** Player count, name and expansions come from the database (game.yml data), the setup from the game folder */
  async resolve(slug: string, req: SetupRequest, locale?: Locale): Promise<ResolvedSetup> {
    const summary = await this.library.catalogGame(slug, locale);
    const game = this.games.get(slug, locale);
    const { players } = req;
    const expansions = req.expansions ?? [];
    const { min, max } = playerRange(summary, expansions);
    if (players < min || players > max) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'playerCount', { game: summary.name, min, max });
    }
    assertExpansions(summary, expansions);
    if (!game.setup) throw new AppException(HttpStatus.BAD_REQUEST, 'noSetup', { game: summary.name });

    const seed = req.seed ?? randomSeed();
    const rng = createRng(seed);
    const setup = game.setup;
    const scored = hasDifficulty(setup.pools);
    const range = req.difficulty ?? {};
    const ranged = scored && (range.min !== undefined || range.max !== undefined);
    // With a difficulty range, the random parts are redrawn (same rng, so the seed still reproduces it) until it fits
    for (let attempt = 0; attempt < (ranged ? MAX_ATTEMPTS : 1); attempt++) {
      const { steps, modules } = this.attempt(setup, req, players, expansions, rng);
      if (!scored) return { slug, players, expansions, seed, steps, modules };
      const difficulty = steps.flatMap((s) => s.picks ?? []).reduce((sum, p) => sum + pickDifficulty(p), 0);
      if ((range.min ?? -Infinity) <= difficulty && difficulty <= (range.max ?? Infinity)) {
        return { slug, players, expansions, seed, steps, modules, difficulty };
      }
    }
    throw new AppException(HttpStatus.BAD_REQUEST, 'difficultyOutOfRange', { min: range.min ?? '-∞', max: range.max ?? '+∞' });
  }

  /** One full resolution of the steps (draws, levels, modules) with the given rng */
  private attempt(setup: SetupDef, req: SetupRequest, players: number, expansions: string[], rng: () => number) {
    const steps: ResolvedSetupStep[] = [];
    const modules: string[] = [];
    const defs = setup.modules ?? {};
    // Draws of the steps already handled (empty when the step was skipped), for the `picked` conditions
    const drawnBy: Record<string, string[]> = {};
    // Module steps waiting for the game step they must follow
    const waiting = new Map<string, { step: ModuleStepDef; module: string }[]>();
    const seen = new Set<string>();

    const run = (step: SetupStepDef, module?: string) => {
      const id = module ? `${module}--${step.id}` : step.id;
      drawnBy[id] = [];
      if (!matches(step.when, players, expansions, drawnBy)) return;
      const resolved: ResolvedSetupStep = {
        id,
        title: step.title,
        text: step.text.replaceAll('{players}', String(players)),
      };
      if (module) resolved.module = module;
      if (step.choose) {
        const pool = setup.pools[step.choose.pool].filter((i) => available(i, expansions));
        const wanted = choiceSlots(step.choose, players, req.counts?.[id]);
        if (wanted > pool.length) {
          throw new AppException(HttpStatus.BAD_REQUEST, 'poolTooSmall', {
            step: step.title,
            wanted,
            available: pool.length,
          });
        }

        // Slots set by the players; the others are drawn from what is left
        const byId = new Map(pool.map((i) => [i.id, i]));
        const chosen = (req.choices?.[id] ?? []).slice(0, wanted);
        const taken = new Set<string>();
        for (const c of chosen) {
          if (!c) continue;
          if (!byId.has(c)) throw new AppException(HttpStatus.BAD_REQUEST, 'invalidChoice', { step: step.title, id: c });
          if (taken.has(c)) throw new AppException(HttpStatus.BAD_REQUEST, 'duplicateChoice', { step: step.title, id: c });
          taken.add(c);
        }
        // Random draws honor the player filters on this pool; explicit choices bypass them
        const left = pool.filter((i) => !taken.has(i.id) && passesFilters(i, step.choose!.pool, setup.filters, req.filters));
        if (wanted - taken.size > left.length) {
          throw new AppException(HttpStatus.BAD_REQUEST, 'poolTooSmall', {
            step: step.title,
            wanted,
            available: left.length + taken.size,
          });
        }
        const drawn = sample(left, wanted - taken.size, rng);
        const picks: PoolItem[] = [];
        const flags: boolean[] = [];
        for (let i = 0; i < wanted; i++) {
          const c = chosen[i];
          const item = c ? byId.get(c)! : drawn.shift()!;
          // An item with levels comes with a random level (players may still play another one)
          picks.push(item.levels ? { ...item, level: Math.floor(rng() * item.levels.length) } : item);
          flags.push(!!c);
        }

        resolved.picks = picks;
        drawnBy[id] = picks.map((p) => p.id);
        if (taken.size) resolved.chosen = flags;
        if (step.choose.perPlayer) {
          let from = 0;
          resolved.picksByPlayer = playerCounts(step.choose, players, req.counts?.[id]).map((n) =>
            picks.slice(from, (from += n)),
          );
        }
      }
      steps.push(resolved);

      // Drawn modules: their steps follow this one, or wait for the game step named by `after`
      const now: { step: ModuleStepDef; module: string }[] = [];
      for (const pick of resolved.picks ?? []) {
        const def = defs[pick.id];
        if (!def || modules.includes(def.id)) continue;
        modules.push(def.id);
        for (const ms of def.steps) {
          if (ms.after && ms.after !== step.id && !seen.has(ms.after)) {
            waiting.set(ms.after, [...(waiting.get(ms.after) ?? []), { step: ms, module: def.id }]);
          } else {
            now.push({ step: ms, module: def.id });
          }
        }
      }
      for (const w of now) run(w.step, w.module);
    };

    for (const step of setup.steps) {
      seen.add(step.id);
      run(step);
      for (const w of waiting.get(step.id) ?? []) run(w.step, w.module);
    }
    return { steps, modules };
  }
}
