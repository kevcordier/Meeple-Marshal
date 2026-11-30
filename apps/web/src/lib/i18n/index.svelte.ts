import { browser } from '$app/env';
import { invalidateAll } from '$app/navigation';
import { DEFAULT_LOCALE, isLocale, type Locale } from '@ubc/shared';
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
	 * Langue de l'interface. Dans le navigateur, on part de <html lang> (posé par hooks.server.ts)
	 * pour que les premiers `load` partent déjà dans la bonne langue ; sur le serveur, le layout
	 * racine la fixe à chaque rendu.
	 */
	locale = $state<Locale>(initialLocale());

	/** Texte traduit ; lire `t(...)` dans un template le rend réactif au changement de langue. */
	t = (key: MessageKey, params?: Params): string =>
		fill((dictionaries[this.locale][key] ?? en[key]) as string, params);

	/** Texte au singulier/pluriel selon `count` (règles de la langue courante). */
	tn = (key: PluralKey, count: number, params?: Params): string => {
		const forms = dictionaries[this.locale][key] ?? en[key];
		const form = new Intl.PluralRules(this.locale).select(count) === 'one' ? forms.one : forms.other;
		return fill(form, { count, ...params });
	};

	/** Nom d'une langue dans la langue de l'interface (« anglais », « Englisch »…). */
	languageName = (code: string): string =>
		new Intl.DisplayNames([this.locale], { type: 'language' }).of(code) ?? code;

	/** Changement de langue : mémorise le choix, puis recharge les données (textes des jeux). */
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
 * Rappelle `callback` quand l'utilisateur change de langue (pas au premier rendu).
 * À appeler à l'initialisation d'un composant, ex. pour refaire un tirage avec le même seed.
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
