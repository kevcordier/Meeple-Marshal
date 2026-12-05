import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { type BggDetails, type BggLink, type Complexity, complexityFromWeight, type LibraryItem, type LibraryItemKind } from '@meeple-marshal/shared';
import { XMLParser } from 'fast-xml-parser';
import { AppException } from '../common/i18n.js';
import { tagsFromBgg } from './bgg-tags.js';

const bad = (key: ConstructorParameters<typeof AppException>[1], params?: Record<string, string | number>) =>
  new AppException(HttpStatus.BAD_GATEWAY, key, params);

const BASE = 'https://boardgamegeek.com/xmlapi2';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  // Frequent in BGG descriptions
  mdash: '\u2014',
  ndash: '\u2013',
  hellip: '\u2026',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201c',
  rdquo: '\u201d',
  laquo: '\u00ab',
  raquo: '\u00bb',
  bull: '\u2022',
  middot: '\u00b7',
  times: '\u00d7',
  deg: '\u00b0',
  copy: '\u00a9',
  reg: '\u00ae',
  trade: '\u2122',
  eacute: '\u00e9',
  egrave: '\u00e8',
  agrave: '\u00e0',
  ouml: '\u00f6',
  uuml: '\u00fc',
  auml: '\u00e4',
  szlig: '\u00df',
};

/**
 * Decodes the HTML entities BGG leaves in its texts after XML parsing (e.g. `Aeon&#039;s End`): the XML parser only
 * handles the XML ones, and BGG double-encodes numeric references. Unknown entities are kept as they are.
 */
export function decodeEntities(text: string): string {
  return text.replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] !== '#') return NAMED[code.toLowerCase()] ?? match;
    const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
  });
}

interface XmlItem {
  objectid: string;
  subtype: string;
  name?: { '#text'?: string } | string;
  yearpublished?: number;
  thumbnail?: string;
  stats?: {
    minplayers?: number;
    maxplayers?: number;
    playingtime?: number;
    minplaytime?: number;
    maxplaytime?: number;
    rating?: { ranks?: { rank?: XmlRank[] } };
  };
}

interface XmlRank {
  type?: string;
  name?: string;
  value?: string;
}

/** Overall BGG rank of an item (`subtype` rank: "boardgame" or "boardgameexpansion"), undefined when "Not Ranked" */
export const overallRank = (ranks: XmlRank[] = []) => num(ranks.find((r) => r.type === 'subtype')?.value);

/** An attribute-only element of the `thing` endpoint (`<minplayers value="2"/>`) */
type XmlValue = { value?: string };

interface XmlThing {
  id: string;
  type?: string;
  thumbnail?: string;
  image?: string;
  description?: string;
  /** One element, or several (primary name + alternate names) */
  name?: (XmlValue & { type?: string }) | (XmlValue & { type?: string })[];
  yearpublished?: XmlValue;
  minplayers?: XmlValue;
  maxplayers?: XmlValue;
  playingtime?: XmlValue;
  minplaytime?: XmlValue;
  maxplaytime?: XmlValue;
  minage?: XmlValue;
  /** `inbound="true"` on the `boardgameexpansion` link of an expansion to its base game */
  link?: { type: string; id: string; value: string; inbound?: string }[];
  statistics?: {
    ratings?: {
      average?: XmlValue;
      bayesaverage?: XmlValue;
      usersrated?: XmlValue;
      averageweight?: XmlValue;
      ranks?: { rank?: XmlRank[] };
    };
  };
}

/** BGG `thing` types the app imports */
const THING_KINDS: Record<string, LibraryItemKind> = { boardgame: 'game', boardgameexpansion: 'expansion' };

/** Game data only found on the BGG `thing` endpoint */
export interface ThingDetails {
  /** From the BGG average weight */
  weight?: Complexity;
  /** App tags matching the BGG families, categories and mechanics */
  tags: string[];
  mechanics: BggLink[];
  bgg: BggDetails;
  /**
   * BGG ids of the base games of an expansion (its inbound `boardgameexpansion` links): read at sync to link the
   * expansion to the base games already saved (`games_relations` expansion), never stored as such. Absent when none.
   */
  baseGameIds?: number[];
  /**
   * BGG ids of the games this one reimplements (`reimplements`) and of the games reimplementing it
   * (`reimplementedBy`), from its `boardgameimplementation` links: read at sync to link the rows already saved
   * (`games_relations`, type `reimplementation`), never stored as such. Absent when none.
   */
  implementations?: { reimplements: number[]; reimplementedBy: number[] };
}

/** A BGG game or expansion as read from BGG, with the BGG ids of its base games and re-editions */
export type BggItem = LibraryItem & Pick<ThingDetails, 'baseGameIds' | 'implementations'>;

/**
 * Re-edition links of an item: `inbound="true"` marks the games it reimplements (e.g. Brass: Birmingham → Brass:
 * Lancashire), the other links the games reimplementing it (Brass: Birmingham ← Brass: Pittsburgh)
 */
