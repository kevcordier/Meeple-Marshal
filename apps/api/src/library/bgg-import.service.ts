import { randomUUID } from 'node:crypto';
import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { type BggImport, type BggImportStep, DEFAULT_LOCALE, type LibraryItem, type Locale } from '@meeple-marshal/shared';
import { AppException, type MessageKey, type MessageParams, translate } from '../common/i18n.js';
import { BggClient } from './bgg.client.js';
import { LibraryService } from './library.service.js';

interface Job {
  id: string;
  bggId: number;
  status: BggImport['status'];
  step: BggImportStep;
  /** Kept untranslated: the message follows the language of each status request */
  error?: { key: MessageKey; params: MessageParams };
  /** Imported game, named in the language of the request that started the import */
  item?: LibraryItem;
  locale: Locale;
  finishedAt?: number;
}

/** How long a finished import stays readable */
export const IMPORT_TTL_MS = 10 * 60_000;

/**
 * Imports of BGG games into the shared `games` table, run in the background: `start` answers at once, the client
 * follows the steps with `get`. Jobs live in memory; an import lost on restart is simply started again.
 */
@Injectable()
export class BggImportService {
  private readonly logger = new Logger(BggImportService.name);
  private readonly jobs = new Map<string, Job>();

  constructor(
    private readonly bgg: BggClient,
    private readonly library: LibraryService,
  ) {}

  /** Starts the import of a BGG id, or returns the import of that id already running */
  start(bggId: number, locale: Locale = DEFAULT_LOCALE): BggImport {
    this.prune();
    const running = [...this.jobs.values()].find((j) => j.bggId === bggId && j.status === 'running');
    if (running) return this.view(running, locale);
    const job: Job = { id: randomUUID(), bggId, status: 'running', step: 'queued', locale };
    this.jobs.set(job.id, job);
    void this.run(job);
    return this.view(job, locale);
  }

  get(id: string, locale: Locale = DEFAULT_LOCALE): BggImport {
    const job = this.jobs.get(id);
    if (!job) throw new AppException(HttpStatus.NOT_FOUND, 'bggImportNotFound', { id });
    return this.view(job, locale);
  }

  private async run(job: Job) {
    try {
      job.step = 'fetching';
      const item = this.bgg.parseItem(await this.bgg.fetchItemXml(job.bggId), job.bggId);
      if (!item) throw new AppException(HttpStatus.NOT_FOUND, 'bggItemNotFound', { bggId: job.bggId });
      job.step = 'saving';
      job.item = await this.library.saveBggItem(item, job.locale);
      job.step = 'done';
      job.status = 'done';
    } catch (err) {
      job.status = 'failed';
      job.error =
        err instanceof AppException
          ? { key: err.key, params: err.params }
          : { key: 'bggError', params: { error: (err as Error).message } };
      if (!(err instanceof AppException)) this.logger.error(`BGG import of ${job.bggId} failed`, err as Error);
    } finally {
      job.finishedAt = Date.now();
    }
  }

  private view(job: Job, locale: Locale): BggImport {
    const { id, bggId, status, step, item, error } = job;
    return {
      id,
      bggId,
      status,
      step,
      ...(error && { error: translate(locale, error.key, error.params) }),
      ...(item && { item }),
    };
  }

  /** Forgets the imports finished more than `IMPORT_TTL_MS` ago */
  private prune(now = Date.now()) {
    for (const [id, job] of this.jobs) if (job.finishedAt && now - job.finishedAt > IMPORT_TTL_MS) this.jobs.delete(id);
  }
}
