import { browser } from '$app/env';
import { ME_OWNER, type Account, type AccountUpdate } from '@meeple-marshal/shared';
import { api, ApiError } from './api.ts';

const KEY = 'mm:username';

/**
 * The current player: the signed-in account when there is one, else the BGG username kept in the browser
 * (anonymous mode).
 */
class CurrentUser {
	/** BGG username of the anonymous mode */
	name = $state(browser ? (localStorage.getItem(KEY) ?? '') : '');
	/** Signed-in account; `null` when signed out, `undefined` until checked */
	account = $state<Account | null | undefined>(undefined);

	/** Whether the session was checked (until then `owner` is empty) */
	get ready(): boolean {
		return this.account !== undefined;
	}

	/** Owner given to the library / plays / picker routes: `@me` when signed in, else the BGG username */
	get owner(): string {
		if (this.account === undefined) return '';
		return this.account ? ME_OWNER : this.name;
	}

	set(name: string) {
		this.name = name.trim();
		if (browser) localStorage.setItem(KEY, this.name);
	}

	/** Checks the session (cookie) with the API */
	async load() {
		try {
			this.account = await api().me();
		} catch (e) {
			if (e instanceof ApiError && e.status === 401) this.account = null;
			else throw e;
		}
	}

	async update(update: AccountUpdate) {
		this.account = await api().updateMe(update);
		return this.account;
	}

	async signOut() {
		await api().logout();
		this.account = null;
	}
}

export const user = new CurrentUser();
