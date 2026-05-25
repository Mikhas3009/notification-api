import type { Kysely, Transaction } from 'kysely';
import type { Database } from './schema.js';
import { TransactionContext } from './transaction-context.js';

export type Executor = Kysely<Database> | Transaction<Database>;

export function executor(db: Kysely<Database>): Executor {
  return TransactionContext.current() ?? db;
}
