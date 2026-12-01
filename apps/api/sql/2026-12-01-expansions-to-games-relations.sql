-- Moves the expansion links of `games_expansions` into `games_relations` (type `expansion`, ADR-037).
-- `drizzle-kit push` drops `games_expansions`: save its rows first, push, then restore them.
--
--   1. psql "$DATABASE_URL" -v step=before -f sql/2026-12-01-expansions-to-games-relations.sql
--   2. pnpm --filter api db:push
--   3. psql "$DATABASE_URL" -v step=after -f sql/2026-12-01-expansions-to-games-relations.sql
--
-- The copy lives in its own schema, which drizzle-kit (public schema only) leaves alone.

\if :{?step}
\else
  \echo 'Pass -v step=before or -v step=after'
  \quit
\endif

SELECT :'step' = 'before' AS is_before \gset

\if :is_before
BEGIN;
CREATE SCHEMA IF NOT EXISTS migration_backup;
DROP TABLE IF EXISTS migration_backup.games_expansions;
CREATE TABLE migration_backup.games_expansions AS SELECT game_id, expansion_id, position FROM public.games_expansions;
COMMIT;
SELECT count(*) AS saved_links FROM migration_backup.games_expansions;
\else
BEGIN;
-- `game_id` is the expansion, `related_id` its base game; links of a catalogue game come from its game.yml
INSERT INTO public.games_relations (game_id, related_id, type, source, position)
SELECT b.expansion_id, b.game_id, 'expansion', CASE WHEN g.lang IS NOT NULL THEN 'catalog' ELSE 'bgg' END::game_relation_source, b.position
FROM migration_backup.games_expansions b
JOIN public.games g ON g.id = b.game_id
ON CONFLICT (game_id, related_id) DO NOTHING;
SELECT count(*) AS expansion_links FROM public.games_relations WHERE type = 'expansion';
DROP SCHEMA migration_backup CASCADE;
COMMIT;
\endif
