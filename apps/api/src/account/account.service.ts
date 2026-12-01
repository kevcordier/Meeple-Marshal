import { HttpStatus, Injectable } from '@nestjs/common';
import type { Account, AccountUpdate } from '@ubc/shared';
import { accountOwner, AuthService, toAccount } from '../auth/auth.service.js';
import type { UserRecord } from '../auth/auth.store.js';
import { AppException } from '../common/i18n.js';
import { LibraryService, normalizeUsername } from '../library/library.service.js';
import { PlaysService } from '../plays/plays.service.js';

/** The signed-in user's account: preferences, BGG username link (claim of its anonymous data), deletion */
@Injectable()
export class AccountService {
  constructor(
    private readonly auth: AuthService,
    private readonly library: LibraryService,
    private readonly plays: PlaysService,
  ) {}

  /**
   * Applies an update (absent = unchanged, `null` = cleared). Linking a BGG username moves the anonymous library and
   * plays of that username into the account; it fails when another account already linked it.
   */
  async update(user: UserRecord, update: AccountUpdate): Promise<Account> {
    const next: UserRecord = { ...user };
    if (update.locale !== undefined) next.locale = update.locale ?? undefined;
    if (update.pickCriteria !== undefined) next.pickCriteria = update.pickCriteria ?? undefined;

    let claim: string | undefined;
    if (update.bggUsername !== undefined) {
      const name = update.bggUsername === null ? undefined : normalizeUsername(update.bggUsername) || undefined;
      if (name && name !== user.bggUsername) {
        const holder = await this.auth.findUserByBggUsername(name);
        if (holder && holder.id !== user.id) {
          throw new AppException(HttpStatus.CONFLICT, 'bggUsernameTaken', { username: name });
        }
        claim = name;
      }
      next.bggUsername = name;
    }

    await this.auth.saveUser(next);
    if (claim) {
      const owner = accountOwner(user.id);
      await this.library.moveOwner(claim, owner);
      await this.plays.moveOwner(claim, owner);
    }
    return toAccount(next);
  }

  /** Deletes the account with its library, plays and sessions (GDPR) */
  async delete(user: UserRecord): Promise<void> {
    const owner = accountOwner(user.id);
    await this.library.deleteOwner(owner);
    await this.plays.deleteOwner(owner);
    await this.auth.deleteUser(user.id);
  }
}
