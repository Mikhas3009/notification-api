import type { Kysely } from 'kysely';
import type { TransactionManager } from '@application/ports/transaction-manager.port.js';
import type { Database } from './schema.js';
import { TransactionContext } from './transaction-context.js';

export class KyselyTransactionManager implements TransactionManager {
  public constructor(private readonly db: Kysely<Database>) {}

  public async runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    if (TransactionContext.current()) {
      return await work();
    }
    return await this.db.transaction().execute((trx) => TransactionContext.run(trx, work));
  }
}
