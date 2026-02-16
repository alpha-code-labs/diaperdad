import { PrismaClient } from '@prisma/client';

const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://dadplatform:change_me_strong_password@localhost:5433/dad_community_test?schema=public';

const prisma = new PrismaClient({
  datasources: { db: { url: DATABASE_URL } },
});

/**
 * Truncate all application tables (preserves _prisma_migrations).
 * Call in beforeEach() to isolate tests.
 */
export async function cleanDb() {
  const tablenames = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  `;

  const tables = tablenames
    .map(({ tablename }) => tablename)
    .filter((name) => name !== '_prisma_migrations')
    .map((name) => `"public"."${name}"`)
    .join(', ');

  if (tables.length > 0) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables} CASCADE;`);
  }
}

export { prisma };
