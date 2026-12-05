import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Res } from '@nestjs/common';
import { COMPLEXITIES, LOCALES } from '@meeple-marshal/shared';
import type { Response } from 'express';
import { z } from 'zod';
import { AuthService, toAccount } from '../auth/auth.service.js';
import { clearSessionCookie, SessionToken } from '../auth/session.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { AccountService } from './account.service.js';

const minutes = z.number().int().positive().optional();
const weight = z.enum(COMPLEXITIES).optional();

const criteria = z
  .object({
    players: z.number().int().min(1).optional(),
    minTime: minutes,
    maxTime: minutes,
    minWeight: weight,
    maxWeight: weight,
    tags: z.array(z.string().min(1).max(64)).max(50).optional(),
    mechanicIds: z.array(z.number().int().positive()).max(50).optional(),
  })
  .strict();

const updateBody = z
  .object({
    // BGG usernames: letters, digits, underscores and spaces; `:` and `@` would clash with owner keys
    bggUsername: z.string().trim().min(1).max(64).regex(/^[^:@/]+$/).nullable().optional(),
    locale: z.enum(LOCALES).nullable().optional(),
    pickCriteria: criteria.nullable().optional(),
  })
  .strict();

/** The signed-in user's account (401 without a valid session) */
@Controller('me')
export class AccountController {
  constructor(
    private readonly auth: AuthService,
    private readonly account: AccountService,
  ) {}

  @Get()
  async get(@SessionToken() token: string | undefined) {
    return toAccount(await this.auth.requireUser(token));
  }

  @Patch()
  async update(@SessionToken() token: string | undefined, @Body(new ZodPipe(updateBody)) body: z.infer<typeof updateBody>) {
    return this.account.update(await this.auth.requireUser(token), body);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@SessionToken() token: string | undefined, @Res({ passthrough: true }) res: Response) {
    await this.account.delete(await this.auth.requireUser(token));
    clearSessionCookie(res);
  }
}
