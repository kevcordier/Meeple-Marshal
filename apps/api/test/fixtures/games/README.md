# E2E fixture games

Games loaded by the API e2e suite (`GAMES_DIR` points here), so the tests never depend on the real `games/`
content. `mist-merchants-2020` is a fictional game written in French (`lang: fr`) to exercise translations,
localized rules and accent-insensitive search. Keep it small; change it together with `app.e2e-spec.ts`.
