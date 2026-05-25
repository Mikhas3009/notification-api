import { AsyncLocalStorage } from 'node:async_hooks';
import type { Transaction } from 'kysely';
import type { Database } from './schema.js';

const storage = new AsyncLocalStorage<Transaction<Database>>();

export const TransactionContext = {
  current(): Transaction<Database> | undefined {
    return storage.getStore();
  },
  run<T>(trx: Transaction<Database>, fn: () => Promise<T>): Promise<T> {
    return storage.run(trx, fn);
  },
};
