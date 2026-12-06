import { api } from '#lib/api.ts';
import { lastPlayers } from '#lib/session.ts';
import { user } from '#lib/user.svelte.ts';

/**
 * Player names to pick from: the account's players (its play history, most recent first), then the last ones of
 * this browser. Call it while a component is created: the account's names come in once the user is known.
 */
export function knownPlayers(): { names: string[] } {
	const known = $state({ names: lastPlayers() });
	$effect(() => {
		const owner = user.owner; // empty until the session is checked
		if (!owner) return;
		api()
			.playerNames(owner)
			.then((fromAccount) => {
				const seen = new Set(fromAccount.map((n) => n.toLocaleLowerCase()));
				known.names = [...fromAccount, ...lastPlayers().filter((n) => !seen.has(n.toLocaleLowerCase()))];
			})
			.catch(() => {}); // the names of this browser are enough
	});
	return known;
}
