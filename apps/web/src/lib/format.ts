import { i18n, t } from './i18n/index.svelte.ts';

/** « 28 nov. 2026, 18:00 » dans la langue de l'interface. */
export const formatDateTime = (iso: string) =>
	new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export const formatDate = (iso: string) =>
	new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium' }).format(new Date(iso));

/** 45 → « 45 min », 135 → « 2 h 15 » */
export function formatMinutes(minutes: number): string {
	if (minutes < 60) return t('common.duration', { n: minutes });
	return t('common.hoursMinutes', { h: Math.floor(minutes / 60), m: String(minutes % 60).padStart(2, '0') });
}

/** Valeur d'un <input type="datetime-local"> pour maintenant (heure locale). */
export function nowForInput(): string {
	const d = new Date();
	d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
	return d.toISOString().slice(0, 16);
}

/** <input type="datetime-local"> (heure locale) → ISO 8601 pour l'API. */
export const inputToIso = (value: string) => (value ? new Date(value).toISOString() : undefined);

export const medal = (rank?: number) => (rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '');
