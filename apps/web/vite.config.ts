import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const apiUrl = process.env.API_URL ?? 'http://localhost:3310';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	],
	server: {
		// Browser calls to /api are proxied to the NestJS API in dev
		port: 5310,
		strictPort: true,
		proxy: { '/api': apiUrl }
	},
	preview: { port: 4310 }
});
