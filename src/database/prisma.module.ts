import { Global, Injectable, Logger, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

function resolveDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    undefined
  );
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const url = resolveDatabaseUrl();
    super(url ? { datasources: { db: { url } } } : undefined);
  }

  async onModuleInit() {
    if (!resolveDatabaseUrl()) {
      this.logger.error('DATABASE_URL is not configured. Database-backed routes will return 503 until set.');
      return;
    }

    // Serverless cold starts connect lazily on first query so health endpoints never time out booting.
    if (process.env.VERCEL === '1') {
      return;
    }

    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.$connect();
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'unknown error';
        if (attempt === maxAttempts) {
          this.logger.error(
            `PostgreSQL initial connection failed (${message}); API started in degraded mode and will retry on request.`,
          );
          return;
        }
        const delayMs = attempt * 500;
        this.logger.warn(`PostgreSQL connection attempt ${attempt} failed; retrying in ${delayMs}ms.`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  async onModuleDestroy() {
    await this.$disconnect().catch(() => undefined);
  }
}

@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
