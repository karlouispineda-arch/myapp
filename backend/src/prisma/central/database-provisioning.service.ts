
import {
  Injectable,
  OnModuleInit,
} from '@nestjs/common';

interface NeonCreateDatabaseResponse {
  database: {
    id: number;
    name: string;
    owner_name: string;
  };
}

interface NeonConnectionUriResponse {
  uri: string;
}

interface NeonProjectResponse {
  project: {
    id: string;
    name: string;
  };
}

@Injectable()
export class DatabaseProvisioningService implements OnModuleInit {
  private apiKey!: string;
  private projectId!: string;
  private branchId!: string;
  private databaseOwner!: string;

  async onModuleInit() {
    this.apiKey = process.env.NEON_API_KEY ?? '';
    this.projectId = process.env.NEON_PROJECT_ID ?? '';
    this.branchId = process.env.NEON_BRANCH_ID ?? '';
    this.databaseOwner = process.env.NEON_DATABASE_OWNER ?? '';

    const missing = [
      ['NEON_API_KEY', this.apiKey],
      ['NEON_PROJECT_ID', this.projectId],
      ['NEON_BRANCH_ID', this.branchId],
      ['NEON_DATABASE_OWNER', this.databaseOwner],
    ]
      .filter(([, value]) => !value)
      .map(([name]) => name);

    if (missing.length > 0) {
      throw new Error(
        `Missing Neon configuration: ${missing.join(', ')}`,
      );
    }

    await this.testNeonConnection();
  }

  private async neonRequest<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const response = await fetch(
      `https://console.neon.tech/api/v2${endpoint}`,
      {
        ...options,
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...options.headers,
        },
      },
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(
        `Neon API error (${response.status}): ${error}`,
      );
    }

    return response.json() as Promise<T>;
  }

  async createTenantDatabase(databaseName: string): Promise<void> {
    if (!/^[a-z][a-z0-9_]{2,62}$/.test(databaseName)) {
      throw new Error('Invalid tenant database name.');
    }

    const project = encodeURIComponent(this.projectId);
    const branch = encodeURIComponent(this.branchId);

    const created = await this.neonRequest<NeonCreateDatabaseResponse>(
      `/projects/${project}/branches/${branch}/databases`,
      {
        method: 'POST',
        body: JSON.stringify({
          database: {
            name: databaseName,
            owner_name: this.databaseOwner,
          },
        }),
      },
    );

    console.log(`Tenant database created: ${created.database.name}`);
  }

  async getTenantConnectionUri(
    databaseName: string,
    pooled = true,
  ): Promise<string> {
    const project = encodeURIComponent(this.projectId);

    const query = new URLSearchParams({
      branch_id: this.branchId,
      database_name: databaseName,
      role_name: this.databaseOwner,
      pooled: String(pooled),
    });

    for (let attempt = 1; attempt <= 10; attempt++) {
      try {
        const result =
          await this.neonRequest<NeonConnectionUriResponse>(
            `/projects/${project}/connection_uri?${query}`,
          );

        if (result.uri) return result.uri;
      } catch (error) {
        if (attempt === 10) throw error;
      }

      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    throw new Error(
      `Could not retrieve connection URI for ${databaseName}`,
    );
  }

  async testNeonConnection(): Promise<NeonProjectResponse> {
    const project = encodeURIComponent(this.projectId);

    const result = await this.neonRequest<NeonProjectResponse>(
      `/projects/${project}`,
    );

    console.log('Neon API connected:', result.project.name);
    return result;
  }
}
