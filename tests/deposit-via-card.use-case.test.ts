import { describe, it, expect, beforeEach } from "vitest";
import { Account } from "../src/core/domain/account";
import { Money } from "../src/core/domain/money";
import { InMemoryAccountRepository } from "../src/adapters/in-memory/in-memory-account-repository";
import { InMemoryTransactionRepository } from "../src/adapters/in-memory/in-memory-transaction-repository";
import { FakeNotificationService, FakePaymentGateway } from "../src/adapters/in-memory/fakes";
import { DepositViaCardUseCase } from "../src/core/use-cases/deposit-via-card.use-case";
import { PaymentDeclinedError } from "../src/core/errors/domain-errors";

describe("DepositViaCardUseCase", () => {
  let accountRepository: InMemoryAccountRepository;
  let transactionRepository: InMemoryTransactionRepository;
  let notificationService: FakeNotificationService;

  beforeEach(() => {
    accountRepository = new InMemoryAccountRepository();
    transactionRepository = new InMemoryTransactionRepository();
    notificationService = new FakeNotificationService();
    accountRepository.seed(new Account("acc-1", "user-1", Money.fromCents(0, "USD")));
  });

  it("credits the account when the card charge succeeds", async () => {
    const useCase = new DepositViaCardUseCase(
      accountRepository,
      transactionRepository,
      new FakePaymentGateway(true),
      notificationService
    );

    await useCase.execute({
      accountId: "acc-1",
      cardToken: "tok_visa",
      amountInCents: 2_500,
      currency: "USD",
    });

    const account = await accountRepository.findById("acc-1");
    expect(account!.currentBalance.cents).toBe(2_500);
  });

  it("does not touch the balance when the card is declined", async () => {
    const useCase = new DepositViaCardUseCase(
      accountRepository,
      transactionRepository,
      new FakePaymentGateway(false),
      notificationService
    );

    await expect(
      useCase.execute({
        accountId: "acc-1",
        cardToken: "tok_declined",
        amountInCents: 2_500,
        currency: "USD",
      })
    ).rejects.toBeInstanceOf(PaymentDeclinedError);

    const account = await accountRepository.findById("acc-1");
    expect(account!.currentBalance.cents).toBe(0);
    expect(transactionRepository.records).toHaveLength(0);
  });
});
