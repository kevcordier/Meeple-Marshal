import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { z } from 'zod';
import type { Locale } from '@ubc/shared';
import { Lang } from '../common/i18n.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { LibraryService } from './library.service.js';

const manualBody = z.object({
  owned: z.boolean(),
  expansions: z.array(z.string()).optional(),
});

@Controller('library/:username')
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get()
  get(@Param('username') username: string, @Lang() locale: Locale) {
    return this.library.get(username, locale);
  }

  @Post('sync')
  sync(@Param('username') username: string, @Lang() locale: Locale) {
    return this.library.syncBgg(username, locale);
  }

  @Put('games/:slug')
  setManual(
    @Param('username') username: string,
    @Param('slug') slug: string,
    @Body(new ZodPipe(manualBody)) body: z.infer<typeof manualBody>,
    @Lang() locale: Locale,
  ) {
    return this.library.setManual(username, slug, body.owned, body.expansions, locale);
  }
}
