import { Body, Controller, Post } from '@nestjs/common';
import { z } from 'zod';
import type { Locale } from '@ubc/shared';
import { Lang } from '../common/i18n.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { PickerService } from './picker.service.js';

const pickBody = z.object({
  username: z.string().min(1),
  players: z.number().int().min(1),
  maxDuration: z.number().int().positive().optional(),
  count: z.number().int().min(1).max(10).default(1),
  seed: z.number().int().nonnegative().optional(),
});

@Controller('picker')
export class PickerController {
  constructor(private readonly picker: PickerService) {}

  @Post()
  pick(@Body(new ZodPipe(pickBody)) body: z.infer<typeof pickBody>, @Lang() locale: Locale) {
    return this.picker.pick(body, locale);
  }
}
