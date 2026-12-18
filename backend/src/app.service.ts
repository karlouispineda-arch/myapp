
  import {
    Injectable,
    BadRequestException,
    ConflictException,
    NotFoundException,
    UnauthorizedException,
  } from '@nestjs/common';

  import postgres from '@prisma/orm-postgres/runtime';
  import { contractFromJson } from '@prisma/orm-postgres/static';
  import type { Contract } from './prisma/tenant/contract.d.js';
  import contractJson from './prisma/tenant/contract.json' with { type: 'json' };

  import { execFile } from 'node:child_process';
  import { promisify } from 'node:util';
  import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';

  import { CentralDatabaseService } from './prisma/central/central-database.service.js';
  import { DatabaseProvisioningService } from './prisma/central/database-provisioning.service.js';

  const execFileAsync = promisify(execFile);
  const contract = contractFromJson<Contract>(contractJson);

  interface SignupBody {
    full_name?: unknown;
    nickname?: unknown;
    address?: unknown;
    birthday?: unknown;
    contact_number?: unknown;
    username?: unknown;
    email?: unknown;
    password?: unknown;
    confirmpass?: unknown;
  }

  function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');

    return new Promise((resolve, reject) => {
      scrypt(password, salt, 64, (error, key) => {
        if (error) return reject(error);
        resolve(`scrypt$${salt}$${key.toString('hex')}`);
      });
    });
  }

  function verifyPassword(password: string, storedHash: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const parts = storedHash.split('$');

      if (parts.length !== 3 || parts[0] !== 'scrypt') {
        return resolve(false);
      }

      const salt = parts[1];
      const originalHash = Buffer.from(parts[2], 'hex');

      if (!salt || originalHash.length !== 64) {
        return resolve(false);
      }

      scrypt(password, salt, 64, (error, key) => {
        if (error) return reject(error);

        resolve(timingSafeEqual(originalHash, key as Buffer));
      });
    });
  }

  @Injectable()
  export class AppService {
    constructor(
      private readonly centralDb: CentralDatabaseService,
      private readonly provisioning: DatabaseProvisioningService,
    ) {}

    getHello(): string {
      return 'Hello World!';
    }

    private connectTenant(connectionUrl: string): any {
      return postgres({
        contract,
        url: connectionUrl,
      });
    }

    private async createTenantSchema(directUrl: string): Promise<void> {
      await execFileAsync(
        'npx',
        ['prisma', 'db', 'update'],
        {
          cwd: process.cwd(),
          env: {
            ...process.env,
            DIRECT_URL: directUrl,
          },
        },
      );

      console.log('Tenant Prisma contract installed.');
    }

    async findActiveUserByUid(uid: string) {
      const tenant = await this.centralDb.findTenantByUid(uid);

      if (!tenant) return null;

      const connectionUrl =
        await this.provisioning.getTenantConnectionUri(
          tenant.databaseName,
          true,
        );

      const db = this.connectTenant(connectionUrl);

      try {
        const user = await db.orm.public.User
          .whereUnique({ uid })
          .first();

        if (!user || user.isActive !== 1) return null;

        return {
          id: user.uid,
          uid: user.uid,
          username: tenant.username,
          email: tenant.email,
          full_name: user.full_name,
          nickname: user.nickname,
          address: user.address,
          birthday: user.birthday,
          contact: user.contact,
          isActive: user.isActive,
        };
      } finally {
        await db.close();
      }
    }

    async signup(body: SignupBody) {
      const {
        full_name,
        nickname,
        address,
        birthday,
        contact_number,
        username,
        email,
        password,
        confirmpass,
      } = body;

      const values = [
        full_name, nickname, address, birthday, contact_number,
        username, email, password, confirmpass,
      ];

      if (values.some(v => typeof v !== 'string' || !v.trim())) {
        throw new BadRequestException('All fields are required.');
      }

      const fullName = (full_name as string).trim();
      const nick = (nickname as string).trim();
      const userAddress = (address as string).trim();
      const birth = (birthday as string).trim();
      const contact = (contact_number as string).trim();
      const user = (username as string).trim().toLowerCase();
      const mail = (email as string).trim().toLowerCase();
      const pass = password as string;

      if (!/^[A-Za-z\s]+$/.test(fullName)) {
        throw new BadRequestException('Full name must contain letters and spaces only.');
      }

      if (!/^[A-Za-z0-9]+$/.test(nick)) {
        throw new BadRequestException('Nickname must contain letters and numbers only.');
      }

      const match = birth.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

      if (!match) {
        throw new BadRequestException('Birthday must use DD/MM/YYYY format.');
      }

      const day = Number(match[1]);
      const month = Number(match[2]);
      const year = Number(match[3]);
      const birthdayDate = new Date(Date.UTC(year, month - 1, day));

      if (
        birthdayDate.getUTCFullYear() !== year ||
        birthdayDate.getUTCMonth() !== month - 1 ||
        birthdayDate.getUTCDate() !== day
      ) {
        throw new BadRequestException('Invalid birthday.');
      }

      const today = new Date();
      const todayDate = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());

      if (birthdayDate.getTime() > todayDate) {
        throw new BadRequestException('Birthday cannot be in the future.');
      }

      let age = today.getFullYear() - year;

      if (
        today.getMonth() + 1 < month ||
        (today.getMonth() + 1 === month && today.getDate() < day)
      ) age--;

      if (age < 1) {
        throw new BadRequestException('User must be at least 1 year old.');
      }

      if (!/^\d{11}$/.test(contact)) {
        throw new BadRequestException('Contact number must contain exactly 11 digits.');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
        throw new BadRequestException('Invalid email address.');
      }

      const passwordPattern =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

      if (!passwordPattern.test(pass)) {
        throw new BadRequestException(
          'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
        );
      }

      if (pass !== confirmpass) {
        throw new BadRequestException('Passwords do not match.');
      }

      if (await this.centralDb.isUsernameOrEmailTaken(user, mail)) {
        throw new ConflictException('Username or email is already registered.');
      }

      const uid = randomUUID();
      const databaseName = `tenant_${uid.replace(/-/g, '')}`;
      const birthdayForDatabase =
        `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      const passwordhash = await hashPassword(pass);

      // Create the user's separate Neon database.
      await this.provisioning.createTenantDatabase(databaseName);

      // Retrieve an unpooled URL for schema creation.
      const directUrl =
        await this.provisioning.getTenantConnectionUri(databaseName, false);

      await this.createTenantSchema(directUrl);

      // Use the pooled URL for normal application queries.
      const connectionUrl =
        await this.provisioning.getTenantConnectionUri(databaseName, true);

      const db = this.connectTenant(connectionUrl);

      try {
        const createdUser = await db.orm.public.User.create({
          uid,
          full_name: fullName,
          nickname: nick,
          address: userAddress,
          birthday: birthdayForDatabase,
          contact,
          passwordhash,
          isActive: 1,
        });

        // Register the identity after the tenant user is created.
        await this.centralDb.registerTenant(
          uid,
          user,
          mail,
          databaseName,
        );

        return {
          users_id: createdUser.id,
          uid,
          full_name: createdUser.full_name,
          nickname: createdUser.nickname,
          address: createdUser.address,
          birthday: createdUser.birthday,
          contact: createdUser.contact,
          username: user,
          email: mail,
          isActive: createdUser.isActive,
        };
      } finally {
        await db.close();
      }
    }

    async login(body: Record<string, unknown>) {
      const identifier =
        typeof body.identifier === 'string'
          ? body.identifier.trim().toLowerCase()
          : '';

      const password =
        typeof body.password === 'string' ? body.password : '';

      if (!identifier || !password) {
        throw new BadRequestException('Username/email and password are required.');
      }

      const tenant = await this.centralDb.findTenantByLogin(identifier);

      if (!tenant) {
        throw new UnauthorizedException('Invalid username/email or password.');
      }

      const connectionUrl =
        await this.provisioning.getTenantConnectionUri(
          tenant.databaseName,
          true,
        );

      const db = this.connectTenant(connectionUrl);

      try {
        const user = await db.orm.public.User
          .whereUnique({ uid: tenant.id })
          .first();

        if (!user || user.isActive !== 1) {
          throw new UnauthorizedException('Invalid username/email or password.');
        }

        const valid = await verifyPassword(password, user.passwordhash);

        if (!valid) {
          throw new UnauthorizedException('Invalid username/email or password.');
        }

        return {
          uid: user.uid,
          full_name: user.full_name,
          nickname: user.nickname,
          address: user.address,
          birthday: user.birthday,
          contact: user.contact,
          username: tenant.username,
          email: tenant.email,
          isActive: user.isActive,
        };
      } finally {
        await db.close();
      }
    }

    async update(uidValue: string, body: Record<string, unknown>) {
      if (!uidValue?.trim()) {
        throw new BadRequestException('User ID is required.');
      }

      const tenant = await this.centralDb.findTenantByUid(uidValue);

      if (!tenant) {
        throw new NotFoundException('User account not found.');
      }

      const {
        full_name, nickname, address, birthday, contact_number,
        username, email, password, confirmpass,
      } = body;

      const required = [
        full_name, nickname, address, birthday, contact_number, username, email,
      ];

      if (required.some(v => typeof v !== 'string' || !v.trim())) {
        throw new BadRequestException('All account fields are required.');
      }

      const fullName = (full_name as string).trim();
      const nick = (nickname as string).trim();
      const userAddress = (address as string).trim();
      const birth = (birthday as string).trim();
      const contact = (contact_number as string).trim();
      const usernameValue = (username as string).trim().toLowerCase();
      const emailValue = (email as string).trim().toLowerCase();

      if (!/^[A-Za-z\s]+$/.test(fullName)) {
        throw new BadRequestException('Invalid full name.');
      }

      if (!/^[A-Za-z0-9]+$/.test(nick)) {
        throw new BadRequestException('Invalid nickname.');
      }

      const match = birth.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

      if (!match) {
        throw new BadRequestException('Birthday must use DD/MM/YYYY format.');
      }

      const [day, month, year] = match.slice(1).map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));

      if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day ||
        date.getTime() > Date.now()
      ) {
        throw new BadRequestException('Invalid birthday.');
      }

      if (!/^\d{11}$/.test(contact)) {
        throw new BadRequestException('Contact number must contain exactly 11 digits.');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
        throw new BadRequestException('Invalid email address.');
      }

      const connectionUrl =
        await this.provisioning.getTenantConnectionUri(tenant.databaseName, true);

      const db = this.connectTenant(connectionUrl);

      try {
        const existing = await db.orm.public.User
          .whereUnique({ uid: uidValue })
          .first();

        if (!existing || existing.isActive !== 1) {
          throw new NotFoundException('Active user account not found.');
        }

        const updateData: Record<string, unknown> = {
          full_name: fullName,
          nickname: nick,
          address: userAddress,
          birthday: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
          contact,
        };

        const newPassword = typeof password === 'string' ? password : '';
        const confirmPassword = typeof confirmpass === 'string' ? confirmpass : '';

        if (newPassword || confirmPassword) {
          const passwordPattern =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

          if (!newPassword || newPassword !== confirmPassword || !passwordPattern.test(newPassword)) {
            throw new BadRequestException('Invalid password or passwords do not match.');
          }

          updateData.passwordhash = await hashPassword(newPassword);
        }

        const updated = await db.orm.public.User
          .whereUnique({ uid: uidValue })
          .update(updateData);

        // Username and email are central-directory fields.
        await this.centralDb.updateTenantIdentity(
          uidValue,
          usernameValue,
          emailValue,
        );

        return {
          uid: updated.uid,
          full_name: updated.full_name,
          nickname: updated.nickname,
          address: updated.address,
          birthday: updated.birthday,
          contact: updated.contact,
          username: usernameValue,
          email: emailValue,
          isActive: updated.isActive,
        };
      } finally {
        await db.close();
      }
    }

    async deleteAccount(uidValue: unknown) {
      if (typeof uidValue !== 'string' || !uidValue.trim()) {
        throw new BadRequestException('User ID is required.');
      }

      const uid = uidValue.trim();
      const tenant = await this.centralDb.findTenantByUid(uid);

      if (!tenant) {
        throw new NotFoundException('User account not found.');
      }

      const connectionUrl =
        await this.provisioning.getTenantConnectionUri(tenant.databaseName, true);

      const db = this.connectTenant(connectionUrl);

      try {
        const existing = await db.orm.public.User
          .whereUnique({ uid })
          .first();

        if (!existing) {
          throw new NotFoundException('User account not found.');
        }

        if (existing.isActive !== 1) {
          throw new ConflictException('This account has already been deactivated.');
        }

        const updated = await db.orm.public.User
          .whereUnique({ uid })
          .update({ isActive: 0 });

        return {
          uid: updated.uid,
          isActive: updated.isActive,
        };
      } finally {
        await db.close();
      }
    }
  }
