<script lang="ts">
  import { t } from "#lib/i18n/index.svelte.ts";
  import type { GameFeature } from "@meeple-marshal/shared";

  let { features }: { features: GameFeature[] } = $props();

  /** Stroke icons on a 24×24 grid (one or more path `d` values each) */
  const ICONS: Record<GameFeature, string[]> = {
    // open book
    rules: [
      "M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z",
      "M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z",
    ],
    // checklist
    setup: [
      "M3 6l2 2 3-3",
      "M3 13l2 2 3-3",
      "M3 20h5",
      "M12 6h9",
      "M12 13h9",
      "M12 20h9",
    ],
    // compass
    playAids: [
      "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z",
      "M16.2 7.8l-2.1 6.3-6.3 2.1 2.1-6.3z",
    ],
    // trophy
    score: [
      "M6 9H4a2 2 0 0 1 0-4h2",
      "M18 9h2a2 2 0 0 0 0-4h-2",
      "M6 3h12v6a6 6 0 0 1-12 0z",
      "M12 15v4",
      "M8 21h8",
    ],
    // robot
    automa: [
      "M5 8h14v12H5z",
      "M12 8V4",
      "M10 4h4",
      "M9 13v1",
      "M15 13v1",
      "M2 13v3",
      "M22 13v3",
    ],
  };
</script>

<ul class="features" aria-label={t("game.features.title")}>
  {#each features as feature (feature)}
    {@const label = t(`game.features.${feature}`)}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <li tabindex="0" data-tooltip={label}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        {#each ICONS[feature] as d (d)}<path {d} />{/each}
      </svg>
      <span class="sr-only">{label}</span>
    </li>
  {/each}
</ul>

<style>
  .features {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    color: var(--accent);
    background: var(--surface);
  }
  li {
    position: relative;
  }
  li::after {
    content: attr(data-tooltip);
    position: absolute;
    bottom: calc(100% + 6px);
    left: 50%;
    transform: translate(-50%, 4px);
    padding: 0.25rem 0.5rem;
    border-radius: 6px;
    background: var(--text, #222);
    color: var(--surface, #fff);
    font-size: 0.75rem;
    line-height: 1.2;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transition:
      opacity 0.12s,
      transform 0.12s;
    z-index: 10;
  }
  li:hover::after,
  li:focus-visible::after {
    opacity: 1;
    transform: translate(-50%, 0);
  }
  li:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
</style>
