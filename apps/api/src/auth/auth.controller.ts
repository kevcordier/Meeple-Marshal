import { Body, Controller, HttpCode, HttpStatus, Ip, Post, Res } from '@nestjs/common';
import { isSafeNext, type Locale } from '@meeple-marshal/shared';
import type { Response } from 'express';
import { z } from 'zod';
import { Lang } from '../common/i18n.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { AuthService, toAccount } from './auth.service.js';
import { clearSessionCookie, SessionToken, setSessionCookie } from './session.js';

const linkBody = z.object({
  email: z.email().max(254),
  next: z.string().refine(isSafeNext).optional(),
});

const verifyBody = z.object({ token: z.string().min(16).max(128) });

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Always 204: the answer does not tell whether the address has an account */
  @Post('link')
  @HttpCode(HttpStatus.NO_CONTENT)
  link(@Body(new ZodPipe(linkBody)) body: z.infer<typeof linkBody>, @Lang() locale: Locale, @Ip() ip: string) {
    return this.auth.requestLink(body.email, locale, body.next, ip);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verify(@Body(new ZodPipe(verifyBody)) body: z.infer<typeof verifyBody>, @Res({ passthrough: true }) res: Response) {
    const { token, user } = await this.auth.verify(body.token);
    setSessionCookie(res, token);
    return toAccount(user);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@SessionToken() token: string | undefined, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(token);
    clearSessionCookie(res);
  }
}
