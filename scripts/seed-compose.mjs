// Explicit, local-only demo initialization. Do not use for Neon or production.
const localUrl = 'postgresql://fieldops:fieldops_dev@postgres-dev:5432/fieldops_dev?schema=public';
if (process.env.DATABASE_URL !== localUrl || process.env.DIRECT_URL !== localUrl) {
  console.error('Refusing to seed: expected the fixed local Compose development database.');
  process.exit(1);
}
const passwords = {
  admin: process.env.SEED_ADMIN_PASSWORD ?? '',
  tech1: process.env.SEED_TECH1_PASSWORD ?? '',
  tech2: process.env.SEED_TECH2_PASSWORD ?? '',
};
if (Object.values(passwords).some(p => p.length < 12 || p.length > 128) ||
    new Set(Object.values(passwords)).size !== 3) {
  console.error('Provide three distinct local demo passwords of 12–128 characters.');
  process.exit(1);
}
try {
  const { PrismaClient } = await import('@prisma/client');
  const { seedDatabase, userIds, assetIds, ticketIds } = await import('../prisma/seed.ts');
  const db = new PrismaClient();
  try {
    await seedDatabase(db, passwords);
    const counts = await Promise.all([
      db.user.count({ where: { id: { in: userIds } } }),
      db.asset.count({ where: { id: { in: assetIds } } }),
      db.ticket.count({ where: { id: { in: ticketIds } } }),
    ]);
    if (counts.some(count => count !== 3)) throw new Error('Missing demo records');
    console.log('Local demo records verified. Existing passwords and rows were not overwritten.');
  } finally {
    await db.$disconnect();
  }
} catch {
  console.error('Local demo seed failed. Check migrations and container logs without exposing secrets.');
  process.exitCode = 1;
}
