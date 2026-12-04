import type { RequestHandler } from './$types';

const apiUrl = process.env.API_URL ?? 'http://localhost:3310';

/** Production: the browser's /api/* calls are relayed to the NestJS API (in dev, the Vite proxy answers first). */
const relay: RequestHandler = async ({ request, url, getClientAddress }) => {
	const headers = new Headers(request.headers);
	headers.delete('host');
	// The API throttles sign-in links per client IP (TRUST_PROXY): pass on the real one
	headers.set('x-forwarded-for', getClientAddress());
	const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
	const res = await fetch(apiUrl + url.pathname + url.search, {
		method: request.method,
		headers,
		body: hasBody ? await request.arrayBuffer() : undefined,
		redirect: 'manual'
	});
	// fetch already decoded the body: these headers no longer describe it
	const out = new Headers(res.headers);
	out.delete('content-encoding');
	out.delete('content-length');
	return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
};

export const GET = relay;
export const POST = relay;
export const PUT = relay;
export const PATCH = relay;
export const DELETE = relay;
