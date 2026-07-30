import { Money } from "./money";
import { AccountFrozenError, InsufficientFundsError } from "../errors/domain-errors";

export type AccountStatus = "active" | "frozen" | "closed";

/**
 * Account entity.
 *
 * All money-movement rules live HERE, not in a controller, not in a
 * SQL migration, not in a Stripe webhook handler. This is the one
 * place in the whole system that is allowed to decide whether a
 * balance is allowed to change.
 */
export class Account {
  constructor(
    public readonly id: string,
    public readonly ownerId: string,
    private balance: Money,
    private status: AccountStatus = "active"
  ) {}

  get currentBalance(): Money {
    return this.balance;
  }

  get currentStatus(): AccountStatus {
    return this.status;
  }

  deposit(amount: Money): void {
    this.assertActive();
    this.balance = this.balance.add(amount);
  }

  withdraw(amount: Money): void {
    this.assertActive();
    if (!this.balance.isGreaterThanOrEqualTo(amount)) {
      throw new InsufficientFundsError(this.id);
    }
    this.balance = this.balance.subtract(amount);
  }

  freeze(): void {
    this.status = "frozen";
  }

  private assertActive(): void {
    if (this.status !== "active") {
      throw new AccountFrozenError(this.id);
    }
  }
}