function implementations(t: XmlThing): ThingDetails['implementations'] {
  const all = (t.link ?? []).filter((l) => l.type === 'boardgameimplementation');
  const ids = (inbound: boolean) => [...new Set(all.filter((l) => (l.inbound === 'true') === inbound).map((l) => Number(l.id)))];
  return all.length ? { reimplements: ids(true), reimplementedBy: ids(false) } : undefined;
}

/** Base games of an expansion: its inbound `boardgameexpansion` links */
const baseGameIds = (t: XmlThing): number[] =>
  t.type === 'boardgameexpansion'
    ? [...new Set((t.link ?? []).filter((l) => l.type === 'boardgameexpansion' && l.inbound === 'true').map((l) => Number(l.id)))]
    : [];

const links = (t: XmlThing, ...types: string[]): BggLink[] =>
  (t.link ?? []).filter((l) => types.includes(l.type)).map((l) => ({ id: Number(l.id), name: decodeEntities(l.value) }));

const names = (t: XmlThing) => (Array.isArray(t.name) ? t.name : t.name ? [t.name] : []);

/** Rounded to 2 decimals; undefined when 0 (nobody voted) */
const score = (v: XmlValue | undefined) => {
  const n = num(v?.value);
  return n === undefined ? undefined : Math.round(n * 100) / 100;
};

/** A BGG description as plain text: entities decoded, at most one blank line between paragraphs */
export const bggDescription = (text: string | undefined) => {
  const plain = text && decodeEntities(text).replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return plain || undefined;
};

/** Everything else the `thing` endpoint says about an item (see `BggDetails`) */
function bggDetails(t: XmlThing): BggDetails {
  const ratings = t.statistics?.ratings;
  const unique = (list: string[]) => [...new Set(list)];
  return {
    description: bggDescription(t.description),
    image: t.image?.trim() || undefined,
    minAge: num(t.minage?.value),
    alternateNames: unique(names(t).filter((n) => n.type === 'alternate' && n.value).map((n) => decodeEntities(n.value!))),
    designers: unique(links(t, 'boardgamedesigner').map((l) => l.name)),
    artists: unique(links(t, 'boardgameartist').map((l) => l.name)),
    publishers: unique(links(t, 'boardgamepublisher').map((l) => l.name)),
    categories: links(t, 'boardgamecategory'),
    families: links(t, 'boardgamefamily'),
    averageRating: score(ratings?.average),
    bayesAverage: score(ratings?.bayesaverage),
    ratingsCount: num(ratings?.usersrated?.value),
    averageWeight: score(ratings?.averageweight),
  };
}

function thingDetails(t: XmlThing): ThingDetails {
  const bases = baseGameIds(t);
  const impl = implementations(t);
  return {
    // 0 when nobody voted
    weight: complexityFromWeight(num(t.statistics?.ratings?.averageweight?.value)),
    tags: tagsFromBgg(links(t, 'boardgamecategory', 'boardgamemechanic', 'boardgamefamily').map((l) => l.name)),
    mechanics: links(t, 'boardgamemechanic'),
    bgg: bggDetails(t),
    ...(bases.length > 0 && { baseGameIds: bases }),
    ...(impl && { implementations: impl }),
  };
}

/** Maximum ids per `thing` request accepted by BGG */
export const THING_BATCH = 20;

