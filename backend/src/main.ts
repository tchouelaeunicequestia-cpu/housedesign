import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { rateLimit } from './common/rate-limit';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Behind one reverse proxy (Nginx, Railway): use the real client IP and protocol
  app.set('trust proxy', 1);

  // Enforce the DTO rules and drop unknown fields
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Limit repeated login, booking and offer requests
  const fifteenMinutes = 15 * 60 * 1000;
  app.use('/api/auth/login', rateLimit(10, fifteenMinutes));
  app.use('/api/user/register', rateLimit(5, fifteenMinutes));
  app.use('/api/appointment', rateLimit(10, fifteenMinutes));
  app.use(/^\/api\/asset\/[^/]+\/offer\/?$/i, rateLimit(10, fifteenMinutes));

  // Redirect root URL (/) directly to Swagger UI (/api/docs)
  app.use((req, res, next) => {
    if (req.url === '/') {
      return res.redirect('/api/docs');
    }
    next();
  });

  // Global API Prefix
  app.setGlobalPrefix('api');

  // Serve static assets from the 'uploads' folder
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads',
  });

  // Enable CORS for the domains listed in CORS_ORIGINS (comma-separated)
  const origins = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:3001')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });

  // Swagger API Documentation Setup
  const config = new DocumentBuilder()
    .setTitle('House Design API')
    .setDescription('Backend API documentation for House Design & Engineer Profile')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port, process.env.HOST || '0.0.0.0');
}
bootstrap();