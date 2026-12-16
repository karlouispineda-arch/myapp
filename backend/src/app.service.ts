
import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  OnModuleDestroy,
  UnauthorizedException
} from '@nestjs/common';

import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './prisma/contract.d.js';
import contractJson from './prisma/contract.json' with { type: 'json' };

import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';


const contract = contractFromJson<Contract>(contractJson);

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing from .env');
}

const db = postgres({
  contract,
  url: process.env.DATABASE_URL,
});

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
    scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(`scrypt$${salt}$${derivedKey.toString('hex')}`);
    });
  });
}

function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const parts = storedHash.split('$');

    if (parts.length !== 3 || parts[0] !== 'scrypt') {
      resolve(false);
      return;
    }

    const salt = parts[1];
    const originalHash = Buffer.from(parts[2], 'hex');

    if (!salt || originalHash.length !== 64) {
      resolve(false);
      return;
    }

    scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(
        timingSafeEqual(
          originalHash,
          derivedKey as Buffer,
        ),
      );
    });
  });
}

@Injectable()
export class AppService implements OnModuleDestroy {
  getHello(): string {
    return 'Hello World!';
  }
  
  async findActiveUserByUid(uid: string) {
  const user = await db.orm.public.User
    .whereUnique({ uid })
    .first();

  if (!user || user.isActive !== 1) {
    return null;
  }

  // Return safe account information only.
  return {
    id: user.uid,
    uid: user.uid,
    full_name: user.full_name,
    nickname: user.nickname,
    address: user.address,
    birthday: user.birthday,
    contact: user.contact,
    username: user.username,
    email: user.email,
    isActive: user.isActive,
  };
}

  async onModuleDestroy() {
    await db.close();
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

    // Check required fields
    const values = [
      full_name,
      nickname,
      address,
      birthday,
      contact_number,
      username,
      email,
      password,
      confirmpass,
    ];

    if (values.some(value => typeof value !== 'string' || !value.trim())) {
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
    const confirm = confirmpass as string;

    // Full name
    if (!/^[A-Za-z\s]+$/.test(fullName)) {
      throw new BadRequestException(
        'Full name must contain letters and spaces only.',
      );
    }

    // Nickname
    if (!/^[A-Za-z0-9]+$/.test(nick)) {
      throw new BadRequestException(
        'Nickname must contain letters and numbers only.',
      );
    }

    // Birthday: DD/MM/YYYY
    const birthdayMatch = birth.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (!birthdayMatch) {
      throw new BadRequestException(
        'Birthday must use DD/MM/YYYY format.',
      );
    }

    const day = Number(birthdayMatch[1]);
    const month = Number(birthdayMatch[2]);
    const year = Number(birthdayMatch[3]);

    const birthdayDate = new Date(Date.UTC(year, month - 1, day));

    const birthdayForDatabase = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    if (
      birthdayDate.getUTCFullYear() !== year ||
      birthdayDate.getUTCMonth() !== month - 1 ||
      birthdayDate.getUTCDate() !== day
    ) {
      throw new BadRequestException('Invalid birthday.');
    }

    const today = new Date();
    const todayDate = Date.UTC(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );

    if (birthdayDate.getTime() > todayDate) {
      throw new BadRequestException('Birthday cannot be in the future.');
    }

    let age = today.getFullYear() - year;

    if (
      today.getMonth() + 1 < month ||
      (today.getMonth() + 1 === month && today.getDate() < day)
    ) {
      age--;
    }

    if (age < 1) {
      throw new BadRequestException('User must be at least 1 year old.');
    }

    // Contact number
    if (!/^\d{11}$/.test(contact)) {
      throw new BadRequestException(
        'Contact number must contain exactly 11 digits.',
      );
    }

    // Email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      throw new BadRequestException('Invalid email address.');
    }

    // Password
    const passwordPattern =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

    if (!passwordPattern.test(pass)) {
      throw new BadRequestException(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      );
    }

    if (pass !== confirm) {
      throw new BadRequestException('Passwords do not match.');
    }

    // Check duplicate email
    const existingEmail = await db.orm.public.User
      .whereUnique({ email: mail })
      .first();

    if (existingEmail) {
      throw new ConflictException('Email is already registered.');
    }

    // Check duplicate username
    const existingUsername = await db.orm.public.User
      .whereUnique({ username: user })
      .first();

    if (existingUsername) {
      throw new ConflictException('Username is already taken.');
    }

    // Hash password
    const passwordhash = await hashPassword(pass);

    // Save user to NeonDB
    const createdUser = await db.orm.public.User.create({
      uid: randomUUID(),
      full_name: fullName,
      nickname: nick,
      address: userAddress,
      birthday: birthdayForDatabase,
      contact,
      username: user,
      email: mail,
      passwordhash,
      isActive: 1,
    });

    // Never return the password or password hash
    return {
      users_id: createdUser.id,
      uid: createdUser.uid,
      full_name: createdUser.full_name,
      nickname: createdUser.nickname,
      address: createdUser.address,
      birthday: createdUser.birthday,
      contact: createdUser.contact,
      username: createdUser.username,
      email: createdUser.email,
      isActive: createdUser.isActive,
    };
  }

