import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  describe('signup', () => {
    it('accepts the field names sent by the frontend form', () => {
      const result = appController.signup({
        full_name: 'Taylor Example',
        nickname: 'Taylor1',
        address: '123 Main Street',
        birthday: '01/01/2000',
        contact_number: '12345678901',
        username: 'taylor',
        email: 'taylor@example.com',
        password: 'Password1!',
        confirmpass: 'Password1!',
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe('User registered successfully.');
    });
  });
});
