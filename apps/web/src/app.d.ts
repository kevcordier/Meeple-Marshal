import type { Locale } from '@meeple-marshal/shared';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			locale: Locale;
		}
		interface PageData {
			/** Search-engine / link-preview data of the page (root layout renders it); absent = app defaults */
			seo?: { title: string; description?: string; image?: string };
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
