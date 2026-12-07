import { browser } from '$app/env';
import { roundScore, type DieRoll, type FlipDeckState, type RoundDrawState, type RoundInput, type RoundsDef } from '@meeple-marshal/shared';

/** Progress of the automa deck: the same `seed` gives the same deck again. */
export interface AutomaProgress {
	seed: number;
	/** Card turned over (-1 = none) */
	index: number;
	turn: number;
	/** Card id → difficulty variant it is dealt in (automa difficulty), kept on a reshuffle */
	variants?: Record<string, string>;
	/** Round draw (automa.yml → roundDraw, rival objectives) in use: cards dealt per round and where it stands */
	draw?: { count: number; state: RoundDrawState };
	/** Flip-deck automa (automa.yml → flipDeck): the simulated deck, absent until it is started */
	flip?: FlipDeckState;
	/** Reaction-table automa (automa.yml → reactions): the last reaction shown, absent before the first one */
	reaction?: ReactionRun;
}

/** Last reaction of a reaction-table automa: the card played (and option), its dice rolls, at turn `turn`. */
export interface ReactionRun {
	turn: number;
	card: string;
	option?: string;
	rolls: DieRoll[];
}

/** Automa options picked before it starts (difficulty, round draw), in the game mode step or the automa panel. */
export interface AutomaOptions {
	/** Difficulty variant id → how many cards are dealt in it */
	counts: Record<string, number>;
	/** Round draw (rival objectives) used; absent = its default (an optional one is off) */
	useDraw?: boolean;
	/** Round-draw cards dealt per round; absent = its default count */
	drawCount?: number;
}

/** Where a session stands: setup checklist first (optional), then the game itself. */
export type SessionPhase = 'setup' | 'playing';

/** Setup checklist state: the same seed + choices give back the same draw after a reload. */
export interface SetupProgress {
	/** Draw seed, known once the setup has been generated */
	seed?: number;
	/** Players' choices sent to the setup API (one id per slot, null = random) */
	choices: Record<string, (string | null)[]>;
	/** Items each player takes on a `maxPerPlayer` step (step id → count per player); absent = the minimum */
	counts?: Record<string, number[]>;
	/** Setup filters sent to the setup API (filter id → option ids kept); absent = no filtering */
	filters?: Record<string, string[]>;
	/** Wanted total difficulty sent to the setup API; absent bound = none */
	difficulty?: { min?: number; max?: number };
	/** Ids of the setup steps already done */
	done: string[];
}

/** Live round scores (`score.yml` → `rounds`): what each player entered, round by round. */
export interface RoundTracker {
	/** Completed rounds: `rounds[r][i]` is player `i`'s input for round `r + 1` */
	rounds: RoundInput[][];
	/** Round being entered, one input per player */
	draft: RoundInput[];
	/** Number of completed rounds when the players chose to play on after the target was reached */
	continued?: number;
}

export const newTracker = (players: number): RoundTracker => ({
	rounds: [],
	draft: Array.from({ length: players }, () => ({}))
});

/** Each player's total over the completed rounds */
export const trackerTotals = (def: RoundsDef, tracker: RoundTracker, players: number): number[] =>
	Array.from({ length: players }, (_, i) =>
		tracker.rounds.reduce((sum, round) => sum + roundScore(def, round[i] ?? {}), 0)
	);

/** Game in progress, kept in the browser (survives a reload or the device going to sleep). */
export interface GameSession {
	slug: string;
	/** Game name, for the "game in progress" banner (missing on older sessions: the slug is shown) */
	name?: string;
	/** Game image (BGG thumbnail), for the banner */
	thumbnail?: string;
	/** The game has a theme.css: the banner takes its colours */
	hasTheme?: boolean;
	/** Missing on sessions saved before the setup phase existed: treated as 'playing' */
	phase?: SessionPhase;
	setup?: SetupProgress;
	/** Names in turn order (the first one starts round 1) */
	players: string[];
	/**
	 * Seats played by the automa (`bots[i]` for `players[i]`): in the turn order and on the score sheet, but not
	 * counted as players for the setup, the game aids or the automa deck (see `humanCount`)
	 */
	bots?: boolean[];
	/** Colour id of each player (`colors[i]` belongs to `players[i]`), see lib/colors.ts; shared colour = team */
	colors?: string[];
	/** Index (in `players`) of the first player of the current round */
	first: number;
	/** Index of the player whose turn it is */
	current: number;
	/** Players who passed during the round */
	passed: number[];
	round: number;
	/** Timestamps in ms */
	startedAt: number;
	/** Timer paused since */
	pausedAt?: number;
	/** Total time spent paused */
	pausedMs: number;
	/** Game over: the timer is stopped, waiting for the score sheet */
	endedAt?: number;
	expansions: string[];
	/** Modules drawn at setup: the rule search is limited to them */
	modules?: string[];
	automa?: AutomaProgress;
	/**
	 * Automa set up in the game mode step: `on: false` = played without it; `options` start it as soon as the game
	 * starts. Absent (sessions saved before) = the automa panel asks for its options in game.
	 */
	automaSetup?: { on: boolean; options: AutomaOptions };
	/** Live round scores, for games whose score.yml has `rounds` */
	tracker?: RoundTracker;
	/** Target score picked in the new-game form among `rounds.target` / `targets`; absent = `rounds.target` */
	target?: number;
}

