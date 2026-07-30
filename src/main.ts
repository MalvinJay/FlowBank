import express from "express";
import { Pool } from "pg";
import { PostgresAccountRepository } from "./adapters/postgres/postgres-account-repository";
import { PostgresTransactionRepository } from "./adapters/postgres/postgres-transaction-repository";
import { StripePaymentGateway } from "./adapters/stripe/stripe-payment-gateway";
import { EmailNotificationAdapter } from "./adapters/email/email-notification-adapter";
import { createAccountRouter, accountErrorHandler } from "./adapters/http/account-router";
import { TransferFundsUseCase } from "./core/use-cases/transfer-funds.use-case";
import { DepositViaCardUseCase } from "./core/use-cases/deposit-via-card.use-case";

/**
 * COMPOSITION ROOT.
 *
 * This is the ONLY file that is allowed to know about every concrete
 * adapter at once. It reads config, builds the adapters, injects them
 * into the use cases, and hands the wired use cases to the HTTP layer.
 *
 * Swapping Stripe for Paystack, or Postgres for Mongo, means changing
 * a handful of lines in this file — and nowhere else.
 */
function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  const accountRepository = new PostgresAccountRepository(pool);
  const transactionRepository = new PostgresTransactionRepository(pool);
  const paymentGateway = new StripePaymentGateway(process.env.STRIPE_SECRET_KEY!);
  const notificationService = new EmailNotificationAdapter(
    process.env.SMTP_URL!,
    "no-reply@example-bank.com"
  );

  const transferFunds = new TransferFundsUseCase(
    accountRepository,
    transactionRepository,
    notificationService
  );

  const depositViaCard = new DepositViaCardUseCase(
    accountRepository,
    transactionRepository,
    paymentGateway,
    notificationService
  );

  const app = express();
  app.use(express.json());
  app.use("/accounts", createAccountRouter(transferFunds, depositViaCard));
  app.use(accountErrorHandler);

  const port = process.env.PORT ?? 3000;
  app.listen(port, () => console.log(`Banking API listening on :${port}`));
}

main();
