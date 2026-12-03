import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AccountModule } from './account/account.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AutomaModule } from './automa/automa.module.js';
import { AppExceptionFilter } from './common/i18n.js';
import { GamesModule } from './games/games.module.js';
import { HealthController } from './health.controller.js';
import { LibraryModule } from './library/library.module.js';
import { PickerModule } from './picker/picker.module.js';
import { PlaysModule } from './plays/plays.module.js';
import { PopularityModule } from './popularity/popularity.module.js';
import { RulesModule } from './rules/rules.module.js';
import { ScoringModule } from './scoring/scoring.module.js';
import { SetupModule } from './setup/setup.module.js';

@Module({
  imports: [GamesModule, RulesModule, SetupModule, ScoringModule, AutomaModule, LibraryModule, PickerModule, PlaysModule, PopularityModule, AuthModule, AccountModule],
  controllers: [HealthController],
  providers: [{ provide: APP_FILTER, useClass: AppExceptionFilter }],
})
export class AppModule {}
