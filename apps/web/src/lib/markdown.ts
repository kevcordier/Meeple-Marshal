import { marked } from 'marked';

/** Le markdown vient des fichiers du dépôt (games/), donc de confiance. */
export const md = (src: string) => marked.parse(src, { async: false }) as string;
