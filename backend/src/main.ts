import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: [
      'http://localhost:3000',
      'https://myapp-4zmi8x9dz-avasia.vercel.app/login',
      'https://myapp-eosin-five-23.vercel.app/login'
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });
  await app.listen(process.env.PORT ?? 3001);

  console.log(`Server is running on http://localhost:${process.env.PORT ?? 3001}`);
}
await bootstrap();
