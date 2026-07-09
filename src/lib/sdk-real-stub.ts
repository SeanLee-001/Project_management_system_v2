import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

let cachedPool: Pool | null = null;

function getPoolInternal(): Pool {
  if (!cachedPool) {
    cachedPool = new Pool({
      connectionString: DATABASE_URL,
      max: 20,
      idleTimeoutMillis: 30000,
    });
  }
  return cachedPool;
}

export async function getPool(): Promise<Pool> {
  return getPoolInternal();
}

export async function getDb<T extends Record<string, unknown> = Record<string, never>>(schema?: T): Promise<NodePgDatabase<T>> {
  const pool = getPoolInternal();
  if (schema) {
    return drizzle(pool, { schema }) as unknown as NodePgDatabase<T>;
  }
  return drizzle(pool) as unknown as NodePgDatabase<T>;
}

export function loadEnv(): void {}

export function getDbUrl(): string {
  return DATABASE_URL;
}

export class S3Storage {
  private files: Map<string, { buffer: Buffer; contentType: string }> = new Map();

  constructor(config: any) {}

  async uploadFile({ fileContent, fileName, contentType }: {
    fileContent: Buffer;
    fileName: string;
    contentType: string;
  }): Promise<string> {
    this.files.set(fileName, { buffer: fileContent, contentType });
    return fileName;
  }

  async generatePresignedUrl({ key, expireTime }: {
    key: string;
    expireTime: number;
  }): Promise<string> {
    return `/api/images/${key}`;
  }

  async getFile({ key }: { key: string }): Promise<{ buffer: Buffer; contentType: string } | null> {
    const file = this.files.get(key);
    if (!file) return null;
    return { buffer: file.buffer, contentType: file.contentType };
  }

  async deleteFile({ key }: { key: string }): Promise<void> {
    this.files.delete(key);
  }
}
