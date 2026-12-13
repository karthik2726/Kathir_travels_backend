import 'reflect-metadata';
import { Logger } from 'nestjs-pino';
import { createNestApp } from './app.factory';

async function bootstrap() {
  const app = await createNestApp();
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port, '0.0.0.0');
  const logger = app.get(Logger);
  logger.log(`API listening on port ${port}`, 'Bootstrap');
  if (!process.env.DATABASE_URL?.trim()) {
    logger.warn('DATABASE_URL is not set; database operations will return 503.', 'Bootstrap');
  }
  if (!process.env.REDIS_URL?.trim()) {
    logger.warn('REDIS_URL is not set; BullMQ workers are disabled and inline fallbacks are active.', 'Bootstrap');
  }
}

void bootstrap();
