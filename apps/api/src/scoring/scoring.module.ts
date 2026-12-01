import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module.js';
import { LibraryModule } from '../library/library.module.js';
import { ScoringController } from './scoring.controller.js';
import { ScoringService } from './scoring.service.js';

@Module({
  imports: [GamesModule, LibraryModule],
  controllers: [ScoringController],
  providers: [ScoringService],
})
export class ScoringModule {}
