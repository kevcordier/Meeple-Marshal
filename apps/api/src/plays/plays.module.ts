import { Logger, Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module.js';
import { DrizzlePlaysStore } from './drizzle-plays.store.js';
import { PlaysController } from './plays.controller.js';
import { PlaysService } from './plays.service.js';
import { MemoryPlaysStore, PlaysStore } from './plays.store.js';

@Module({
  imports: [GamesModule],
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
})
export class PlaysModule {}
