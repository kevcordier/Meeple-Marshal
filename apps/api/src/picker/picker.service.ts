import { Injectable } from '@nestjs/common';
import { eligible, pickOptions, type Locale, type PickOptions, type PickRequest, type PickResult } from '@meeple-marshal/shared';
import { createRng, randomSeed, sample } from '../common/random.js';
import { LibraryService } from '../library/library.service.js';

export { eligible, pickOptions };

@Injectable()
export class PickerService {
  constructor(private readonly library: LibraryService) {}

  async pick(req: PickRequest & { seed?: number }, locale?: Locale): Promise<PickResult> {
    const lib = await this.library.get(req.username, locale);
    const candidates = lib.items.filter((i) => eligible(i, req));
    const rng = createRng(req.seed ?? randomSeed());
    return { candidates: candidates.length, picks: sample(candidates, req.count ?? 1, rng) };
  }

  async options(username: string, locale?: Locale): Promise<PickOptions> {
    const lib = await this.library.get(username, locale);
    return pickOptions(lib.items, locale);
  }
}
