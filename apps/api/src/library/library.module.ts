import { Logger, Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module.js';
import { BggClient } from './bgg.client.js';
import { DrizzleLibraryStore } from './drizzle-library.store.js';
import { LibraryController } from './library.controller.js';
import { LibraryService } from './library.service.js';
import { LibraryStore, MemoryLibraryStore } from './library.store.js';

@Module({
  imports: [GamesModule],
  controllers: [LibraryController],
  providers: [
    BggClient,
    LibraryService,
    {
      provide: LibraryStore,
      useFactory: () => {
        const url = process.env.DATABASE_URL;
        if (url) return new DrizzleLibraryStore(url);
        new Logger('LibraryModule').warn('DATABASE_URL absent : bibliothèques stockées en mémoire');
        return new MemoryLibraryStore();
      },
    },
  ],
  exports: [LibraryService],
})
export class LibraryModule {}
