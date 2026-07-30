import { Pool, PoolClient } from "pg";
import { Account, AccountStatus } from "../../core/domain/account";
import { Money } from "../../core/domain/money";
import { AccountRepository } from "../../core/ports/account-repository.port";

/**
 * ADAPTER. The only file in the codebase allowed to import `pg` or
 * write raw SQL for accounts. If we ever migrate to Mongo or a
 * different Postgres client, this file is the entire blast radius.
 */
export class PostgresAccountRepository implements AccountRepository {
  constructor(private readonly pool: Pool, private readonly client?: PoolClient) {}

  private get runner(): Pool | PoolClient {
    return this.client ?? this.pool;
  }

  async findById(accountId: string): Promise<Account | null> {
    const result = await this.runner.query(
      `SELECT id, owner_id, balance_cents, currency, status
       FROM accounts WHERE id = $1`,
      [accountId]
    );
    if (result.rowCount === 0) return null;

    const row = result.rows[0];
    return new Account(
      row.id,
      row.owner_id,
      Money.fromCents(row.balance_cents, row.currency),
      row.status as AccountStatus
    );
  }

  async save(account: Account): Promise<void> {
    await this.runner.query(
      `UPDATE accounts SET balance_cents = $1, status = $2 WHERE id = $3`,
      [account.currentBalance.cents, account.currentStatus, account.id]
    );
  }

  async withTransaction<T>(work: (repo: AccountRepository) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const scopedRepo = new PostgresAccountRepository(this.pool, client);
      const result = await work(scopedRepo);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}
