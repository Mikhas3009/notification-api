import type { TransactionManager } from '@application/ports/transaction-manager.port.js';

export class FakeTransactionManager implements TransactionManager {
  public calls = 0;

  public async runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    this.calls += 1;
    return await work();
  }
}
