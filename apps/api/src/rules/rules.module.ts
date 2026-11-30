import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module.js';
import { RulesController } from './rules.controller.js';
import { RulesService } from './rules.service.js';

@Module({
  imports: [GamesModule],
  controllers: [RulesController],
  providers: [RulesService],
})
export class RulesModule {}
