# API — Ultimate Boardgame Companion

NestJS 12, ESM : les imports relatifs finissent par `.js`, `import.meta.dirname` remplace `__dirname`, tests sous Vitest (`vi.fn()`).

- `src/games` charge `games/<slug>/` (yml validés par zod, règles markdown découpées en sections). Rechargement à chaud hors production.
- `src/rules` : index MiniSearch par jeu, insensible aux accents.
- `src/setup`, `src/scoring`, `src/automa` : logique pure à partir des fichiers du jeu, tirages reproductibles via `seed`.
- `src/library` : collection BGG + sélection manuelle. `LibraryStore` est en mémoire sans `DATABASE_URL`, sinon PostgreSQL via Drizzle.
- `src/picker` : tirage aléatoire dans la bibliothèque.
- `src/plays` : historique des parties et statistiques. `PlaysStore` en mémoire sans `DATABASE_URL`, sinon table `plays` (Drizzle) ; les points sont recalculés côté API depuis `score.yml`.

Types partagés avec le front : `packages/shared` (`@ubc/shared`). Tests unitaires à côté du code (`*.spec.ts`), e2e dans `test/`.
