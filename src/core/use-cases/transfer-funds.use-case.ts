import { randomUUID } from "crypto";
import { Money } from "../domain/money";
import { Transaction } from "../domain/transaction";
import { AccountRepository } from "../ports/account-repository.port";
import { TransactionRepository } from "../ports/transaction-repository.port";
import { NotificationService } from "../ports/notification-service.port";
import { AccountNotFoundError } from "../errors/domain-errors";

export interface TransferFundsRequest {
  fromAccountId: string;
  toAccountId: string;
  amountInCents: number;
  currency: string;
}

/**
 * Use case: move money between two accounts.
 *
 * This class only ever talks to PORTS (interfaces). It has never heard
 * of Express, Postgres, or Stripe, which is exactly why it's trivial
 * to unit test — see tests/transfer-funds.use-case.test.ts.
 */
export class TransferFundsUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly transactionRepository: TransactionRepository,
    private readonly notificationService: NotificationService
  ) {}

  async execute(request: TransferFundsRequest): Promise<Transaction> {
    const amount = Money.fromCents(request.amountInCents, request.currency);

    return this.accountRepository.withTransaction(async (repo) => {
      const fromAccount = await repo.findById(request.fromAccountId);
      if (!fromAccount) throw new AccountNotFoundError(request.fromAccountId);

      const toAccount = await repo.findById(request.toAccountId);
      if (!toAccount) throw new AccountNotFoundError(request.toAccountId);

      // All the interesting business rules (insufficient funds, frozen
      // accounts, currency checks) live inside the Account entity itself.
      fromAccount.withdraw(amount);
      toAccount.deposit(amount);

      await repo.save(fromAccount);
      await repo.save(toAccount);

      const transaction = new Transaction(
        randomUUID(),
        "transfer",
        fromAccount.id,
        toAccount.id,
        amount,
        new Date()
      );
      await this.transactionRepository.record(transaction);

      await this.notificationService.notifyTransferCompleted(
        toAccount.ownerId,
        amount.toString()
      );

      return transaction;
    });
  }
}
