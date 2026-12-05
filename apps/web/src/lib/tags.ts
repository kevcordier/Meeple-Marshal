import { humanizeTag } from '@meeple-marshal/shared';
import en from './i18n/en.ts';
import { type MessageKey, t } from './i18n/index.svelte.ts';

/** Label of a game tag: from the UI vocabulary (`tags.<id>` in the i18n files), else the humanized id. */
export function tagLabel(id: string): string {
	const key = `tags.${id}`;
	return key in en ? t(key as MessageKey) : humanizeTag(id);
}
