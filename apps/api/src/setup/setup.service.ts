import { HttpStatus, Injectable } from '@nestjs/common';
import {
  available,
  choiceSlots,
  type Locale,
  matches,
  type PoolItem,
  type ResolvedSetup,
  type ModuleStepDef,
  type ResolvedSetupStep,
  type SetupRequest,
  type SetupStepDef,
} from '@ubc/shared';
import { AppException } from '../common/i18n.js';
import { createRng, randomSeed, sample } from '../common/random.js';
import { GamesService } from '../games/games.service.js';
import { assertExpansions, LibraryService } from '../library/library.service.js';

// Réexportés pour les modules qui les importaient d'ici (automa…)
export { available, matches } from '@ubc/shared';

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
    const { min, max } = summary.players;
    if (players < min || players > max) {
      throw new AppException(HttpStatus.BAD_REQUEST, 'playerCount', { game: summary.name, min, max });
    }
    assertExpansions(summary, expansions);
    if (!game.setup) throw new AppException(HttpStatus.BAD_REQUEST, 'noSetup', { game: summary.name });

    const seed = req.seed ?? randomSeed();
    const rng = createRng(seed);
    const steps: ResolvedSetupStep[] = [];
    const modules: string[] = [];
    const defs = game.setup.modules ?? {};
    // Tirages des étapes déjà traitées (vide si l'étape a été ignorée), pour les conditions `picked`
    const drawnBy: Record<string, string[]> = {};
    // Étapes de module en attente de l'étape du jeu qu'elles doivent suivre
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
        const pool = game.setup!.pools[step.choose.pool].filter((i) => available(i, expansions));
        const perPlayer = step.choose.perPlayer;
        const wanted = choiceSlots(step.choose, players);
        if (wanted > pool.length) {
          throw new AppException(HttpStatus.BAD_REQUEST, 'poolTooSmall', {
            step: step.title,
            wanted,
            available: pool.length,
          });
        }

        // Emplacements imposés par les joueurs ; les autres sont tirés parmi ce qui reste
        const byId = new Map(pool.map((i) => [i.id, i]));
        const chosen = (req.choices?.[id] ?? []).slice(0, wanted);
        const taken = new Set<string>();
        for (const c of chosen) {
          if (!c) continue;
          if (!byId.has(c)) throw new AppException(HttpStatus.BAD_REQUEST, 'invalidChoice', { step: step.title, id: c });
          if (taken.has(c)) throw new AppException(HttpStatus.BAD_REQUEST, 'duplicateChoice', { step: step.title, id: c });
          taken.add(c);
        }
        const drawn = sample(
          pool.filter((i) => !taken.has(i.id)),
          wanted - taken.size,
          rng,
        );
        const picks: PoolItem[] = [];
        const flags: boolean[] = [];
        for (let i = 0; i < wanted; i++) {
          const c = chosen[i];
          picks.push(c ? byId.get(c)! : drawn.shift()!);
          flags.push(!!c);
        }

        resolved.picks = picks;
        drawnBy[id] = picks.map((p) => p.id);
        if (taken.size) resolved.chosen = flags;
        if (perPlayer) {
          resolved.picksByPlayer = Array.from({ length: players }, (_, p) =>
            picks.slice(p * perPlayer, (p + 1) * perPlayer),
          );
        }
      }
      steps.push(resolved);

      // Modules tirés : leurs étapes suivent celle-ci, ou attendent l'étape du jeu visée par `after`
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

    for (const step of game.setup.steps) {
      seen.add(step.id);
      run(step);
      for (const w of waiting.get(step.id) ?? []) run(w.step, w.module);
    }
    return { slug, players, expansions, seed, steps, modules };
  }
}