  async login(body: Record<string, unknown>) {
    const identifier =
      typeof body.identifier === 'string'
        ? body.identifier.trim().toLowerCase()
        : '';

    const password =
      typeof body.password === 'string'
        ? body.password
        : '';

    if (!identifier || !password) {
      throw new BadRequestException(
        'Username/email and password are required.',
      );
    }

    // Search using email or username.
    const user = identifier.includes('@')
      ? await db.orm.public.User.whereUnique({
          email: identifier.toLowerCase(),
        }).first()
      : await db.orm.public.User.whereUnique({
          username: identifier,
        }).first();

    // Do not reveal whether an account exists.
    if (!user) {
      throw new UnauthorizedException(
        'Invalid username/email or password.',
      );
    }

    // Verify password against the stored scrypt hash.
    const passwordIsValid = await verifyPassword(
      password,
      user.passwordhash,
    );

    if (!passwordIsValid) {
      throw new UnauthorizedException(
        'Invalid username/email or password.',
      );
    }

    if (user.isActive !== 1) {
      throw new UnauthorizedException(
        'This account is inactive.',
      );
    }

    // Return account information, never the password hash.
    return {
      uid: user.uid,
      full_name: user.full_name,
      nickname: user.nickname,
      address: user.address,
      birthday: user.birthday,
      contact: user.contact,
      username: user.username,
      email: user.email,
      isActive: user.isActive,
    };
  }

  async update(
  uidValue: string,
  body: Record<string, unknown>,
) {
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

  // Check UID from authenticated user.
  if (typeof uidValue !== 'string' || !uidValue.trim()) {
    throw new BadRequestException('User ID is required.');
  }

  const userUid = uidValue.trim();

  // Check required fields (password is optional during update).
  const requiredValues = [
    full_name,
    nickname,
    address,
    birthday,
    contact_number,
    username,
    email,
  ];

  if (
    requiredValues.some(
      value => typeof value !== 'string' || !value.trim(),
    )
  ) {
    throw new BadRequestException('All account fields are required.');
  }

  // Find the account using its unique UID.
  const existingUser = await db.orm.public.User
    .whereUnique({ uid: userUid })
    .first();

  if (!existingUser) {
    throw new BadRequestException('User account not found.');
  }

  if (existingUser.isActive !== 1) {
    throw new ConflictException('This account is deactivated.');
  }

  const fullName = (full_name as string).trim();
  const nick = (nickname as string).trim();
  const userAddress = (address as string).trim();
  const birth = (birthday as string).trim();
  const contact = (contact_number as string).trim();
  const user = (username as string).trim().toLowerCase();
  const mail = (email as string).trim().toLowerCase();

  // Full name
  if (!/^[A-Za-z\s]+$/.test(fullName)) {
    throw new BadRequestException(
      'Full name must contain letters and spaces only.',
    );
  }

  // Nickname
  if (!/^[A-Za-z0-9]+$/.test(nick)) {
    throw new BadRequestException(
      'Nickname must contain letters and numbers only.',
    );
  }

  // Birthday: DD/MM/YYYY
  const birthdayMatch = birth.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); 

