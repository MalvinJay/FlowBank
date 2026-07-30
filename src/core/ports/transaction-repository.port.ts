import { Transaction } from "../domain/transaction";

export interface TransactionRepository {
  record(transaction: Transaction): Promise<void>;
  listForAccount(accountId: string): Promise<Transaction[]>;
}
