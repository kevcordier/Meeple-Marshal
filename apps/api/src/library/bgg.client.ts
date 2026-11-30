import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import type { LibraryItem, LibraryItemKind } from '@ubc/shared';
import { XMLParser } from 'fast-xml-parser';
import { AppException } from '../common/i18n.js';

const bad = (key: ConstructorParameters<typeof AppException>[1], params?: Record<string, string | number>) =>
  new AppException(HttpStatus.BAD_GATEWAY, key, params);

const BASE = 'https://boardgamegeek.com/xmlapi2';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

interface XmlItem {
  objectid: string;
  subtype: string;
  name?: { '#text'?: string } | string;
  yearpublished?: number;
  thumbnail?: string;
  stats?: { minplayers?: number; maxplayers?: number; playingtime?: number };
}

/** Client minimal de l'API XML de BoardGameGeek (collection d'un utilisateur). */
@Injectable()
export class BggClient {
  private readonly logger = new Logger(BggClient.name);
  private readonly parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    textNodeName: '#text',
    parseTagValue: false,
    parseAttributeValue: false,
    isArray: (name) => name === 'item' || name === 'error',
  });

  async fetchCollection(username: string): Promise<LibraryItem[]> {
    const [games, expansions] = await Promise.all([
      this.collection(username, 'game', 'subtype=boardgame&excludesubtype=boardgameexpansion'),
      this.collection(username, 'expansion', 'subtype=boardgameexpansion'),
    ]);
    return [...games, ...expansions];
  }

  private async collection(username: string, kind: LibraryItemKind, filter: string): Promise<LibraryItem[]> {
    const url = `${BASE}/collection?username=${encodeURIComponent(username)}&own=1&stats=1&${filter}`;
    const headers: Record<string, string> = { Accept: 'application/xml' };
    if (process.env.BGG_API_TOKEN) headers.Authorization = `Bearer ${process.env.BGG_API_TOKEN}`;

    // BGG répond 202 le temps de préparer la collection : on réessaie
    for (let attempt = 1; attempt <= 6; attempt++) {
      let res: Response;
      try {
        res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
      } catch (err) {
        throw bad('bggUnreachable', { error: (err as Error).message });
      }
      if (res.status === 202 || res.status === 429) {
        this.logger.debug(`BGG ${res.status} pour ${username}, tentative ${attempt}`);
        await sleep(1500 * attempt);
        continue;
      }
      if (res.status === 401 || res.status === 403) {
        throw bad('bggForbidden');
      }
      if (!res.ok) throw bad('bggStatus', { status: res.status });
      return this.parse(await res.text(), kind, username);
    }
    throw bad('bggTimeout');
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
      name: typeof i.name === 'string' ? i.name : (i.name?.['#text'] ?? `#${i.objectid}`),
      year: num(i.yearpublished),
      minPlayers: num(i.stats?.minplayers),
      maxPlayers: num(i.stats?.maxplayers),
      playingTime: num(i.stats?.playingtime),
      thumbnail: i.thumbnail || undefined,
    }));
  }
}
