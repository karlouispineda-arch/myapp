
import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
  ConflictException,
} from '@nestjs/common';
import { Pool } from 'pg';

export interface TenantDirectoryRecord {
  id: string;
  username: string;
  email: string;
  databaseName: string;
}

@Injectable()
export class CentralDatabaseService
  implements OnModuleInit, OnModuleDestroy
{
  private pool!: Pool;

  async onModuleInit() {
    const connectionString = process.env.CENTRAL_DATABASE_URL;

    if (!connectionString) {
      throw new Error('CENTRAL_DATABASE_URL is not configured');
    }

    this.pool = new Pool({ connectionString });
    await this.pool.query('SELECT 1');

    console.log('Central database connected.');
  }

  async onModuleDestroy() {
    await this.pool?.end();
  }

  async findTenantByLogin(
    login: string,
  ): Promise<TenantDirectoryRecord | null> {
    const result = await this.pool.query<TenantDirectoryRecord>(
      `SELECT id, username, email, "databaseName"
       FROM "TenantDirectory"
       WHERE username = $1 OR email = $1
       LIMIT 1`,
      [login],
    );

    return result.rows[0] ?? null;
  }

  async findTenantByUid(
    uid: string,
  ): Promise<TenantDirectoryRecord | null> {
    const result = await this.pool.query<TenantDirectoryRecord>(
      `SELECT id, username, email, "databaseName"
       FROM "TenantDirectory"
       WHERE id = $1
       LIMIT 1`,
      [uid],
    );

    return result.rows[0] ?? null;
  }

  async registerTenant(
    id: string,
    username: string,
    email: string,
    databaseName: string,
  ): Promise<void> {
    try {
      await this.pool.query(
        `INSERT INTO "TenantDirectory"
          (id, username, email, "databaseName")
         VALUES ($1, $2, $3, $4)`,
        [id, username, email, databaseName],
      );
    } catch (error: any) {
      if (error.code === '23505') {
        throw new ConflictException(
          'Username or email is already registered.',
        );
      }

      throw error;
    }
  }

  async deleteTenant(uid: string): Promise<void> {
    await this.pool.query(
      `DELETE FROM "TenantDirectory" WHERE id = $1`,
      [uid],
    );
  }

  async isUsernameOrEmailTaken(
    username: string,
    email: string,
  ): Promise<boolean> {
    const result = await this.pool.query(
      `SELECT 1 FROM "TenantDirectory"
       WHERE username = $1 OR email = $2
       LIMIT 1`,
      [username, email],
    );

    return result.rowCount !== null && result.rowCount > 0;
  }
  async updateTenantIdentity(
    uid: string,
    username: string,
    email: string,
  ): Promise<void> {
    try {
      await this.pool.query(
        `UPDATE "TenantDirectory"
        SET username = $2, email = $3
        WHERE id = $1`,
        [uid, username, email],
      );
    } catch (error: any) {
      if (error.code === '23505') {
        throw new ConflictException(
          'Username or email is already registered.',
        );
      }
      throw error;
    }
  }
}
