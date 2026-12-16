import { Injectable } from '@nestjs/common';

import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';

import { AppService } from '../app.service.js';

@Injectable()
export class SessionAuth extends SessionCookieProvider<
  NonNullable<Awaited<ReturnType<AppService['findActiveUserByUid']>>>
> {
  constructor(
    private readonly appService: AppService,
    registry: AuthenticationRegistry,
  ) {
    super();

    registry.registerProvider(this);
  }

  validate(session: SessionRecord) {
    return this.appService.findActiveUserByUid(session.userId);
  }
}
