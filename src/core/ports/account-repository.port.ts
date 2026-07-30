import { Account } from "../domain/account";

/**
 * PORT. The core depends on this interface only — never on a concrete
 * database driver. Any adapter (Postgres, Mongo, in-memory for tests)
 * can implement it interchangeably.
 */
export interface AccountRepository {
  findById(accountId: string): Promise<Account | null>;
  save(account: Account): Promise<void>;
  /**
   * Runs the given work inside a single atomic transaction and
   * commits/rolls back as a unit. Needed for operations like
   * transfers that touch two accounts at once.
   */
  withTransaction<T>(work: (repo: AccountRepository) => Promise<T>): Promise<T>;
}
