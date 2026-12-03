import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module.js';
import { LibraryModule } from '../library/library.module.js';
import { SetupController } from './setup.controller.js';
import { SetupService } from './setup.service.js';

@Module({
  imports: [GamesModule, LibraryModule],
  controllers: [SetupController],
  providers: [SetupService],
})
export class SetupModule {}
