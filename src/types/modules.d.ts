declare module 'coze-coding-dev-sdk' {
  import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
  import type { Pool } from 'pg';

  export class S3Storage {
    constructor(config: {
      endpointUrl?: string;
      accessKey: string;
      secretKey: string;
      bucketName?: string;
      region: string;
    });
    uploadFile(params: {
      fileContent: Buffer;
      fileName: string;
      contentType: string;
    }): Promise<string>;
    generatePresignedUrl(params: {
      key: string;
      expireTime: number;
    }): Promise<string>;
    getFile(params: { key: string }): Promise<{ buffer: Buffer; contentType: string } | null>;
    deleteFile(params: { key: string }): Promise<void>;
  }

  export function loadEnv(): void;
  export function getDbUrl(): string;
  export function getPool(config?: any): Promise<Pool>;
  export function getDb<T extends Record<string, unknown> = Record<string, never>>(schema?: T): Promise<NodePgDatabase<T>>;
  export function getClient(): Promise<any>;
  export function closePool(): Promise<void>;
}

declare module 'pinyin-pro' {
  export function pinyin(text: string, options?: any): string;
  export function match(text: string, pattern: string): boolean;
  export default { pinyin, match };
}