/** Minimal client of the BoardGameGeek XML API (a user's collection). */
@Injectable()
export class BggClient {
  private readonly logger = new Logger(BggClient.name);
  private readonly parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    textNodeName: '#text',
    parseTagValue: false,
    parseAttributeValue: false,
    isArray: (name) => name === 'item' || name === 'error' || name === 'link' || name === 'rank',
  });
  /** Pause between two BGG requests of the whole process (every sync and import), to stay under BGG's rate limit */
  pauseMs = 1000;
  /** Tail of the queue of BGG requests: one at a time, `pauseMs` apart */
  private queue: Promise<unknown> = Promise.resolve();

  async fetchCollection(username: string): Promise<BggItem[]> {
    const [games, expansions] = await Promise.all([
      this.collection(username, 'game', 'subtype=boardgame&excludesubtype=boardgameexpansion'),
      this.collection(username, 'expansion', 'subtype=boardgameexpansion'),
    ]);
    // The collection only lists the basics: fetch the full data (weight, tags, mechanics, description, credits,
    // ratings…) of every game and expansion
    const items = [...games, ...expansions];
    const details = await this.fetchThings(items.map((i) => i.bggId!));
    return items.map((i) => ({ ...i, ...details.get(i.bggId!) }));
  }

  /** Details of BGG things, `THING_BATCH` ids per request */
  async fetchThings(ids: number[]): Promise<Map<number, ThingDetails>> {
    const details = new Map<number, ThingDetails>();
    for (let i = 0; i < ids.length; i += THING_BATCH) {
      const batch = ids.slice(i, i + THING_BATCH);
      const xml = await this.get(`${BASE}/thing?id=${batch.join(',')}&stats=1`, 'things');
      for (const [id, d] of this.parseThings(xml)) details.set(id, d);
    }
    return details;
  }

  /** Raw `thing` data of one BGG game or expansion (see `parseItem`) */
  fetchItemXml(bggId: number): Promise<string> {
    return this.get(`${BASE}/thing?id=${bggId}&type=${Object.keys(THING_KINDS).join(',')}&stats=1`, `thing ${bggId}`);
  }

  private collection(username: string, kind: LibraryItemKind, filter: string): Promise<LibraryItem[]> {
    const url = `${BASE}/collection?username=${encodeURIComponent(username)}&own=1&stats=1&${filter}`;
    return this.get(url, username).then((xml) => this.parse(xml, kind, username));
  }

  private async get(url: string, label: string): Promise<string> {
    const headers: Record<string, string> = { Accept: 'application/xml' };
    if (process.env.BGG_API_TOKEN) headers.Authorization = `Bearer ${process.env.BGG_API_TOKEN}`;

    // BGG answers 202 while it prepares a collection, 429 when throttling: retry
    for (let attempt = 1; attempt <= 6; attempt++) {
      let res: Response;
      try {
        res = await this.queued(() => fetch(url, { headers, signal: AbortSignal.timeout(15_000) }));
      } catch (err) {
        throw bad('bggUnreachable', { error: (err as Error).message });
      }
      if (res.status === 202 || res.status === 429) {
        this.logger.debug(`BGG ${res.status} for ${label}, attempt ${attempt}`);
        await sleep(1500 * attempt);
        continue;
      }
      if (res.status === 401 || res.status === 403) {
        throw bad('bggForbidden');
      }
      if (!res.ok) throw bad('bggStatus', { status: res.status });
      return res.text();
    }
    throw bad('bggTimeout');
  }

  /** Runs `request` once the earlier BGG requests are done and `pauseMs` has passed (a failure does not stop the queue) */
  private queued<T>(request: () => Promise<T>): Promise<T> {
    const run = this.queue.then(request);
    const pause = () => sleep(this.pauseMs);
    this.queue = run.then(pause, pause);
    return run;
  }

  parse(xml: string, kind: LibraryItemKind, username: string): LibraryItem[] {
    const doc = this.parser.parse(xml);
    const errors = doc.errors?.error ?? [];
    if (errors.length) {
      const msg = errors.map((e: { message?: string }) => e.message).join(', ');
      if (/invalid username/i.test(msg)) throw new AppException(HttpStatus.NOT_FOUND, 'bggUnknownUser', { username });
      throw bad('bggError', { error: msg });
    }
    const items: XmlItem[] = doc.items?.item ?? [];
    return items.map((i) => ({
      bggId: Number(i.objectid),
      kind,
      source: 'bgg' as const,
      name: decodeEntities(typeof i.name === 'string' ? i.name : (i.name?.['#text'] ?? `#${i.objectid}`)),
      year: num(i.yearpublished),
      minPlayers: num(i.stats?.minplayers),
      maxPlayers: num(i.stats?.maxplayers),
      playingTime: num(i.stats?.playingtime),
      minPlayTime: num(i.stats?.minplaytime),
      maxPlayTime: num(i.stats?.maxplaytime),
      rank: overallRank(i.stats?.rating?.ranks?.rank),
      thumbnail: i.thumbnail || undefined,
    }));
  }

  parseThings(xml: string): Map<number, ThingDetails> {
    return new Map(this.things(xml).map((t) => [Number(t.id), thingDetails(t)]));
  }

  /**
   * A game or an expansion from the `thing` data of `fetchItemXml`, with its weight, tags and mechanics.
   * Undefined when BGG does not know the id as a board game or an expansion.
   */
  parseItem(xml: string, bggId: number): BggItem | undefined {
    const t = this.things(xml).find((x) => Number(x.id) === bggId);
    const kind = t?.type ? THING_KINDS[t.type] : undefined;
    if (!t || !kind) return undefined;
    const all = names(t);
    const name = (all.find((n) => n.type === 'primary') ?? all[0])?.value;
    return {
      bggId,
      kind,
      source: 'bgg',
      name: name ? decodeEntities(name) : `#${bggId}`,
      year: num(t.yearpublished?.value),
      minPlayers: num(t.minplayers?.value),
      maxPlayers: num(t.maxplayers?.value),
      playingTime: num(t.playingtime?.value),
      minPlayTime: num(t.minplaytime?.value),
      maxPlayTime: num(t.maxplaytime?.value),
      rank: overallRank(t.statistics?.ratings?.ranks?.rank),
      thumbnail: t.thumbnail?.trim() || undefined,
      ...thingDetails(t),
    };
  }

  private things(xml: string): XmlThing[] {
    const doc = this.parser.parse(xml);
    const errors = doc.errors?.error ?? [];
    if (errors.length) throw bad('bggError', { error: errors.map((e: { message?: string }) => e.message).join(', ') });
    return doc.items?.item ?? [];
  }
}
