import { randomUUID } from "crypto";
import { Money } from "../domain/money";
import { Transaction } from "../domain/transaction";
import { AccountRepository } from "../ports/account-repository.port";
import { TransactionRepository } from "../ports/transaction-repository.port";
import { PaymentGateway } from "../ports/payment-gateway.port";
import { NotificationService } from "../ports/notification-service.port";
import { AccountNotFoundError, PaymentDeclinedError } from "../errors/domain-errors";

export interface DepositViaCardRequest {
  accountId: string;
  cardToken: string;
  amountInCents: number;
  currency: string;
}

/**
 * Use case: top up an account balance by charging a card.
 *
 * Notice this use case doesn't know it's "using Stripe" — it depends
 * on the PaymentGateway port. Swap StripePaymentGateway for
 * PaystackPaymentGateway in the composition root and nothing here
 * changes.
 */
export class DepositViaCardUseCase {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly transactionRepository: TransactionRepository,
    private readonly paymentGateway: PaymentGateway,
    private readonly notificationService: NotificationService
  ) {}

  async execute(request: DepositViaCardRequest): Promise<Transaction> {
    const account = await this.accountRepository.findById(request.accountId);
    if (!account) throw new AccountNotFoundError(request.accountId);

    const amount = Money.fromCents(request.amountInCents, request.currency);

    const charge = await this.paymentGateway.chargeCard(request.cardToken, amount);
    if (!charge.success) {
      throw new PaymentDeclinedError(charge.failureReason ?? "unknown reason");
    }

    account.deposit(amount);
    await this.accountRepository.save(account);

    const transaction = new Transaction(
      randomUUID(),
      "card_deposit",
      null,
      account.id,
      amount,
      new Date()
    );
    await this.transactionRepository.record(transaction);

    await this.notificationService.notifyDepositCompleted(account.ownerId, amount.toString());

    return transaction;
  }
}
