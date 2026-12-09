import { Injectable } from '@nestjs/common';
import { DEFAULT_LOCALE, type Locale, LOCALES, type RuleSearchHit, type RuleSection } from '@meeple-marshal/shared';
import MiniSearch, { type SearchResult } from 'minisearch';
import { GamesService } from '../games/games.service.js';

/** Lowercase without accents: "déplacé" finds "deplace" and the other way round. */
const normalize = (term: string) =>
  term.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Stop words per language (already without accents, like the indexed terms). */
const STOP_WORD_LISTS: Record<Locale, string> = {
  fr: 'le la les un une des de du d l et ou a au aux en est sont pour par sur dans ne pas que qui se sa son ses ce cette il elle on vous votre vos',
  en: 'the a an and or of to in on at for by is are be it its this that with as from your you not no if then',
  de: 'der die das den dem des ein eine einen einem einer und oder zu im in am an auf fur mit von ist sind es sie er ihr ihre nicht kein wenn dann',
  es: 'el la los las un una unos unas de del y o a al en es son por para con su sus se que no lo le les si este esta',
};
const STOP_WORDS = Object.fromEntries(LOCALES.map((l) => [l, new Set(STOP_WORD_LISTS[l].split(' '))])) as Record<
  Locale,
  Set<string>
>;

/**
 * Plain text of a markdown section, for indexing and snippets. Hyphens are only removed as markdown syntax
 * (list markers, horizontal rules, table separators) so that "-1" and "2-player" survive.
 */
export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, ' ')
    .replace(/-{3,}/g, ' ')
    .replace(/[*_`>#|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function snippet(text: string, terms: string[], size = 160): string {
  const plain = normalize(text);
  const positions = terms.map((t) => plain.indexOf(normalize(t))).filter((i) => i >= 0);
  const at = positions.length ? Math.min(...positions) : 0;
  const start = Math.max(0, at - size / 3);
  const end = Math.min(text.length, start + size);
  return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}

/**
 * Search indexes kept at once. Every game and language indexed at start-up filled the 256 MB heap of production
 * (BLK-058): an index is built on the first search of its game and language, the least recently used dropped.
 */
export const MAX_INDEXES = 20;

type RulesIndex = { index: MiniSearch<RuleSection & { plain: string }>; sections: Map<string, RuleSection & { plain: string }> };

function buildIndex(rules: RuleSection[], lang: Locale): RulesIndex {
  const stopWords = STOP_WORDS[lang];
  const index = new MiniSearch<RuleSection & { plain: string }>({
    fields: ['title', 'plain'],
    storeFields: ['id', 'module'],
    processTerm: (term) => {
      const t = normalize(term);
      return stopWords.has(t) ? null : t;
    },
    searchOptions: { prefix: true, fuzzy: 0.2, boost: { title: 3 }, combineWith: 'AND' },
  });
  const docs = rules.map((r) => ({ ...r, plain: stripMarkdown(r.markdown) }));
  index.addAll(docs);
  return { index, sections: new Map(docs.map((d) => [d.id, d])) };
}

@Injectable()
export class RulesService {
  /** Key `<slug>:<lang>`, least recently used first */
  private indexes = new Map<string, RulesIndex>();

  constructor(private readonly games: GamesService) {
    games.onReload(() => this.indexes.clear());
  }

  /** Indexes kept, least recently used first (for tests) */
  indexedKeys(): string[] {
    return [...this.indexes.keys()];
  }

  private indexOf(slug: string, locale: Locale): RulesIndex | undefined {
    const key = `${slug}:${locale}`;
    let entry = this.indexes.get(key);
    if (entry) this.indexes.delete(key); // set again below: now the most recently used
    else {
      const game = this.games.all().get(slug)?.[locale];
      if (!game) return undefined;
      entry = buildIndex(game.rules, game.rulesLocale);
      if (this.indexes.size >= MAX_INDEXES) this.indexes.delete(this.indexes.keys().next().value!);
    }
    this.indexes.set(key, entry);
    return entry;
  }

  /**
   * `modules`: limits to the rules of the game and of these modules (absent = every module).
   */
  search(slug: string, query: string, limit = 10, locale: Locale = DEFAULT_LOCALE, modules?: string[]): RuleSearchHit[] {
    if (!query.trim()) return [];
    const entry = this.indexOf(slug, locale);
    if (!entry) return [];
    const filter = modules && ((r: SearchResult) => !r.module || modules.includes(r.module as string));
    let results = entry.index.search(query, { filter });
    // When no result contains every word, widen to any of them
    if (!results.length) results = entry.index.search(query, { combineWith: 'OR', filter });
    return results.slice(0, limit).map((r) => {
      const s = entry.sections.get(r.id as string)!;
      return {
        id: s.id,
        title: s.title,
        chapter: s.chapter,
        ...(s.module && { module: s.module }),
        snippet: snippet(s.plain, r.terms),
        score: Math.round(r.score * 100) / 100,
      };
    });
  }
}
