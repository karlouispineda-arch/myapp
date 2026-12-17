 import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: [
      'http://localhost:3000',
      'https://valiant-beauty-production-4c5d94c9.up.railway.app',
      'https://myapp-git-main-avasia.vercel.app',
      'https://myapp-eosin-five-23.vercel.app',
      'https://myapp-4zmi8x9dz-avasia.vercel.app',
    ],
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 3001, '0.0.0.0');

  console.log('Server is running');
}

await bootstrap();
