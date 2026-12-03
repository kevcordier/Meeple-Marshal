import { Logger, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { GamesModule } from '../games/games.module.js';
import { PopularityModule } from '../popularity/popularity.module.js';
import { BggImportService } from './bgg-import.service.js';
import { BggClient } from './bgg.client.js';
import { DrizzleLibraryStore } from './drizzle-library.store.js';
import { BggImportController, BggItemController, CatalogController, LibraryController } from './library.controller.js';
import { LibraryService } from './library.service.js';
import { LibraryStore, MemoryLibraryStore } from './library.store.js';

@Module({
  imports: [GamesModule, PopularityModule, AuthModule],
  controllers: [CatalogController, LibraryController, BggItemController, BggImportController],
  providers: [
    BggClient,
    LibraryService,
    BggImportService,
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
