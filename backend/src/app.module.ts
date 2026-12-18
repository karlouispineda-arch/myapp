
import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { JwtAuth } from './auth/jwt-auth.provider.js';
import { DatabaseProvisioningService } from './prisma/central/database-provisioning.service.js';
import { CentralDatabaseService } from './prisma/central/central-database.service.js';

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
  providers: [
    AppService,
    JwtAuth,
    CentralDatabaseService,
    DatabaseProvisioningService,
  ],
  exports: [CentralDatabaseService],
})
export class AppModule {}
