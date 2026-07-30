export class InsufficientFundsError extends Error {
  constructor(accountId: string) {
    super(`Account ${accountId} has insufficient funds for this operation`);
    this.name = "InsufficientFundsError";
  }
}

export class AccountNotFoundError extends Error {
  constructor(accountId: string) {
    super(`Account ${accountId} was not found`);
    this.name = "AccountNotFoundError";
  }
}

export class AccountFrozenError extends Error {
  constructor(accountId: string) {
    super(`Account ${accountId} is frozen and cannot process transactions`);
    this.name = "AccountFrozenError";
  }
}

export class PaymentDeclinedError extends Error {
  constructor(reason: string) {
    super(`Payment declined: ${reason}`);
    this.name = "PaymentDeclinedError";
  }
}
