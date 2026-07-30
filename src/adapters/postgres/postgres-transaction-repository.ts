import { Pool } from "pg";
import { Transaction } from "../../core/domain/transaction";
import { TransactionRepository } from "../../core/ports/transaction-repository.port";
import { Money } from "../../core/domain/money";

export class PostgresTransactionRepository implements TransactionRepository {
  constructor(private readonly pool: Pool) {}

  async record(transaction: Transaction): Promise<void> {
    await this.pool.query(
      `INSERT INTO transactions
         (id, type, from_account_id, to_account_id, amount_cents, currency, occurred_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        transaction.id,
        transaction.type,
        transaction.fromAccountId,
        transaction.toAccountId,
        transaction.amount.cents,
        transaction.amount.currencyCode,
        transaction.occurredAt,
      ]
    );
  }

  async listForAccount(accountId: string): Promise<Transaction[]> {
    const result = await this.pool.query(
      `SELECT * FROM transactions
       WHERE from_account_id = $1 OR to_account_id = $1
       ORDER BY occurred_at DESC`,
      [accountId]
    );
    return result.rows.map(
      (row) =>
        new Transaction(
          row.id,
          row.type,
          row.from_account_id,
          row.to_account_id,
          Money.fromCents(row.amount_cents, row.currency),
          row.occurred_at
        )
    );
  }
}
