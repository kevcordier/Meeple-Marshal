import { defineConfig } from 'drizzle-kit';

if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile('../../.env');
  } catch {
    /* pas de .env */
  }
}

export default defineConfig({
  dialect: 'postgresql',
  schema: [
    './src/library/library.schema.ts',
    './src/plays/plays.schema.ts',
    './src/auth/auth.schema.ts',
    './src/popularity/popularity.schema.ts',
  ],
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? 'postgres://ubc:ubc@localhost:5442/ubc' },
});
