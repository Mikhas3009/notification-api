import { z } from 'zod';
import type { AppConfig } from './app-config.js';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HTTP_HOST: z.string().default('0.0.0.0'),
  HTTP_PORT: z.coerce.number().int().min(0).max(65535).default(3000),
  DATABASE_URL: z.string().min(1),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).default(10),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace'])
    .default('info'),
  LOG_PRETTY: z
    .string()
    .default('false')
    .transform((value) => value === 'true'),
});

export function loadAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  const data = parsed.data;

  return {
    env: data.NODE_ENV,
    http: { host: data.HTTP_HOST, port: data.HTTP_PORT },
    database: { url: data.DATABASE_URL, poolMax: data.DATABASE_POOL_MAX },
    logging: { level: data.LOG_LEVEL, pretty: data.LOG_PRETTY },
  };
}
