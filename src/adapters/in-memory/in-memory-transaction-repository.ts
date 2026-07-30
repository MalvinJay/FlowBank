import { Transaction } from "../../core/domain/transaction";
import { TransactionRepository } from "../../core/ports/transaction-repository.port";

export class InMemoryTransactionRepository implements TransactionRepository {
  public readonly records: Transaction[] = [];

  async record(transaction: Transaction): Promise<void> {
    this.records.push(transaction);
  }

  async listForAccount(accountId: string): Promise<Transaction[]> {
    return this.records.filter(
      (t) => t.fromAccountId === accountId || t.toAccountId === accountId
    );
  }
}
