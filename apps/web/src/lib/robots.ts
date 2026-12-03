/**
 * Names given to the automa seats in the turn order: well-known robots and AIs from films, books, games and computing
 * history. Proper names, never translated.
 */
export const ROBOT_NAMES = [
	'R2-D2',
	'C-3PO',
	'BB-8',
	'K-2SO',
	'HAL 9000',
	'WALL-E',
	'EVE',
	'Bender',
	'Data',
	'T-800',
	'Robby',
	'Marvin',
	'Johnny 5',
	'Baymax',
	'GLaDOS',
	'Skynet',
	'J.A.R.V.I.S.',
	'Ultron',
	'Optimus Prime',
	'Bishop',
	'Ash',
	'MU-TH-UR',
	'Deep Blue',
	'AlphaGo',
	'Watson',
	'ELIZA',
	'Gort',
	'Maria',
	'TARS',
	'Samantha',
	'Ava',
	'Dolores',
	'Sonny',
	'Mega Man',
	'Iron Giant',
	'KITT',
	'Cortana',
	'EDI',
	'Claptrap',
	'HK-47'
] as const;

/** A random robot name not in `taken` (any name once all are taken) */
export function randomRobotName(taken: readonly string[], rng: () => number = Math.random): string {
	const free = ROBOT_NAMES.filter((n) => !taken.includes(n));
	const pool = free.length ? free : ROBOT_NAMES;
	return pool[Math.floor(rng() * pool.length)];
}
