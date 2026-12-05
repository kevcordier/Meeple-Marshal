-- Library single list (ADR-052): what a user owns on BGG (`library_items`) moves into `libraries.manual`, the list
-- the games added by hand already live in, then `library_items` is dropped.
--   - games (rows of kind `game` with a game id) → `manual.games`
--   - expansions linked to a catalogue game of the library → `manual.expansions[<game id>]`
--   - expansions of a game the app does not support are dropped (the library lists games only)
-- Run it once, BEFORE `pnpm db:push` (which would drop `library_items` with its data):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f apps/api/migrations/2026-12-05-library-single-list.sql
-- One transaction; does nothing once `library_items` is gone.
DO $$
BEGIN
  IF to_regclass('library_items') IS NULL THEN
    RAISE NOTICE 'library_items is gone: nothing to migrate';
    RETURN;
  END IF;

  UPDATE libraries l
  SET manual = jsonb_set(l.manual, '{games}', (
    SELECT coalesce(jsonb_agg(u.slug ORDER BY u.slug), '[]'::jsonb)
    FROM (
      SELECT jsonb_array_elements_text(l.manual -> 'games') AS slug
      UNION
      SELECT g.slug
      FROM library_items li
      JOIN games g ON g.id = li.item_id
      WHERE li.username = l.username AND g.kind = 'game' AND g.slug IS NOT NULL
    ) u
  ))
  WHERE EXISTS (SELECT 1 FROM library_items li WHERE li.username = l.username);

  WITH owned AS (
    SELECT DISTINCT li.username, base.slug AS game, e.slug AS expansion
    FROM library_items li
    JOIN games e ON e.id = li.item_id AND e.kind = 'expansion' AND e.slug IS NOT NULL
    JOIN games_relations r ON r.game_id = e.id AND r.type = 'expansion'
    -- `lang` is only set on catalogue rows
    JOIN games base ON base.id = r.related_id AND base.lang IS NOT NULL
    JOIN libraries l ON l.username = li.username AND l.manual -> 'games' ? base.slug
  ),
  merged AS (
    SELECT u.username, u.game, jsonb_agg(DISTINCT u.expansion ORDER BY u.expansion) AS ids
    FROM (
      SELECT username, game, expansion FROM owned
      UNION ALL
      SELECT g.username, g.game, jsonb_array_elements_text(l.manual -> 'expansions' -> g.game)
      FROM (SELECT DISTINCT username, game FROM owned) g
      JOIN libraries l ON l.username = g.username
    ) u
    GROUP BY u.username, u.game
  ),
  per_library AS (
    SELECT username, jsonb_object_agg(game, ids) AS expansions FROM merged GROUP BY username
  )
  UPDATE libraries l
  SET manual = jsonb_set(l.manual, '{expansions}', coalesce(l.manual -> 'expansions', '{}'::jsonb) || p.expansions)
  FROM per_library p
  WHERE p.username = l.username;

  DROP TABLE library_items;
END $$;
