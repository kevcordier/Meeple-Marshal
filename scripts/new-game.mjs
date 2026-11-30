#!/usr/bin/env node
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [slug, ...nameParts] = process.argv.slice(2);
// English name in kebab-case + first release year (same rule as GAME_SLUG in apps/api/src/games/games.schemas.ts)
const match = slug && /^[a-z0-9]+(?:-[a-z0-9]+)*-(\d{4})$/.exec(slug);
if (!match) {
  console.error('Usage: pnpm new-game <english-name>-<release-year> "Game name"   (e.g. lost-ruins-of-arnak-2020)');
  process.exit(1);
}
const root = join(import.meta.dirname, '..', 'games');
const target = join(root, slug);
if (existsSync(target)) {
  console.error(`games/${slug} already exists`);
  process.exit(1);
}
cpSync(join(root, '_template'), target, { recursive: true });
const name = nameParts.join(' ') || slug;
const gameYml = join(target, 'game.yml');
writeFileSync(
  gameYml,
  readFileSync(gameYml, 'utf8')
    .replace('Game name', name)
    .replace('released: YEAR', `released: ${match[1]}`)
    .replace(/^(# .*\n)+/, ''),
);
const css = join(target, 'theme.css');
writeFileSync(css, readFileSync(css, 'utf8').replace('SLUG', slug));
console.log(`Created: games/${slug}`);
