import { Injectable } from '@nestjs/common';
import { DEFAULT_LOCALE, type Locale, LOCALES, type RuleSearchHit, type RuleSection } from '@ubc/shared';
import MiniSearch, { type SearchResult } from 'minisearch';
import { GamesService } from '../games/games.service.js';

/** Minuscules sans accents : « déplacé » trouve « deplace » et inversement. */
const normalize = (term: string) =>
  term.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Mots vides par langue (déjà sans accents, comme les termes indexés). */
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

@Injectable()
export class RulesService {
  /** Un index par jeu et par langue, clé `<slug>:<langue>` */
  private indexes = new Map<string, { index: MiniSearch<RuleSection & { plain: string }>; sections: Map<string, RuleSection & { plain: string }> }>();

  constructor(games: GamesService) {
    games.onReload((all) => {
      this.indexes.clear();
      for (const [slug, versions] of all) {
        for (const locale of LOCALES) {
          const game = versions[locale];
          this.indexGame(`${slug}:${locale}`, game.rules, game.rulesLocale);
        }
      }
    });
  }

  private indexGame(key: string, rules: RuleSection[], lang: Locale) {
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
    this.indexes.set(key, { index, sections: new Map(docs.map((d) => [d.id, d])) });
  }

  /**
   * `modules` : limite aux règles du jeu et à celles de ces modules (absent = tous les modules).
   */
  search(slug: string, query: string, limit = 10, locale: Locale = DEFAULT_LOCALE, modules?: string[]): RuleSearchHit[] {
    const entry = this.indexes.get(`${slug}:${locale}`);
    if (!entry || !query.trim()) return [];
    const filter = modules && ((r: SearchResult) => !r.module || modules.includes(r.module as string));
    let results = entry.index.search(query, { filter });
    // Si aucun résultat ne contient tous les mots, on élargit à n'importe lequel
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
