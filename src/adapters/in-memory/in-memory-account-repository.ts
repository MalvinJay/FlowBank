import { Account } from "../../core/domain/account";
import { AccountRepository } from "../../core/ports/account-repository.port";

/**
 * ADAPTER. Implements the AccountRepository port with a plain Map.
 * Used in unit tests so the use cases can be exercised in milliseconds,
 * with no database or Docker container involved.
 */
export class InMemoryAccountRepository implements AccountRepository {
  private readonly accounts = new Map<string, Account>();

  seed(account: Account): void {
    this.accounts.set(account.id, account);
  }

  async findById(accountId: string): Promise<Account | null> {
    return this.accounts.get(accountId) ?? null;
  }

  async save(account: Account): Promise<void> {
    this.accounts.set(account.id, account);
  }

  async withTransaction<T>(work: (repo: AccountRepository) => Promise<T>): Promise<T> {
    // No real transaction semantics needed for an in-memory map —
    // operations are already synchronous/atomic from the caller's view.
    return work(this);
  }
}
