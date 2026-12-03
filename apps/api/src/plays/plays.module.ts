import { Logger, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { GamesModule } from '../games/games.module.js';
import { PopularityModule } from '../popularity/popularity.module.js';
import { LibraryModule } from '../library/library.module.js';
import { DrizzlePlaysStore } from './drizzle-plays.store.js';
import { PlaysController } from './plays.controller.js';
import { PlaysService } from './plays.service.js';
import { MemoryPlaysStore, PlaysStore } from './plays.store.js';

@Module({
  imports: [GamesModule, PopularityModule, LibraryModule, AuthModule],
  controllers: [PlaysController],
  providers: [
    PlaysService,
    {
      provide: PlaysStore,
      useFactory: () => {
        const url = process.env.DATABASE_URL;
        if (url) return new DrizzlePlaysStore(url);
        new Logger('PlaysModule').warn('DATABASE_URL absent : historique des parties stocké en mémoire');
        return new MemoryPlaysStore();
      },
    },
  ],
  exports: [PlaysService],
})
export class PlaysModule {}
