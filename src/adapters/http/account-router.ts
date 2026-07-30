import { Router, Request, Response, NextFunction } from "express";
import { TransferFundsUseCase } from "../../core/use-cases/transfer-funds.use-case";
import { DepositViaCardUseCase } from "../../core/use-cases/deposit-via-card.use-case";
import {
  AccountNotFoundError,
  InsufficientFundsError,
  PaymentDeclinedError,
  AccountFrozenError,
} from "../../core/errors/domain-errors";

/**
 * DRIVING ADAPTER. This is the "controller" — and notice how thin it
 * is. It does exactly three things: parse the HTTP request, call a
 * use case, and translate the result (or error) back into an HTTP
 * response. No business rules live here.
 */
export function createAccountRouter(
  transferFunds: TransferFundsUseCase,
  depositViaCard: DepositViaCardUseCase
): Router {
  const router = Router();

  router.post("/transfers", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { fromAccountId, toAccountId, amountInCents, currency } = req.body;
      const transaction = await transferFunds.execute({
        fromAccountId,
        toAccountId,
        amountInCents,
        currency,
      });
      res.status(201).json({ transactionId: transaction.id });
    } catch (err) {
      next(err);
    }
  });

  router.post("/deposits/card", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accountId, cardToken, amountInCents, currency } = req.body;
      const transaction = await depositViaCard.execute({
        accountId,
        cardToken,
        amountInCents,
        currency,
      });
      res.status(201).json({ transactionId: transaction.id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

/** Central place mapping domain errors to HTTP status codes. */
export function accountErrorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AccountNotFoundError) return res.status(404).json({ error: err.message });
  if (err instanceof InsufficientFundsError) return res.status(422).json({ error: err.message });
  if (err instanceof AccountFrozenError) return res.status(423).json({ error: err.message });
  if (err instanceof PaymentDeclinedError) return res.status(402).json({ error: err.message });

  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
}
