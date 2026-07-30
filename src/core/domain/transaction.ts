import { Money } from "./money";

export type TransactionType = "transfer" | "card_deposit";

export class Transaction {
  constructor(
    public readonly id: string,
    public readonly type: TransactionType,
    public readonly fromAccountId: string | null,
    public readonly toAccountId: string,
    public readonly amount: Money,
    public readonly occurredAt: Date
  ) {}
}
