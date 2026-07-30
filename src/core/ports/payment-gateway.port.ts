import { Money } from "../domain/money";

export interface ChargeResult {
  success: boolean;
  providerReference: string;
  failureReason?: string;
}

/**
 * PORT. Abstracts "charge a card somewhere". The core has no idea
 * whether the concrete adapter is Stripe, Paystack, or a fake used
 * in tests — and it should never need to know.
 */
export interface PaymentGateway {
  chargeCard(cardToken: string, amount: Money): Promise<ChargeResult>;
}
