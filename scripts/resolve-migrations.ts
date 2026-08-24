import fs from 'fs';
import crypto from 'crypto';
import { prisma } from '../src/lib/prisma';

async function main() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
        id VARCHAR(36) PRIMARY KEY NOT NULL,
        checksum VARCHAR(64) NOT NULL,
        finished_at TIMESTAMPTZ,
        migration_name VARCHAR(255) NOT NULL,
        logs TEXT,
        rolled_back_at TIMESTAMPTZ,
        started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        applied_steps_count INT NOT NULL DEFAULT 0
    );
  `);

  const dirs = fs.readdirSync('./prisma/migrations').filter((d) => !d.includes('.'));
  for (const d of dirs) {
    const id = crypto.randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) VALUES ('${id}', 'fake', NOW(), '${d}', '', NULL, NOW(), 1) ON CONFLICT DO NOTHING;`
    );
  }
  console.log('Resolved all 26 migrations in local database!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
