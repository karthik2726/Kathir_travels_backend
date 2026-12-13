import 'reflect-metadata';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { ValidationPipe, VersioningType, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Express } from 'express';
import { AppModule } from './app.module';
import { isOriginAllowed } from './common/origin';

export function configureNestApp(app: INestApplication) {
  const http = app.getHttpAdapter().getInstance() as { set?: (key: string, val: unknown) => void };
  http?.set?.('trust proxy', 1);

  if (process.env.VERCEL !== '1') {
    app.enableShutdownHooks();
  }

  app.useLogger(app.get(Logger));
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com', 'https://cdn.jsdelivr.net'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com', 'https://cdn.jsdelivr.net', 'https:'],
          imgSrc: ["'self'", 'data:', 'https:'],
          fontSrc: ["'self'", 'https:', 'data:'],
        },
      },
    }),
  );

  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (isOriginAllowed(origin)) return callback(null, true);
      return callback(new Error('Origin not allowed by CORS policy'), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Request-Id'],
  });

  app.setGlobalPrefix('api', { exclude: ['/', 'favicon.ico'] });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swagger = new DocumentBuilder()
    .setTitle('Kathir Travels API')
    .setDescription('Guest booking, driver dispatch and taxi operations API')
    .setVersion('1.0')
    .addCookieAuth('kathir_admin_session')
    .addCookieAuth('kathir_driver_session')
    .build();

  const isServerless = process.env.VERCEL === '1';
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger), {
    swaggerOptions: { persistAuthorization: true },
    useGlobalPrefix: true,
    ...(isServerless
      ? {
          customCssUrl: 'https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui.css',
          customJs: [
            'https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui-bundle.js',
            'https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui-standalone-preset.js',
          ],
        }
      : {}),
  });

  return app;
}

export async function createNestApp(expressInstance?: Express): Promise<INestApplication> {
  const app = expressInstance
    ? await NestFactory.create(AppModule, new ExpressAdapter(expressInstance), {
        bufferLogs: true,
        rawBody: true,
      })
    : await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });

  return configureNestApp(app);
}
