import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { LibraryModule } from '../library/library.module.js';
import { PlaysModule } from '../plays/plays.module.js';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';

@Module({
  imports: [AuthModule, LibraryModule, PlaysModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}
