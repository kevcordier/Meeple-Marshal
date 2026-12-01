import type { PlayPlayer } from '@ubc/shared';

/** Partie telle que stockée (le nom du jeu est résolu à la lecture, dans la langue demandée). */
export interface StoredPlay {
  id: string;
  username: string;
  slug: string;
  playedAt: Date;
  durationMinutes?: number;
  expansions: string[];
  players: PlayPlayer[];
  notes?: string;
}

/** Token d'injection : implémenté en mémoire ou sur PostgreSQL (Drizzle). */
export abstract class PlaysStore {
  /** Parties d'un joueur, les plus récentes d'abord. */
  abstract list(username: string, slug?: string): Promise<StoredPlay[]>;
  abstract add(play: StoredPlay): Promise<void>;
  /** `false` si la partie n'existe pas pour ce joueur. */
  abstract delete(username: string, id: string): Promise<boolean>;
  /** Re-keys every play of `from` to `to` */
  abstract moveOwner(from: string, to: string): Promise<void>;
  /** Deletes every play of an owner */
  abstract deleteOwner(username: string): Promise<void>;
}

export const byMostRecent = (a: StoredPlay, b: StoredPlay) => b.playedAt.getTime() - a.playedAt.getTime();

export class MemoryPlaysStore extends PlaysStore {
  private data: StoredPlay[] = [];

  async list(username: string, slug?: string) {
    return structuredClone(
      this.data.filter((p) => p.username === username && (!slug || p.slug === slug)).sort(byMostRecent),
    );
  }

  async add(play: StoredPlay) {
    this.data.push(structuredClone(play));
  }

  async delete(username: string, id: string) {
    const before = this.data.length;
    this.data = this.data.filter((p) => !(p.username === username && p.id === id));
    return this.data.length < before;
  }

  async moveOwner(from: string, to: string) {
    for (const p of this.data) if (p.username === from) p.username = to;
  }

  async deleteOwner(username: string) {
    this.data = this.data.filter((p) => p.username !== username);
  }
}
