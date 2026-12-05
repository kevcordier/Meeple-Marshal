import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { COMPLEXITIES, complexityRank, type Locale } from '@meeple-marshal/shared';
import { AuthService } from '../auth/auth.service.js';
import { SessionToken } from '../auth/session.js';
import { Lang } from '../common/i18n.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { PickerService } from './picker.service.js';

const minutes = z.number().int().positive().optional();
const weight = z.enum(COMPLEXITIES).optional();
const ordered = (min?: number, max?: number) => min === undefined || max === undefined || min <= max;
const rank = (c?: (typeof COMPLEXITIES)[number]) => (c === undefined ? undefined : complexityRank(c));

const pickBody = z
  .object({
    username: z.string().min(1),
    players: z.number().int().min(1).optional(),
    minTime: minutes,
    maxTime: minutes,
    minWeight: weight,
    maxWeight: weight,
    tags: z.array(z.string().min(1)).max(50).optional(),
    mechanicIds: z.array(z.number().int().positive()).max(50).optional(),
    count: z.number().int().min(1).max(10).default(1),
    seed: z.number().int().nonnegative().optional(),
  })
  .refine((b) => ordered(b.minTime, b.maxTime), { path: ['maxTime'], message: 'maxTime must be >= minTime' })
  .refine((b) => ordered(rank(b.minWeight), rank(b.maxWeight)), { path: ['maxWeight'], message: 'maxWeight must be >= minWeight' });

@Controller('picker')
export class PickerController {
  constructor(
    private readonly picker: PickerService,
    private readonly auth: AuthService,
  ) {}

  /** `username`: a BGG username (anonymous library) or `@me` (the signed-in account) */
  @Post()
  async pick(
    @Body(new ZodPipe(pickBody)) body: z.infer<typeof pickBody>,
    @SessionToken() token: string | undefined,
    @Lang() locale: Locale,
  ) {
    const owner = await this.auth.resolveOwner(body.username, token);
    return this.picker.pick({ ...body, username: owner.key }, locale);
  }

  @Get('options/:username')
  async options(@Param('username') username: string, @SessionToken() token: string | undefined, @Lang() locale: Locale) {
    const owner = await this.auth.resolveOwner(username, token);
    return this.picker.options(owner.key, locale);
  }
}
