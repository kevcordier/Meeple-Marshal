import { marked } from 'marked';

/** The markdown comes from the repository files (games/), so it is trusted. */
export const md = (src: string) => marked.parse(src, { async: false }) as string;
