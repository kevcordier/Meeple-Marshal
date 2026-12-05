import { browser } from '$app/env';
import { invalidateAll } from '$app/navigation';
import { DEFAULT_LOCALE, isLocale, type Locale } from '@meeple-marshal/shared';
import { untrack } from 'svelte';
import { LOCALE_COOKIE } from './cookie.ts';
import de from './de.ts';
import en, { type Messages, type Plural } from './en.ts';
import es from './es.ts';
import fr from './fr.ts';

const dictionaries: Record<Locale, Messages> = { en, fr, de, es };

export type MessageKey = { [K in keyof Messages]: Messages[K] extends string ? K : never }[keyof Messages];
export type PluralKey = { [K in keyof Messages]: Messages[K] extends Plural ? K : never }[keyof Messages];
type Params = Record<string, string | number>;

const fill = (text: string, params: Params = {}) =>
	text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));

function initialLocale(): Locale {
	const lang = browser ? document.documentElement.lang : undefined;
	return isLocale(lang) ? lang : DEFAULT_LOCALE;
}

class I18n {
	/**
	 * Interface language. In the browser, it starts from <html lang> (set by hooks.server.ts)
	 * so that the first `load` calls already use the right language; on the server, the root
	 * layout sets it on every render.
	 */
	locale = $state<Locale>(initialLocale());

	/** Translated text; reading `t(...)` in a template makes it react to a language change. */
	t = (key: MessageKey, params?: Params): string =>
		fill((dictionaries[this.locale][key] ?? en[key]) as string, params);

	/** Singular/plural text depending on `count` (rules of the current language). */
	tn = (key: PluralKey, count: number, params?: Params): string => {
		const forms = dictionaries[this.locale][key] ?? en[key];
		const form = new Intl.PluralRules(this.locale).select(count) === 'one' ? forms.one : forms.other;
		return fill(form, { count, ...params });
	};

	/** Name of a language in the interface language ("anglais", "Englisch"…). */
	languageName = (code: string): string =>
		new Intl.DisplayNames([this.locale], { type: 'language' }).of(code) ?? code;

	/** Language change: saves the choice, then reloads the data (game texts). */
	async set(locale: Locale) {
		if (locale === this.locale) return;
		this.locale = locale;
		if (!browser) return;
		document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
		document.documentElement.lang = locale;
		await invalidateAll();
	}
}

export const i18n = new I18n();
export const { t, tn } = i18n;

/**
 * Calls `callback` back when the user changes the language (not on the first render).
 * To call when a component is initialized, e.g. to draw again with the same seed.
 */
export function onLocaleChange(callback: (locale: Locale) => void) {
	let previous = untrack(() => i18n.locale);
	$effect(() => {
		const current = i18n.locale;
		if (current === previous) return;
		previous = current;
		untrack(() => callback(current));
	});
}
