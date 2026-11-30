import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Maximum size of a game cover image, in bytes (1 MB). */
export const MAX_COVER_BYTES = 1024 * 1024;

/** Accepted cover file names; the extension decides the MIME type. */
export const COVER_FILES = {
  'cover.webp': 'image/webp',
  'cover.jpg': 'image/jpeg',
  'cover.png': 'image/png',
} as const;

/** A detected cover image: only its location and type are kept, the bytes are streamed on demand. */
export interface GameCover {
  /** Absolute path of the image file */
  path: string;
  mime: (typeof COVER_FILES)[keyof typeof COVER_FILES];
  size: number;
}

/**
 * Looks for the optional cover image of a game folder.
 * Throws (so the game is reported and skipped) when several cover files exist or the file is too large.
 */
export function detectCover(gameDir: string, maxBytes = MAX_COVER_BYTES): GameCover | undefined {
  const found = Object.entries(COVER_FILES).filter(([file]) => existsSync(join(gameDir, file)));
  if (!found.length) return undefined;
  if (found.length > 1) {
    throw new Error(`several cover images (${found.map(([f]) => f).join(', ')}): keep only one`);
  }
  const [file, mime] = found[0];
  const path = join(gameDir, file);
  const stat = statSync(path);
  if (!stat.isFile()) throw new Error(`${file} is not a file`);
  if (stat.size > maxBytes) {
    throw new Error(`${file} is ${stat.size} bytes, the limit is ${maxBytes} bytes`);
  }
  return { path, mime, size: stat.size };
}