const sessionKey = (slug: string) => `mm:session:${slug}`;
const PLAYERS_KEY = 'mm:players';
const COLORS_KEY = 'mm:playerColors';

function read<T>(key: string): T | undefined {
	if (!browser) return undefined;
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : undefined;
	} catch {
		return undefined;
	}
}

function write(key: string, value: unknown) {
	if (!browser) return;
	try {
		if (value === undefined) localStorage.removeItem(key);
		else localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// storage full or disabled: the game goes on without being saved
	}
}

/** Human players only: what the setup, the game aids and the automa deck count as players */
export const humanCount = (s: Pick<GameSession, 'players' | 'bots'>) => s.players.filter((_, i) => !s.bots?.[i]).length;

export const loadSession = (slug: string) => read<GameSession>(sessionKey(slug));
/** Fired on `window` when a session is saved or cleared, so the banner follows changes made in the same tab */
export const SESSION_EVENT = 'mm:session';
const notify = () => browser && window.dispatchEvent(new Event(SESSION_EVENT));
export const saveSession = (session: GameSession) => (write(sessionKey(session.slug), session), notify());
export const clearSession = (slug: string) => (write(sessionKey(slug), undefined), notify());
/** Game ids (`slug`) with a game saved in this browser */
export function sessionSlugs(): string[] {
	if (!browser) return [];
	const prefix = sessionKey('');
	try {
		return Object.keys(localStorage)
			.filter((k) => k.startsWith(prefix))
			.map((k) => k.slice(prefix.length));
	} catch {
		return [];
	}
}
/** The game in progress in this browser (only one at a time, see the play page) */
export function activeSession(): GameSession | undefined {
	for (const slug of sessionSlugs()) {
		const s = loadSession(slug);
		if (s) return s;
	}
	return undefined;
}
export const sessionPhase = (s: GameSession): SessionPhase => s.phase ?? 'playing';

/** Names of the last game started, to prefill the next one */
export const lastPlayers = () => read<string[]>(PLAYERS_KEY) ?? [];
export const lastColors = () => read<string[]>(COLORS_KEY) ?? [];
export function rememberPlayers(names: string[], colors: string[]) {
	write(PLAYERS_KEY, names);
	write(COLORS_KEY, colors);
}

/** Playing time, pauses deducted */
export function elapsedMs(s: GameSession, now: number): number {
	const end = s.endedAt ?? s.pausedAt ?? now;
	return Math.max(0, end - s.startedAt - s.pausedMs);
}

export const durationMinutes = (s: GameSession, now: number) => Math.max(1, Math.round(elapsedMs(s, now) / 60_000));

/** 3725000 → "1:02:05", 65000 → "01:05" */
export function formatClock(ms: number): string {
	const total = Math.floor(ms / 1000);
	const h = Math.floor(total / 3600);
	const mm = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
	const ss = String(total % 60).padStart(2, '0');
	return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Player indexes in the round's turn order (from the first player) */
export const roundOrder = (s: GameSession) => s.players.map((_, i) => (s.first + i) % s.players.length);

/** Next player (in turn order) who has not passed; undefined when everyone has passed */
export function nextPlayer(s: GameSession): number | undefined {
	const n = s.players.length;
	for (let k = 1; k <= n; k++) {
		const i = (s.current + k) % n;
		if (!s.passed.includes(i)) return i;
	}
	return undefined;
}
