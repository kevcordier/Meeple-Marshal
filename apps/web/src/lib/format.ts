import { i18n, t } from './i18n/index.svelte.ts';

/** "Nov 28, 2026, 6:00 PM" in the interface language. */
export const formatDateTime = (iso: string) =>
	new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export const formatDate = (iso: string) =>
	new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium' }).format(new Date(iso));

/** 45 → "45 min", 135 → "2 h 15" */
export function formatMinutes(minutes: number): string {
	if (minutes < 60) return t('common.duration', { n: minutes });
	return t('common.hoursMinutes', { h: Math.floor(minutes / 60), m: String(minutes % 60).padStart(2, '0') });
}

/** Value of an <input type="datetime-local"> for now (local time). */
export function nowForInput(): string {
	const d = new Date();
	d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
	return d.toISOString().slice(0, 16);
}

/** <input type="datetime-local"> (local time) → ISO 8601 for the API. */
export const inputToIso = (value: string) => (value ? new Date(value).toISOString() : undefined);

export const medal = (rank?: number) => (rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '');
