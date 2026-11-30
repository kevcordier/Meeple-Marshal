import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module.js';
import { ScoringController } from './scoring.controller.js';
import { ScoringService } from './scoring.service.js';

@Module({
  imports: [GamesModule],
  controllers: [ScoringController],
  providers: [ScoringService],
})
export class ScoringModule {}
