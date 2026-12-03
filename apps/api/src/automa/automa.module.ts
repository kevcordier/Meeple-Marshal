import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module.js';
import { LibraryModule } from '../library/library.module.js';
import { AutomaController } from './automa.controller.js';

@Module({
  imports: [GamesModule, LibraryModule],
  controllers: [AutomaController],
})
export class AutomaModule {}
