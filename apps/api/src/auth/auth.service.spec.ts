import { ME_OWNER } from '@meeple-marshal/shared';
import { AuthService } from './auth.service.js';
import { MemoryAuthStore } from './auth.store.js';
import { Mailer } from './mailer.js';
import { readCookie, sessionToken } from './session.js';

class CaptureMailer extends Mailer {
  sent: { to: string; link: string; locale: string }[] = [];
  async sendLoginLink(to: string, link: string, locale: string) {
    this.sent.push({ to, link, locale });
  }
}

function setup(adminEmails = '') {
  let now = new Date('2026-11-30T10:00:00Z');
  const store = new MemoryAuthStore();
  const mailer = new CaptureMailer();
  const auth = new AuthService(store, mailer, 'https://meeple-marshal.example', () => now, adminEmails);
  const tokenOf = (i = -1) => new URL(mailer.sent.at(i)!.link).searchParams.get('token')!;
  const advance = (ms: number) => (now = new Date(now.getTime() + ms));
  return { store, mailer, auth, tokenOf, advance };
}

describe('AuthService', () => {
  it('emails a sign-in link, creates the account on first use and opens a session', async () => {
    const { mailer, auth, tokenOf } = setup();
    await auth.requestLink('  Kevin@Example.org ', 'fr', '/history');
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]).toMatchObject({ to: 'kevin@example.org', locale: 'fr' });
    const link = new URL(mailer.sent[0].link);
    expect(link.origin + link.pathname).toBe('https://meeple-marshal.example/auth/verify');
    expect(link.searchParams.get('next')).toBe('/history');

    const { token, user } = await auth.verify(tokenOf());
    expect(user.email).toBe('kevin@example.org');
    expect(await auth.user(token)).toMatchObject({ id: user.id });

    // Second sign-in: same account
    await auth.requestLink('kevin@example.org');
    await expect(auth.verify(tokenOf())).rejects.toMatchObject({ key: 'invalidLoginLink' }); // throttled: no new link
  });

  it('drops an unsafe next path from the link', async () => {
    const { mailer, auth } = setup();
    await auth.requestLink('a@example.org', 'en', '//evil.example');
    expect(new URL(mailer.sent[0].link).searchParams.has('next')).toBe(false);
  });

  it('accepts a link once, and not after 15 minutes', async () => {
    const { auth, tokenOf, advance } = setup();
    await auth.requestLink('a@example.org');
    const token = tokenOf();
    await auth.verify(token);
    await expect(auth.verify(token)).rejects.toMatchObject({ key: 'invalidLoginLink' });

    advance(61_000);
    await auth.requestLink('a@example.org');
    advance(16 * 60_000);
    await expect(auth.verify(tokenOf())).rejects.toMatchObject({ key: 'invalidLoginLink' });
  });

  it('sends at most one link per minute to an address, silently', async () => {
    const { mailer, auth, advance } = setup();
    await auth.requestLink('a@example.org');
    await auth.requestLink('A@example.org');
    expect(mailer.sent).toHaveLength(1);
    advance(60_000);
    await auth.requestLink('a@example.org');
    expect(mailer.sent).toHaveLength(2);
  });

  it('sends at most 10 links per client IP per 10 minutes, whatever the addresses, silently', async () => {
    const { mailer, auth, advance } = setup();
    for (let i = 0; i < 11; i++) await auth.requestLink(`p${i}@example.org`, 'en', undefined, '203.0.113.7');
    expect(mailer.sent).toHaveLength(10);
    await auth.requestLink('other@example.org', 'en', undefined, '198.51.100.1');
    expect(mailer.sent).toHaveLength(11);
    advance(10 * 60_000);
    await auth.requestLink('p10@example.org', 'en', undefined, '203.0.113.7');
    expect(mailer.sent).toHaveLength(12);
  });

  it('expires and closes sessions', async () => {
    const { auth, tokenOf, advance } = setup();
    await auth.requestLink('a@example.org');
    const { token } = await auth.verify(tokenOf());
    await auth.logout(token);
    expect(await auth.user(token)).toBeUndefined();

    advance(61_000);
    await auth.requestLink('a@example.org');
    const second = await auth.verify(tokenOf());
    advance(31 * 24 * 3600 * 1000);
    await expect(auth.requireUser(second.token)).rejects.toMatchObject({ key: 'unauthenticated' });
  });

  it('makes the ADMIN_EMAILS accounts admins when they sign in, and only lets admins through requireAdmin', async () => {
    const { auth, store, tokenOf, advance } = setup(' Boss@Example.org , ');
    await auth.requestLink('player@example.org');
    const player = await auth.verify(tokenOf());
    expect(player.user.role).toBeUndefined();
    await expect(auth.requireAdmin(player.token)).rejects.toMatchObject({ key: 'adminOnly' });
    await expect(auth.requireAdmin()).rejects.toMatchObject({ key: 'unauthenticated' });

    await auth.requestLink('boss@example.org');
    const boss = await auth.verify(tokenOf());
    expect(boss.user.role).toBe('admin');
    expect(await auth.requireAdmin(boss.token)).toMatchObject({ id: boss.user.id });

    // An account created before its email was listed becomes admin at its next sign-in
    await store.saveUser({ ...boss.user, role: undefined });
    advance(61_000);
    await auth.requestLink('boss@example.org');
    expect((await auth.verify(tokenOf())).user.role).toBe('admin');
  });

  it('resolves the owner of a route: @me, anonymous username, claimed username', async () => {
    const { auth, store, tokenOf } = setup();
    await expect(auth.resolveOwner(ME_OWNER)).rejects.toMatchObject({ key: 'unauthenticated' });
    expect(await auth.resolveOwner(' Kevin ')).toEqual({ key: 'kevin', bggUsername: 'kevin' });

    await auth.requestLink('k@example.org');
    const { token, user } = await auth.verify(tokenOf());
    await store.saveUser({ ...user, bggUsername: 'kevin' });

    expect(await auth.resolveOwner(ME_OWNER, token)).toMatchObject({ key: `user:${user.id}`, bggUsername: 'kevin' });
    // The linked username leads to the account for its owner, and is closed to everyone else
    expect(await auth.resolveOwner('KEVIN', token)).toMatchObject({ key: `user:${user.id}` });
    await expect(auth.resolveOwner('kevin')).rejects.toMatchObject({ key: 'ownerClaimed' });
  });
});

describe('session token', () => {
  it('reads the cookie, else the bearer header', () => {
    expect(readCookie('a=1; mm_session=abc%3D; b=2', 'mm_session')).toBe('abc=');
    expect(readCookie('mm_session=%E0', 'mm_session')).toBeUndefined();
    const req = (headers: Record<string, string>) => ({ headers }) as never;
    expect(sessionToken(req({ cookie: 'mm_session=xyz' }))).toBe('xyz');
    expect(sessionToken(req({ authorization: 'Bearer tok' }))).toBe('tok');
    expect(sessionToken(req({}))).toBeUndefined();
  });
});
