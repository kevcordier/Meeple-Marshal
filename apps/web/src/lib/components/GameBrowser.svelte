<script lang="ts">
  import { api } from "#lib/api.ts";
  import ComplexityLevel from "#lib/components/ComplexityLevel.svelte";
  import GameActionsMenu from "#lib/components/GameActionsMenu.svelte";
  import GameFeatures from "#lib/components/GameFeatures.svelte";
  import GameSuggestions, {
    optionId,
  } from "#lib/components/GameSuggestions.svelte";
  import {
    bggSuggestion,
    catalogSuggestion,
    fold,
    suggest,
    type GameSuggestion,
  } from "#lib/game-search.ts";
  import PickCriteriaFields from "#lib/components/PickCriteriaFields.svelte";
  import { i18n, t } from "#lib/i18n/index.svelte.ts";
  import { SESSION_EVENT, sessionSlugs } from "#lib/session.ts";
  import { user } from "#lib/user.svelte.ts";
  import {
    COMPLEXITIES,
    eligible,
    hasCriteria,
    pickOptions,
    type GameSummary,
    type Library,
    type LibraryItem,
    type PickCriteria,
    POPULARITY_PERIODS,
    type PopularityPeriod,
  } from "@meeple-marshal/shared";
  import { browser } from "$app/env";
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { mechanicLabel, tagLabel } from "#lib/tags.ts";

  /**
   * `all`: every game supported by the app, the games of the collection and `bggGames` (game search).
   * `collection`: only the games the user owns (My library).
   * `bggGames`: the other games known from BGG (imported or synced by any user), listed with the `all` scope.
   */
  let {
    catalog,
    scope,
    bggGames = [],
  }: {
    catalog: GameSummary[];
    scope: "all" | "collection";
    bggGames?: LibraryItem[];
  } = $props();

  let username = $state(user.name);
  let library = $state<Library>();
  let loading = $state(false);
  let error = $state("");

  async function run(task: () => Promise<Library>) {
    loading = true;
    error = "";
    try {
      library = await task();
    } catch (e) {
      error = (e as Error).message;
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if (user.owner) run(() => api().library(user.owner));
  });

  function save(e: SubmitEvent) {
    e.preventDefault();
    user.set(username);
  }

  /** Game ids with a game in progress saved in this browser (localStorage: read once mounted) */
  let inProgress = $state<ReadonlySet<string>>(new Set());
  $effect(() => {
    const refresh = () => (inProgress = new Set(sessionSlugs()));
    refresh();
    // Ended from the banner: no navigation happens
    window.addEventListener(SESSION_EVENT, refresh);
    return () => window.removeEventListener(SESSION_EVENT, refresh);
  });

  const owned = (slug: string) => !!library?.items.some((i) => i.slug === slug);
  const ownedExp = (slug: string) => library?.ownedExpansions[slug] ?? [];

  function toggleGame(slug: string) {
    run(() => api().setOwned(user.owner, slug, !owned(slug)));
  }

  function toggleExpansion(slug: string, id: string) {
    const current = new Set(ownedExp(slug));
    current.has(id) ? current.delete(id) : current.add(id);
    run(() => api().setOwned(user.owner, slug, true, [...current]));
  }

  /**
   * One entry of the merged list: a game supported by the app, a game of the collection (`item`), both, or another
   * game known from BGG (`known`, not owned).
   */
  interface Entry {
    key: string;
    name: string;
    game?: GameSummary;
    item?: LibraryItem;
    known?: LibraryItem;
  }

  type Filter = "all" | "collection" | "favorites" | "supported";
  const FILTERS: Filter[] = $derived(
    scope === "all"
      ? ["all", "collection", "favorites", "supported"]
      : ["all", "favorites", "supported"],
  );
  const filter = $derived.by((): Filter => {
    const f = page.url.searchParams.get("filter") as Filter;
    return FILTERS.includes(f) ? f : "all";
  });
  const setFilter = (f: Filter) =>
    setParams({ filter: f === "all" ? null : f, page: null });

  /** Game id of an entry (`LibraryItem.id`, the slug of a supported game); absent on old BGG rows */
  const entryId = (e: Entry) => e.game?.slug ?? (e.item ?? e.known)?.id;
  const isFavorite = (e: Entry) => {
    const id = entryId(e);
    return !!id && !!library?.favorites.includes(id);
  };

  const entries = $derived.by(() => {
    const games = library?.items.filter((i) => i.kind === "game") ?? [];
    const bySlug = new Map(
      games.filter((i) => i.slug).map((i) => [i.slug!, i]),
    );
    const supported: Entry[] = catalog.map((game) => ({
      key: `game:${game.slug}`,
      name: game.name,
      game,
      item: bySlug.get(game.slug),
    }));
    const others: Entry[] = games
      .filter((i) => !i.slug)
      .map((item) => ({
        key: `bgg:${item.bggId ?? item.name}`,
        name: item.name,
        item,
      }));
    const ownedIds = new Set(games.map((i) => i.bggId));
    const known: Entry[] = bggGames
      .filter((g) => g.bggId && !ownedIds.has(g.bggId))
      .map((g) => ({ key: `bgg:${g.bggId}`, name: g.name, known: g }));
    const all = [...supported, ...others, ...known].sort((a, b) =>
      a.name.localeCompare(b.name, i18n.locale),
    );
    return scope === "collection" ? all.filter((e) => !!e.item) : all;
  });

  /**
   * Search, filter, criteria, sort and paging live in the URL (`?q=`, `?filter=`, `?players=`…, `?sort=`, `?page=`):
   * a reload, a shared link or the back button restore them
   */
  function setParams(params: Record<string, string | null>) {
    const url = new URL(page.url.href);
    for (const [k, v] of Object.entries(params))
      v ? url.searchParams.set(k, v) : url.searchParams.delete(k);
    if (url.href !== page.url.href) goto(url, { replace: true, reset: false });
  }
  const search = $derived(page.url.searchParams.get("q") ?? "");

  /** URL params of the criteria, in a fixed order (also the canonical form used to compare two criteria) */
  const criteriaParams = (c: PickCriteria): Record<string, string | null> => ({
    players: c.players ? String(c.players) : null,
    minTime: c.minTime ? String(c.minTime) : null,
    maxTime: c.maxTime ? String(c.maxTime) : null,
    minWeight: c.minWeight ?? null,
    maxWeight: c.maxWeight ?? null,
    // Lists are comma-separated (`?tag=a,b`); a single value is still a valid old link
    tag: c.tags?.join(",") || null,
    mechanic: c.mechanicIds?.join(",") || null,
  });
  const CRITERIA_KEYS = Object.keys(criteriaParams({}));
  /** Criteria read from the URL; invalid values are ignored */
  function criteriaFromUrl(p: Pick<URLSearchParams, "get">): PickCriteria {
    const num = (k: string) => {
      const n = Number(p.get(k));
      return Number.isInteger(n) && n > 0 ? n : undefined;
    };
    const weight = (k: string) => {
      const w = p.get(k) as PickCriteria["minWeight"];
      return w && COMPLEXITIES.includes(w) ? w : undefined;
    };
    /** Comma-separated list; empty = absent */
    const list = <T,>(k: string, parse: (s: string) => T | undefined) => {
      const l = (p.get(k) ?? "").split(",").map((s) => parse(s.trim())).filter((v) => v !== undefined);
      return l.length ? l : undefined;
    };
    const c: PickCriteria = {
      players: num("players"),
      minTime: num("minTime"),
      maxTime: num("maxTime"),
      minWeight: weight("minWeight"),
      maxWeight: weight("maxWeight"),
      tags: list("tag", (s) => s || undefined),
      mechanicIds: list("mechanic", (s) => {
        const n = Number(s);
        return Number.isInteger(n) && n > 0 ? n : undefined;
      }),
    };
    return Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined));
  }
  const sameCriteria = (a: PickCriteria, b: PickCriteria) =>
    JSON.stringify(criteriaParams(a)) === JSON.stringify(criteriaParams(b));

  /**
   * Advanced search: the "What do we play?" criteria applied to the list. The URL is the source of truth; this state
   * mirrors it for the criteria panel, whose changes are written back to the URL.
   */
  let criteria = $state<PickCriteria>(criteriaFromUrl(page.url.searchParams));
  $effect(() => {
    const fromUrl = criteriaFromUrl(page.url.searchParams);
    if (!sameCriteria(fromUrl, untrack(() => $state.snapshot(criteria)))) criteria = fromUrl;
  });
  $effect(() => {
    const current = $state.snapshot(criteria);
    untrack(() => {
      if (!sameCriteria(current, criteriaFromUrl(page.url.searchParams)))
        setParams({ ...criteriaParams(current), page: null });
    });
  });
  /**
   * A signed-in user gets the criteria of their last visit back (unless the URL brings its own), and every change is
   * saved to the account
   */
  let criteriaRestored = false;
  $effect(() => {
    if (!user.account || criteriaRestored) return;
    criteriaRestored = true;
    const fromUrl = CRITERIA_KEYS.some((k) => page.url.searchParams.has(k));
    if (user.account.pickCriteria && !fromUrl) criteria = { ...user.account.pickCriteria };
  });
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    const current = $state.snapshot(criteria);
    if (!user.account || !criteriaRestored) return;
    if (
      JSON.stringify(current) ===
      JSON.stringify(user.account.pickCriteria ?? {})
    )
      return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(
      () => user.update({ pickCriteria: current }).catch(() => {}),
      800,
    );
    return () => clearTimeout(saveTimer);
  });
  const options = $derived(
    pickOptions(
      [...(library?.items ?? []), ...(scope === "all" ? bggGames : [])],
      i18n.locale,
    ),
  );
  const filtering = $derived(hasCriteria(criteria));
  /** The criteria panel, opened from the search bar */
  let criteriaOpen = $state(false);

  /** A supported game outside the collection, described with the catalogue data for the criteria */
  const asItem = (game: GameSummary): LibraryItem => ({
    kind: "game",
    name: game.name,
    minPlayers: game.players.min,
    maxPlayers: game.players.max,
    playingTime: game.duration.max,
    weight: game.complexity,
    rank: game.bggRank,
    tags: game.tags,
    year: game.released ? Number(game.released.slice(0, 4)) : undefined,
  });
  /** The data of an entry used by the criteria and the sort */
  const data = (e: Entry): LibraryItem => e.item ?? e.known ?? asItem(e.game!);
  const matches = (e: Entry) => !filtering || eligible(data(e), criteria);

  /**
   * Sort of the list; unknown values always go last, ties are broken by name. Popularity: the score of the chosen
   * rolling window (0 without activity), ties broken by BGG rank (unranked last) then by name.
   */
  type SortKey = "rank" | "popularity" | "name" | "year";
  /** Rank and popularity only make sense best first; name and year go both ways */
  const SORT_OPTIONS: { key: SortKey; desc: boolean }[] = [
    { key: "rank", desc: false },
    { key: "popularity", desc: true },
    { key: "name", desc: false },
    { key: "name", desc: true },
    { key: "year", desc: false },
    { key: "year", desc: true },
  ];
  const twoWays = (key: SortKey) => SORT_OPTIONS.filter((o) => o.key === key).length > 1;
  const SORT_STORAGE = "mm:gameSort";
  type Sort = { key: SortKey; desc: boolean; period: PopularityPeriod };
  function loadSort(): Sort {
    try {
      const saved = browser
        ? JSON.parse(localStorage.getItem(SORT_STORAGE) ?? "null")
        : null;
      // A sort no longer offered (removed key or direction) falls back to the default
      if (saved && SORT_OPTIONS.some((o) => o.key === saved.key && o.desc === !!saved.desc))
        return {
          key: saved.key,
          desc: !!saved.desc,
          period: POPULARITY_PERIODS.includes(saved.period)
            ? saved.period
            : "week",
        };
    } catch {
      // Unreadable storage: fall back to the default sort
    }
    return { key: "rank", desc: false, period: "week" };
  }
  /** The last sort chosen in this browser: the default when the URL has none */
  const savedSort = loadSort();
  /** The sort lives in the URL (`?sort=<key>:asc|desc`, `?period=` with the popularity sort); invalid values are ignored */
  const sort = $derived.by((): Sort => {
    const p = page.url.searchParams;
    const [key, dir] = (p.get("sort") ?? "").split(":");
    const option = SORT_OPTIONS.find((o) => o.key === key && o.desc === (dir === "desc"));
    const period = p.get("period") as PopularityPeriod;
    return {
      key: option?.key ?? savedSort.key,
      desc: option ? option.desc : savedSort.desc,
      period: POPULARITY_PERIODS.includes(period) ? period : savedSort.period,
    };
  });
  /** A new sort goes to the URL (back to the first page) and is remembered in this browser */
  function setSort(next: Partial<Sort>) {
    const value = { ...sort, ...next };
    try {
      localStorage.setItem(SORT_STORAGE, JSON.stringify(value));
    } catch {
      // Storage unavailable (private mode…): the sort just isn't remembered
    }
    setParams({
      sort: `${value.key}:${value.desc ? "desc" : "asc"}`,
      period: value.key === "popularity" ? value.period : null,
      page: null,
    });
  }
  /** The select holds key and direction together, as `<key>:asc` or `<key>:desc` */
  function changeSort(e: Event) {
    const [key, dir] = (e.currentTarget as HTMLSelectElement).value.split(":");
    setSort({ key: key as SortKey, desc: dir === "desc" });
  }

  /** Popularity scores of the chosen window, by game id; loaded with the popularity sort only */
  let popularity = $state(new Map<string, number>());
  $effect(() => {
    if (sort.key !== "popularity") return;
    const period = sort.period;
    let stale = false;
    api()
      .popularity(period)
      .then((res) => {
        if (!stale) popularity = new Map(res.entries.map((e) => [e.id, e.score]));
      })
      .catch(() => {
        // No scores: every game counts 0, the BGG rank orders them
      });
    return () => {
      stale = true;
    };
  });
  const gameId = (e: Entry) => e.game?.slug ?? e.item?.id ?? e.known?.id;

  const sortValue = (e: Entry): number | undefined => {
    const i = data(e);
    switch (sort.key) {
      case "rank":
        return i.rank;
      case "popularity": {
        const id = gameId(e);
        return (id && popularity.get(id)) || 0;
      }
      case "year":
        return i.year || undefined;
      default:
        return undefined;
    }
  };
  const byName = (a: Entry, b: Entry) =>
    a.name.localeCompare(b.name, i18n.locale);
  function compare(a: Entry, b: Entry): number {
    const dir = sort.desc ? -1 : 1;
    if (sort.key === "name") return dir * byName(a, b);
    const va = sortValue(a);
    const vb = sortValue(b);
    if (sort.key === "popularity")
      return (
        dir * (va! - vb!) ||
        (data(a).rank ?? Infinity) - (data(b).rank ?? Infinity) ||
        byName(a, b)
      );
    if (va === undefined || vb === undefined)
      return va === vb ? byName(a, b) : va === undefined ? 1 : -1;
    return dir * (va - vb) || byName(a, b);
  }

  const visible = $derived.by(() => {
    const q = fold(search.trim());
    return entries
      .filter(
        (e) =>
          (filter === "collection"
            ? !!e.item
            : filter === "favorites"
              ? isFavorite(e)
              : filter === "supported"
                ? !!e.game
                : true) &&
          (!q || fold(e.name).includes(q)) &&
          matches(e),
      )
      .sort(compare);
  });

  /**
   * Paging: only the first `limit` visible games are rendered; the "show more" button under the grid renders the
   * next page. Search, filters, criteria and sort always apply to the whole list.
   */
  const PAGE_SIZE = 24;
  /** Number of pages shown (`?page=`, 1 when absent or invalid) */
  const pages = $derived(
    Math.max(1, Math.floor(Number(page.url.searchParams.get("page"))) || 1),
  );
  const shown = $derived(visible.slice(0, pages * PAGE_SIZE));


  /** Removes the search, the filter and every criterion */
  function clearAll() {
    setParams({
      q: null,
      filter: null,
      page: null,
      ...Object.fromEntries(CRITERIA_KEYS.map((k) => [k, null])),
    });
  }

  function showMore() {
    setParams({ page: String(pages + 1) });
  }

  /** The active filters, shown as removable pills under the search bar */
  const pills = $derived.by(() => {
    const list: { key: string; label: string; remove: () => void }[] = [];
    const q = search.trim();
    if (q)
      list.push({
        key: "q",
        label: `"${q}"`,
        remove: () => setParams({ q: null, page: null }),
      });
    if (filter !== "all")
      list.push({
        key: "filter",
        label: t(`library.filter.${filter}`),
        remove: () => setFilter("all"),
      });
    const c = criteria;
    if (c.players)
      list.push({
        key: "players",
        label: `${t("pick.players")}: ${c.players}`,
        remove: () => (criteria.players = undefined),
      });
    if (c.minTime)
      list.push({
        key: "minTime",
        label: `${t("pick.minTime")}: ${c.minTime}`,
        remove: () => (criteria.minTime = undefined),
      });
    if (c.maxTime)
      list.push({
        key: "maxTime",
        label: `${t("pick.maxTime")}: ${c.maxTime}`,
        remove: () => (criteria.maxTime = undefined),
      });
    const weight = c.minWeight ?? c.maxWeight;
    if (weight)
      list.push({
        key: "weight",
        label: `${t("pick.complexity")}: ${t(`game.complexity.${weight}`)}`,
        remove: () => {
          criteria.minWeight = undefined;
          criteria.maxWeight = undefined;
        },
      });
    /** The list without `v`, absent once empty */
    const without = <T,>(l: T[] | undefined, v: T) => {
      const next = l?.filter((x) => x !== v);
      return next?.length ? next : undefined;
    };
    for (const tag of c.tags ?? [])
      list.push({
        key: `tag:${tag}`,
        label: `${t("pick.tag")}: ${tagLabel(tag)}`,
        remove: () => (criteria.tags = without(criteria.tags, tag)),
      });
    for (const id of c.mechanicIds ?? [])
      list.push({
        key: `mechanic:${id}`,
        label: `${t("pick.mechanic")}: ${mechanicLabel(options.mechanics.find((m) => m.id === id) ?? { id, name: String(id) })}`,
        remove: () => (criteria.mechanicIds = without(criteria.mechanicIds, id)),
      });
    return list;
  });

  /**
   * Autocomplete of the search box: the best matches among the visible games (same filters and criteria as the
   * grid); picking one opens its page, typing keeps filtering the grid.
   */
  const SUGGESTIONS_ID = "game-browser-suggestions";
  let suggestOpen = $state(false);
  let activeSuggestion = $state(-1);
  const toSuggestion = (e: Entry): GameSuggestion | undefined => {
    const s = e.game
      ? catalogSuggestion(e.game)
      : bggSuggestion((e.item ?? e.known)!);
    return s && { ...s, key: e.key };
  };
  const suggestions = $derived(
    search.trim()
      ? suggest(
          visible.map(toSuggestion).filter((s): s is GameSuggestion => !!s),
          search,
          i18n.locale,
        )
      : [],
  );
  const showSuggestions = $derived(suggestOpen && suggestions.length > 0);

  $effect(() => {
    if (activeSuggestion >= suggestions.length) activeSuggestion = -1;
  });

  function openSuggestion(s: GameSuggestion | undefined) {
    if (!s) return;
    suggestOpen = false;
    goto(s.href);
  }

  function onSearchKeydown(e: KeyboardEvent) {
    const n = suggestions.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!n) return;
      e.preventDefault();
      suggestOpen = true;
      activeSuggestion =
        e.key === "ArrowDown"
          ? (activeSuggestion + 1) % n
          : (activeSuggestion - 1 + n) % n;
    } else if (e.key === "Enter" && showSuggestions && activeSuggestion >= 0) {
      e.preventDefault();
      openSuggestion(suggestions[activeSuggestion]);
    } else if (e.key === "Escape" && showSuggestions) {
      // Close the list first; a second Escape clears the search (native behaviour)
      e.preventDefault();
      suggestOpen = false;
      activeSuggestion = -1;
    }
  }

  /** "Pick for me": a random game among the visible ones, shown in a modal; dropped when filters hide it */
  let pickedKey = $state<string>();
  const picked = $derived(visible.find((e) => e.key === pickedKey));
  let pickDialog = $state<HTMLDialogElement>();
  /** Full-size image of the picked game (database `image`, only on the single-item route); the thumbnail until then */
  let pickImage = $state<{ key: string; src?: string }>();
  $effect(() => {
    const key = pickedKey;
    const id = picked && entryId(picked);
    if (!key || !id) return;
    api()
      .bggItem(id)
      .then(
        (item) => pickedKey === key && (pickImage = { key, src: item.bgg?.image }),
        () => {},
      );
  });

  function pickForMe() {
    const others =
      visible.length > 1 ? visible.filter((e) => e.key !== pickedKey) : visible;
    pickedKey = others[Math.floor(Math.random() * others.length)]?.key;
    if (!pickDialog?.open) pickDialog?.showModal();
  }
