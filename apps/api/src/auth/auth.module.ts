import { Logger, Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AuthStore, MemoryAuthStore } from './auth.store.js';
import { DrizzleAuthStore } from './drizzle-auth.store.js';
import { LogMailer, Mailer, SmtpMailer } from './mailer.js';

@Module({
  controllers: [AuthController],
  providers: [
    {
      provide: AuthStore,
      useFactory: () => {
        const url = process.env.DATABASE_URL;
        if (url) return new DrizzleAuthStore(url);
        new Logger('AuthModule').warn('DATABASE_URL not set: accounts and sessions kept in memory');
        return new MemoryAuthStore();
      },
    },
    {
      provide: Mailer,
      useFactory: () => {
        const url = process.env.SMTP_URL;
        if (url) return new SmtpMailer(url, process.env.MAIL_FROM ?? 'Ultimate Boardgame Companion <no-reply@localhost>');
        new Logger('AuthModule').warn('SMTP_URL not set: sign-in links are written to the log');
        return new LogMailer();
      },
    },
    {
      provide: AuthService,
      useFactory: (store: AuthStore, mailer: Mailer) => new AuthService(store, mailer),
      inject: [AuthStore, Mailer],
    },
  ],
  exports: [AuthService],
})
export class AuthModule {}
