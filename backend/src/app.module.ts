
import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { JwtAuth } from './auth/jwt-auth.provider.js';

@Module({
  imports: [
    AuthenticationModule.forRoot({
      accessToken: {
        key: process.env.JWT_SECRET!,
        issuer: 'http://localhost:3001',
        audience: 'http://localhost:3000',
        ttl: '1d',
      },
      refreshToken: false,
    }),
  ],
  controllers: [AppController],
  providers: [AppService, JwtAuth],
})
export class AppModule {}
