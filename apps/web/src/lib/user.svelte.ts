import { browser } from '$app/env';

const KEY = 'ubc:username';

/** Pseudo BGG du joueur, gardé dans le navigateur (pas encore de comptes). */
class CurrentUser {
	name = $state(browser ? (localStorage.getItem(KEY) ?? '') : '');

	set(name: string) {
		this.name = name.trim();
		if (browser) localStorage.setItem(KEY, this.name);
	}
}

export const user = new CurrentUser();
