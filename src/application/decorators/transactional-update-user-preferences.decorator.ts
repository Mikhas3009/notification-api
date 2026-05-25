import type { TransactionManager } from '../ports/transaction-manager.port.js';
import type { UpdateUserPreferencesInput } from '../dto/update-user-preferences.dto.js';
import type { UseCase } from '../use-cases/use-case.js';

export class TransactionalUpdateUserPreferencesUseCase
  implements UseCase<UpdateUserPreferencesInput, void>
{
  public constructor(
    private readonly inner: UseCase<UpdateUserPreferencesInput, void>,
    private readonly transactions: TransactionManager,
  ) {}

  public async execute(input: UpdateUserPreferencesInput): Promise<void> {
    await this.transactions.runInTransaction(() => this.inner.execute(input));
  }
}
