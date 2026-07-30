import { describe, it, expect, beforeEach } from "vitest";
import { Account } from "../src/core/domain/account";
import { Money } from "../src/core/domain/money";
import { InMemoryAccountRepository } from "../src/adapters/in-memory/in-memory-account-repository";
import { InMemoryTransactionRepository } from "../src/adapters/in-memory/in-memory-transaction-repository";
import { FakeNotificationService } from "../src/adapters/in-memory/fakes";
import { TransferFundsUseCase } from "../src/core/use-cases/transfer-funds.use-case";
import { InsufficientFundsError, AccountNotFoundError } from "../src/core/errors/domain-errors";

/**
 * These tests exercise real business logic end to end — through the
 * use case, into the Account entity's rules — using zero Docker
 * containers, zero network calls, and zero mocking frameworks. This
 * is the payoff of hexagonal isolation: the core is cheap to test
 * because it depends on nothing concrete.
 */
describe("TransferFundsUseCase", () => {
  let accountRepository: InMemoryAccountRepository;
  let transactionRepository: InMemoryTransactionRepository;
  let notificationService: FakeNotificationService;
  let useCase: TransferFundsUseCase;

  beforeEach(() => {
    accountRepository = new InMemoryAccountRepository();
    transactionRepository = new InMemoryTransactionRepository();
    notificationService = new FakeNotificationService();
    useCase = new TransferFundsUseCase(accountRepository, transactionRepository, notificationService);
  });

  it("moves money from one account to another", async () => {
    accountRepository.seed(new Account("acc-1", "user-1", Money.fromCents(10_000, "USD")));
    accountRepository.seed(new Account("acc-2", "user-2", Money.fromCents(0, "USD")));

    await useCase.execute({
      fromAccountId: "acc-1",
      toAccountId: "acc-2",
      amountInCents: 4_000,
      currency: "USD",
    });

    const from = await accountRepository.findById("acc-1");
    const to = await accountRepository.findById("acc-2");

    expect(from!.currentBalance.cents).toBe(6_000);
    expect(to!.currentBalance.cents).toBe(4_000);
  });

  it("records a transaction and sends a notification", async () => {
    accountRepository.seed(new Account("acc-1", "user-1", Money.fromCents(10_000, "USD")));
    accountRepository.seed(new Account("acc-2", "user-2", Money.fromCents(0, "USD")));

    await useCase.execute({
      fromAccountId: "acc-1",
      toAccountId: "acc-2",
      amountInCents: 4_000,
      currency: "USD",
    });

    expect(transactionRepository.records).toHaveLength(1);
    expect(notificationService.sent).toEqual(["transfer:user-2:40.00 USD"]);
  });

  it("rejects a transfer that exceeds the sender's balance", async () => {
    accountRepository.seed(new Account("acc-1", "user-1", Money.fromCents(1_000, "USD")));
    accountRepository.seed(new Account("acc-2", "user-2", Money.fromCents(0, "USD")));

    await expect(
      useCase.execute({
        fromAccountId: "acc-1",
        toAccountId: "acc-2",
        amountInCents: 5_000,
        currency: "USD",
      })
    ).rejects.toBeInstanceOf(InsufficientFundsError);

    // Balances must be untouched — the rejected transfer shouldn't
    // partially apply.
    const from = await accountRepository.findById("acc-1");
    expect(from!.currentBalance.cents).toBe(1_000);
  });

  it("rejects a transfer to a non-existent account", async () => {
    accountRepository.seed(new Account("acc-1", "user-1", Money.fromCents(1_000, "USD")));

    await expect(
      useCase.execute({
        fromAccountId: "acc-1",
        toAccountId: "does-not-exist",
        amountInCents: 500,
        currency: "USD",
      })
    ).rejects.toBeInstanceOf(AccountNotFoundError);
  });
});
