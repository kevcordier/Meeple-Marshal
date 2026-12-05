import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { SESSION_COOKIE } from '@meeple-marshal/shared';
import type { Request, Response } from 'express';

export const SESSION_DAYS = 30;

/** Value of a cookie in a `Cookie` header; undefined when absent or badly encoded */
export function readCookie(header: string | undefined, name: string): string | undefined {
  for (const part of header?.split(';') ?? []) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

/** Session token of a request: `mm_session` cookie, else `Authorization: Bearer <token>` */
export function sessionToken(req: Request): string | undefined {
  const cookie = readCookie(req.headers.cookie, SESSION_COOKIE);
  if (cookie) return cookie;
  const auth = req.headers.authorization;
  return auth?.startsWith('Bearer ') ? auth.slice(7).trim() || undefined : undefined;
}

/** `@SessionToken() token: string | undefined` in a controller */
export const SessionToken = createParamDecorator((_: unknown, ctx: ExecutionContext) =>
  sessionToken(ctx.switchToHttp().getRequest<Request>()),
);

export function setSessionCookie(res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 3600 * 1000,
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}
