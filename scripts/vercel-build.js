const { execSync } = require('node:child_process');

function run(cmd, extraEnv = {}) {
  execSync(cmd, {
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

run('npx prisma generate');

const migrationUrl =
  process.env.DATABASE_URL_UNPOOLED?.trim() ||
  process.env.POSTGRES_URL_NON_POOLING?.trim() ||
  process.env.DATABASE_URL?.trim() ||
  process.env.POSTGRES_PRISMA_URL?.trim() ||
  process.env.POSTGRES_URL?.trim();

if (migrationUrl) {
  console.log('[vercel-build] Database URL detected; running prisma migrate deploy and catalog seed...');
  run('npx prisma migrate deploy', { DATABASE_URL: migrationUrl });
  run('node scripts/ensure-catalog.js', { DATABASE_URL: migrationUrl });
} else {
  console.log('[vercel-build] DATABASE_URL not set; skipping prisma migrate deploy.');
}

run('npx nest build');
