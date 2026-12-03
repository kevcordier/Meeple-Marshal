import { Logger, Module } from '@nestjs/common';
import { DrizzlePopularityStore } from './drizzle-popularity.store.js';
import { PopularityController } from './popularity.controller.js';
import { PopularityService } from './popularity.service.js';
import { MemoryPopularityStore, PopularityStore } from './popularity.store.js';

/** Popularity domain: depends on nothing; Library and Plays record events into it */
@Module({
  controllers: [PopularityController],
  providers: [
    PopularityService,
    {
      provide: PopularityStore,
      useFactory: () => {
        const url = process.env.DATABASE_URL;
        if (url) return new DrizzlePopularityStore(url);
        new Logger('PopularityModule').warn('DATABASE_URL absent: popularity events stored in memory');
        return new MemoryPopularityStore();
      },
    },
  ],
  exports: [PopularityService],
})
export class PopularityModule {}
