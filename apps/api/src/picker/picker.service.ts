import { Injectable } from '@nestjs/common';
import type { LibraryItem, Locale, PickRequest, PickResult } from '@ubc/shared';
import { createRng, randomSeed, sample } from '../common/random.js';
import { LibraryService } from '../library/library.service.js';

export function eligible(item: LibraryItem, players: number, maxDuration?: number): boolean {
  if (item.kind !== 'game') return false;
  // Données inconnues côté BGG : on garde le jeu plutôt que de l'exclure
  if (item.minPlayers && players < item.minPlayers) return false;
  if (item.maxPlayers && players > item.maxPlayers) return false;
  if (maxDuration && item.playingTime && item.playingTime > maxDuration) return false;
  return true;
}

@Injectable()
export class PickerService {
  constructor(private readonly library: LibraryService) {}

  async pick(req: PickRequest & { seed?: number }, locale?: Locale): Promise<PickResult> {
    const lib = await this.library.get(req.username, locale);
    const candidates = lib.items.filter((i) => eligible(i, req.players, req.maxDuration));
    const rng = createRng(req.seed ?? randomSeed());
    return { candidates: candidates.length, picks: sample(candidates, req.count ?? 1, rng) };
  }
}
