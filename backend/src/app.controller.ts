
import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Delete,
  HttpCode,
} from '@nestjs/common';

import { AppService } from './app.service.js';

import { Public, TokenService, CurrentUser } from '@nestjs/authentication';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly tokenService: TokenService,
  ) {}

  @Public()
  @Get('api/hello')
  getHello() {
    return {
      success: true,
      message: 'Hello from the backend and the DOCKER! ERROR?',
      timestamp: new Date(),
    };
  }
  @Public()
  @Post('api/signup')
  async signup(@Body() body: Record<string, unknown>) {
    const user = await this.appService.signup(body);

    return {
      success: true,
      message: 'Registration successful!',
      user,
    };
  }
  @Public()
  @Post('api/login')
  @HttpCode(200)
  async login(@Body() body: Record<string, unknown>) {
    // Verify the user's credentials
    const user = await this.appService.login(body);

    // Generate an access token using the user's UID
    const tokens = await this.tokenService.issue(user.uid, {
      method: 'password',
    });

    return {
      success: true,
      message: 'Login successful!',
      ...tokens,
      user,
    };
  }

  @Put('api/update')
  async update(
    @CurrentUser('uid') uid: string,
    @Body() body: Record<string, unknown>,
  ) {
    const user = await this.appService.update(uid, body);

    return {
      success: true,
      message: 'Update successful!',
      user,
    };
  }

  @Delete('api/delete')
  async deleteAccount(
    @CurrentUser('uid') uid: string,
  ) {
    const user = await this.appService.deleteAccount(uid);

    return {
      success: true,
      message: 'Your account has been deactivated successfully.',
      user,
    };
  }
}