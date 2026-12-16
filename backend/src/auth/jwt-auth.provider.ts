
import { Injectable } from '@nestjs/common';

import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';

import { AppService } from '../app.service.js';

type AuthUser = NonNullable<
  Awaited<ReturnType<AppService['findActiveUserByUid']>>
>;

@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly appService: AppService,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: 'day6' });

    registry.registerProvider(this);
  }

  validate({ sub }: JwtClaims) {
    return sub
      ? this.appService.findActiveUserByUid(sub)
      : null;
  }
}