  if (!birthdayMatch) {
    throw new BadRequestException(
      'Birthday must use DD/MM/YYYY format.',
    );
  }

  const day = Number(birthdayMatch[1]);
  const month = Number(birthdayMatch[2]);
  const year = Number(birthdayMatch[3]);

  const birthdayDate = new Date(Date.UTC(year, month - 1, day));

  if (
    birthdayDate.getUTCFullYear() !== year ||
    birthdayDate.getUTCMonth() !== month - 1 ||
    birthdayDate.getUTCDate() !== day
  ) {
    throw new BadRequestException('Invalid birthday.');
  }

  const today = new Date();

  const todayDate = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  if (birthdayDate.getTime() > todayDate) {
    throw new BadRequestException('Birthday cannot be in the future.');
  }

  let age = today.getFullYear() - year;

  if (
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day)
  ) {
    age--;
  }

  if (age < 1) {
    throw new BadRequestException('User must be at least 1 year old.');
  }

  const birthdayForDatabase =
    `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  // Contact number
  if (!/^\d{11}$/.test(contact)) {
    throw new BadRequestException(
      'Contact number must contain exactly 11 digits.',
    );
  }

  // Email
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    throw new BadRequestException('Invalid email address.');
  }

  // Check duplicate email.
  const existingEmail = await db.orm.public.User
    .whereUnique({ email: mail })
    .first();

  if (existingEmail && existingEmail.uid !== userUid) {
    throw new ConflictException('Email is already registered.');
  }

  // Check duplicate username.
  const existingUsername = await db.orm.public.User
    .whereUnique({ username: user })
    .first();

  if (existingUsername && existingUsername.uid !== userUid) {
    throw new ConflictException('Username is already taken.');
  }

  // Prepare the account information to update.
  const updateData: Record<string, unknown> = {
    full_name: fullName,
    nickname: nick,
    address: userAddress,
    birthday: birthdayForDatabase,
    contact,
    username: user,
    email: mail,
  };

  // Update password only when the user provides a new one.
  const newPassword =
    typeof password === 'string' ? password : '';

  const confirmPassword =
    typeof confirmpass === 'string' ? confirmpass : '';

  if (newPassword || confirmPassword) {
    if (!newPassword || !confirmPassword) {
      throw new BadRequestException(
        'Both password and confirm password are required.',
      );
    }

    const passwordPattern =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

    if (!passwordPattern.test(newPassword)) {
      throw new BadRequestException(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      );
    }

    if (newPassword !== confirmPassword) {
      throw new BadRequestException('Passwords do not match.');
    }

    updateData.passwordhash = await hashPassword(newPassword);
  }

  // Update the account in NeonDB.
  const updatedUser = await db.orm.public.User
    .whereUnique({ uid: userUid })
    .update(updateData);

  if (!updatedUser) {
    throw new BadRequestException('Unable to update user account.');
  }

  // Return safe account information.
  return {
    uid: updatedUser.uid,
    full_name: updatedUser.full_name,
    nickname: updatedUser.nickname,
    address: updatedUser.address,
    birthday: updatedUser.birthday,
    contact: updatedUser.contact,
    username: updatedUser.username,
    email: updatedUser.email,
    isActive: updatedUser.isActive,
  };
}


async deleteAccount(uidValue: unknown) {
  // Check UID.
  if (typeof uidValue !== 'string' || !uidValue.trim()) {
    throw new BadRequestException('User ID is required.');
  }

  const uid = uidValue.trim();

  // Find the account.
  const existingUser = await db.orm.public.User
    .whereUnique({ uid })
    .first();

  if (!existingUser) {
    throw new NotFoundException('User account not found.');
  }

  // Check whether the account is already deactivated.
  if (existingUser.isActive !== 1) {
    throw new ConflictException(
      'This account has already been deactivated.',
    );
  }

  // Soft delete: change isActive from 1 to 0.
  const updatedUser = await db.orm.public.User
    .whereUnique({ uid })
    .update({
      isActive: 0,
    });

  if (!updatedUser) {
    throw new BadRequestException(
      'Unable to deactivate user account.',
    );
  }

  return {
    uid: updatedUser.uid,
    isActive: updatedUser.isActive,
  };
}

}