</script>

<h1>{t(scope === "all" ? "search.title" : "library.title")}</h1>

{#if scope === "all"}
  {#if user.ready && !user.owner}
    <p class="card muted">{@html t("search.needUser")}</p>
  {/if}
{:else if user.account}
  <div class="row card">
    {#if user.account.bggUsername}
      <span
        >{t("library.linkedBgg", { username: user.account.bggUsername })}</span
      >
      <button
        type="button"
        class="ghost"
        disabled={loading}
        onclick={() => run(() => api().syncBgg(user.owner))}
      >
        {loading ? t("library.syncing") : t("library.sync")}
      </button>
    {:else}
      <span class="muted">{@html t("library.linkBggHint")}</span>
    {/if}
    {#if library?.syncedAt}
      <span class="muted"
        >{t("library.lastSync", {
          date: new Date(library.syncedAt).toLocaleString(i18n.locale),
        })}</span
      >
    {/if}
  </div>
{:else if user.ready}
  <form class="row card" onsubmit={save}>
    <label>
      {t("library.username")}
      <input
        bind:value={username}
        placeholder={t("library.usernamePlaceholder")}
        required
      />
    </label>
    <button type="submit">{t("library.use")}</button>
    {#if user.owner}
      <button
        type="button"
        class="ghost"
        disabled={loading}
        onclick={() => run(() => api().syncBgg(user.owner))}
      >
        {loading ? t("library.syncing") : t("library.sync")}
      </button>
    {/if}
    {#if library?.syncedAt}
      <span class="muted"
        >{t("library.lastSync", {
          date: new Date(library.syncedAt).toLocaleString(i18n.locale),
        })}</span
      >
    {/if}
  </form>
{/if}
{#if error}<p class="error" role="alert">{error}</p>{/if}

<div class="row heading">
  <h2>{t("library.games")} <span class="muted">({visible.length})</span></h2>
  {#if library}
    <div class="row filters" role="group" aria-label={t("library.games")}>
      {#each FILTERS as f (f)}
        <button
          type="button"
          class:ghost={filter !== f}
          aria-pressed={filter === f}
          aria-label={f === "favorites" ? t("library.filter.favorites") : undefined}
          title={f === "favorites" ? t("library.filter.favorites") : undefined}
          onclick={() => setFilter(f)}
        >
          {f === "favorites" ? "★" : t(`library.filter.${f}`)}
        </button>
      {/each}
    </div>
  {/if}
</div>

<div class="row toolbar">
  <div class="combobox">
    <input
      class="search"
      type="search"
      role="combobox"
      autocomplete="off"
      spellcheck="false"
      value={search}
      oninput={(e) => {
        setParams({ q: e.currentTarget.value || null, page: null });
        suggestOpen = true;
        activeSuggestion = -1;
      }}
      onfocus={() => (suggestOpen = true)}
      onblur={() => (suggestOpen = false)}
      onkeydown={onSearchKeydown}
      placeholder={t("library.searchPlaceholder")}
      aria-label={t("library.search")}
      aria-expanded={showSuggestions}
      aria-controls={SUGGESTIONS_ID}
      aria-autocomplete="list"
      aria-activedescendant={showSuggestions && activeSuggestion >= 0
        ? optionId(SUGGESTIONS_ID, activeSuggestion)
        : undefined}
    />
    <div class="suggestions" hidden={!showSuggestions}>
      <GameSuggestions
        id={SUGGESTIONS_ID}
        label={t("library.search")}
        {suggestions}
        bind:active={activeSuggestion}
        onselect={openSuggestion}
      />
    </div>
  </div>
  <button
    type="button"
    class="ghost"
    class:active={filtering}
    aria-expanded={criteriaOpen}
    aria-controls="pick-criteria"
    onclick={() => (criteriaOpen = !criteriaOpen)}
  >
    {criteriaOpen ? "▾" : "▸"}
    {t("pick.title")}
  </button>
  <button type="button" disabled={!visible.length} onclick={pickForMe}
    >{t("library.pickForMe")}</button
  >
</div>

{#if pills.length}
  <ul class="pills" aria-label={t("library.activeFilters")}>
    {#each pills as pill (pill.key)}
      <li class="pill">
        <span>{pill.label}</span>
        <button
          type="button"
          onclick={pill.remove}
          aria-label={t("library.removeFilter", { filter: pill.label })}
          title={t("library.removeFilter", { filter: pill.label })}>✕</button
        >
      </li>
    {/each}
  </ul>
{/if}

{#if criteriaOpen}
  <div id="pick-criteria" class="card stack picker">
    <PickCriteriaFields bind:criteria {options} heading={false} />
  </div>
{/if}

<div class="row sort-bar">
  <label class="row sort">
    {t("library.sortBy")}
    <select value="{sort.key}:{sort.desc ? 'desc' : 'asc'}" onchange={changeSort}>
      {#each SORT_OPTIONS as { key, desc } (`${key}:${desc}`)}
        <option value="{key}:{desc ? 'desc' : 'asc'}"
          >{t(`library.sort.${key}`)}{twoWays(key) ? (desc ? " ↓" : " ↑") : ""}</option
        >
      {/each}
    </select>
  </label>
  {#if sort.key === "popularity"}
    <label class="row sort">
      {t("library.popularityPeriod")}
      <select
        value={sort.period}
        onchange={(e) => setSort({ period: e.currentTarget.value as PopularityPeriod })}
      >
        {#each POPULARITY_PERIODS as period (period)}
          <option value={period}>{t(`library.period.${period}`)}</option>
        {/each}
      </select>
    </label>
  {/if}
</div>

<!-- A click on the backdrop (outside the panel) closes the dialog -->
<dialog
  bind:this={pickDialog}
  class="pick-dialog"
  aria-labelledby="pick-dialog-title"
  onclick={(e) => e.target === pickDialog && pickDialog.close()}
>
  {#if picked}
    {@const id = entryId(picked)}
    {@const src =
      (pickImage?.key === pickedKey && pickImage?.src) ||
      picked.game?.thumbnail ||
      picked.item?.thumbnail}
    <button type="button" class="close" onclick={() => pickDialog?.close()}
      aria-label={t("game.description.close")}>✕</button
    >
    <!-- Keyed so the halo animation replays on every new pick -->
    {#key pickedKey}
      <div class="pick-result">
        <p id="pick-dialog-title" class="pick-title">
          {t("library.picked")} <strong>{picked.name}</strong>
        </p>
        {#if src}
          <img class="pick-cover halo" {src} alt={picked.name} width="220" height="220" />
        {/if}
        <div class="row pick-actions">
          {#if id}
            <a
              class="button halo"
              href="/games/{id}/play{criteria.players
                ? `?players=${criteria.players}`
                : ''}"
              >{t(inProgress.has(id) ? "game.continueGame" : "game.newGame")}</a
            >
          {/if}
          <button type="button" class="ghost" onclick={pickForMe}
            >{t("library.pickForMe")}</button
          >
        </div>
      </div>
    {/key}
  {/if}
</dialog>

{#if !visible.length}
  {#if scope === "collection" && !entries.length && !loading}
    <p class="muted">
      {@html t(user.owner ? "library.emptyCollection" : "library.needUser")}
    </p>
  {:else}
    <p class="muted">
      {search.trim()
        ? t("library.noSearchMatch", { q: search.trim() })
        : filtering
          ? t("pick.noMatch")
          : t("library.empty")}
    </p>
  {/if}
{/if}

<div class="grid">
  {#each shown as entry (entry.key)}
    {@const game = entry.game}
    {@const item = entry.item ?? entry.known}
    {@const weight = item?.weight ?? game?.complexity}
    {@const rank = item?.rank ?? game?.bggRank}
    {@const href = game
      ? `/games/${game.slug}`
      : (item?.id ?? item?.bggId)
        ? `/games/${item?.id ?? item?.bggId}`
        : undefined}
    {@const id = entryId(entry)}
    <article
      class="card stack"
      class:unsupported={!game}
      class:picked={entry.key === pickedKey}
      id={entry.key === pickedKey ? "picked" : undefined}
    >
      {#if isFavorite(entry)}
        <span class="favorite" role="img" aria-label={t("library.favorite")} title={t("library.favorite")}>★</span>
      {/if}
      <div class="actions">
        <GameActionsMenu
          {id}
          name={entry.name}
          {library}
          onlibrary={(lib) => (library = lib)}
          onend={() => (inProgress = new Set(sessionSlugs()))}
        />
      </div>
      {#if game?.thumbnail || item?.thumbnail}
        {@const src = game?.thumbnail ?? item?.thumbnail}
        {@const alt = game?.name ?? entry.name}
        {#if href}
          <a class="cover-link" {href} tabindex="-1" aria-hidden="true">
            <img class="cover" {src} {alt} loading="lazy" width="220" height="165" />
          </a>
        {:else}
          <img class="cover" {src} {alt} loading="lazy" width="220" height="165" />
        {/if}
      {/if}
      <div class="info">
        {#if game}
          <a {href}><strong>{game.name}</strong></a>
          <div class="muted">
            {t("common.playersRange", { ...game.players })} · {t(
              "common.durationRange",
              { ...game.duration },
            )}
          </div>
        {:else if item}
          {#if href}
            <!-- Game id from the database; BGG id for rows saved before ids existed -->
            <a {href}><strong>{item.name}</strong></a>
          {:else}
            <strong>{item.name}</strong>
          {/if}
          <div class="muted">
            {#if item.minPlayers}{t("common.playersShort", {
                min: item.minPlayers,
                max: item.maxPlayers ?? item.minPlayers,
              })}{/if}
            {#if item.playingTime}
              · {t("common.duration", { n: item.playingTime })}{/if}
          </div>
        {/if}
        {#if rank}
          <div class="muted">{t("library.bggRank", { n: rank })}</div>
        {/if}
        {#if weight}
          <div class="complexity"><ComplexityLevel level={weight} /></div>
        {/if}
      </div>
      <GameFeatures features={game?.features || []} />
      {#if entry.item || (id && inProgress.has(id))}
        <div class="badges">
          {#if entry.item}
            <span class="muted">✓ {t("library.inCollection")}</span>
          {/if}
          {#if id && inProgress.has(id)}
            <span class="muted">{t("library.inProgress")}</span>
          {/if}
        </div>
      {/if}
    </article>
  {/each}
</div>

{#if shown.length < visible.length}
  <div class="more">
    <span class="muted" role="status"
      >{t("library.showing", { n: shown.length, total: visible.length })}</span
    >
    <button type="button" class="ghost" onclick={showMore}
      >{t("library.showMore")}</button
    >
  </div>
{/if}

<style>
  .more {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    margin: 1.5rem 0;
  }
  fieldset {
    border: none;
    padding: 0;
    margin: 0;
  }
  .heading {
    justify-content: space-between;
  }
  .picker {
    margin: 0 0 0.75rem;
  }
  /* Inset ring instead of a thicker border, so the active button keeps the same height */
  button.active {
    box-shadow: inset 0 0 0 1px var(--accent);
    font-weight: 600;
  }
  .toolbar {
    margin-bottom: 0.75rem;
  }
  .sort {
    gap: 0.4rem;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin: 0 0 0.75rem;
    padding: 0;
    list-style: none;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.15rem 0.25rem 0.15rem 0.7rem;
    border: 1px solid var(--accent);
    border-radius: 999px;
    font-size: 0.85rem;
  }
  .pills .clear {
    padding: 0.15rem 0.7rem;
    font-size: 0.85rem;
  }
  .pill button {
    padding: 0.1rem 0.4rem;
    border: none;
    border-radius: 999px;
    background: none;
    color: var(--text);
    line-height: 1;
    cursor: pointer;
  }
  .pill button:hover,
  .pill button:focus-visible {
    background: color-mix(in srgb, var(--accent) 20%, transparent);
  }
  /* Labels shrink their text; the select keeps the regular size to match the buttons beside it */
  .sort select {
    font-size: 1rem;
  }
  .sort-bar {
    margin-bottom: 0.75rem;
  }
  .combobox {
    position: relative;
    flex: 1;
    min-width: 12rem;
    max-width: 24rem;
  }
  .search {
    width: 100%;
  }
  /* Phones: one line per group — filters, search, actions, sort */
  @media (max-width: 640px) {
    .heading { row-gap: 0.25rem; }
    .heading h2 { margin-bottom: 0; }
    /* Filters scroll sideways on one line instead of wrapping, edge to edge of the page padding */
    .filters {
      flex: 0 0 calc(100% + 2.5rem);
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: none;
      margin: 0 -1.25rem;
      padding: 0.25rem 1.25rem;
    }
    .filters button { flex: none; white-space: nowrap; padding: 0.3rem 0.8rem; font-size: 0.9rem; }
    /* Stretch: the two action buttons keep one height when a label wraps */
    .toolbar { row-gap: 0.6rem; align-items: stretch; }
    .combobox { flex-basis: 100%; max-width: none; }
    .toolbar > button { flex: 1; }
    .sort-bar { padding-top: 0.6rem; border-top: 1px solid var(--border); }
    .sort-bar > .sort:first-child { flex: 1; }
    .sort-bar select { flex: 1; }
  }
  .suggestions {
    position: absolute;
    z-index: 10;
    top: calc(100% + 4px);
    left: 0;
    width: max(100%, min(28rem, calc(100vw - 2rem)));
    padding: 0.4rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: 0 8px 24px rgb(0 0 0 / 0.15);
  }
  .suggestions[hidden] {
    display: none;
  }
  .pick-dialog {
    position: relative;
    width: min(420px, calc(100vw - 2rem));
    margin: auto;
    padding: 1.5rem 1.25rem 1.25rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 12px 40px rgb(0 0 0 / 0.2);
  }
  .pick-dialog::backdrop {
    background: rgb(0 0 0 / 0.45);
  }
  .pick-dialog .close {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    padding: 0.2rem 0.5rem;
    border: none;
    background: none;
    color: var(--text);
    font-size: 1.1rem;
    line-height: 1;
    cursor: pointer;
  }
  .pick-result {
    display: grid;
    justify-items: center;
    gap: 1.25rem;
    text-align: center;
  }
  .pick-title {
    margin: 0;
    font-size: 1.2rem;
  }
  .pick-title strong {
    display: block;
    font-size: 1.5rem;
  }
  .pick-cover {
    max-width: 100%;
    height: auto;
    max-height: 260px;
    width: auto;
    object-fit: contain;
    border-radius: 10px;
  }
  .pick-actions {
    justify-content: center;
  }
  .halo {
    animation:
      pick-pop 0.5s ease-out,
      pick-halo 2s ease-in-out 0.5s infinite;
  }
  @keyframes pick-pop {
    from {
      transform: scale(0.6);
      opacity: 0;
    }
  }
  @keyframes pick-halo {
    0%,
    100% {
      box-shadow: 0 0 8px 2px color-mix(in srgb, var(--accent) 45%, transparent);
    }
    50% {
      box-shadow: 0 0 28px 10px color-mix(in srgb, var(--accent) 70%, transparent);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .halo {
      animation: none;
      box-shadow: 0 0 16px 4px color-mix(in srgb, var(--accent) 55%, transparent);
    }
  }
  article {
    position: relative;
  }
  /* The ⋮ menu sits over the top-right corner of the card */
  .actions {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    /* Above the cover link, whose hover opacity creates a stacking context painted later */
    z-index: 1;
  }
  /* An open menu must also cover the cards that follow */
  .actions:has(:global(.popup)) {
    z-index: 2;
  }
  .actions :global(.toggle) {
    background: var(--surface);
  }
  /* Room for the ⋮ menu when the card has no cover */
  article:not(:has(.cover)) .info {
    padding-right: 2rem;
  }
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
  }
  /* Favorite star over the top-left corner, mirroring the ⋮ menu */
  .favorite {
    position: absolute;
    top: 0.5rem;
    left: 0.5rem;
    z-index: 1;
    padding: 0 0.3rem;
    border-radius: 999px;
    background: var(--surface);
    color: var(--accent);
    font-size: 1.25rem;
    line-height: 1.4;
  }
  /* Room for the star when the card has no cover */
  article:has(.favorite):not(:has(.cover)) .info {
    padding-left: 2rem;
  }
  article.picked {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .hint {
    margin: 0;
    font-size: 0.85rem;
  }
  .complexity {
    font-size: 0.85rem;
  }
  img {
    object-fit: cover;
    border-radius: 6px;
  }
  .cover-link {
    display: block;
    border-radius: 6px;
    transition: opacity 0.15s;
  }
  .cover-link:hover {
    opacity: 0.85;
  }
  img.cover {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 4 / 3;
    object-fit: contain;
    background: var(--bg);
  }
</style>
