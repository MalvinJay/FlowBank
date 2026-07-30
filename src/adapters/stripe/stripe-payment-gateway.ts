import Stripe from "stripe";
import { Money } from "../../core/domain/money";
import { ChargeResult, PaymentGateway } from "../../core/ports/payment-gateway.port";

/**
 * ADAPTER. The only file allowed to import the `stripe` package.
 * If the business switches processors (Paystack, Flutterwave, Adyen),
 * you write ONE new file implementing PaymentGateway — the two use
 * cases in core/use-cases never change.
 */
export class StripePaymentGateway implements PaymentGateway {
  private readonly stripe: Stripe;

  constructor(secretKey: string) {
    this.stripe = new Stripe(secretKey, { apiVersion: "2024-06-20" });
  }

  async chargeCard(cardToken: string, amount: Money): Promise<ChargeResult> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: amount.cents,
        currency: amount.currencyCode.toLowerCase(),
        payment_method: cardToken,
        confirm: true,
        automatic_payment_methods: { enabled: true, allow_redirects: "never" },
      });

      if (paymentIntent.status !== "succeeded") {
        return {
          success: false,
          providerReference: paymentIntent.id,
          failureReason: paymentIntent.status,
        };
      }

      return { success: true, providerReference: paymentIntent.id };
    } catch (err) {
      const message = err instanceof Error ? err.message : "unknown_stripe_error";
      return { success: false, providerReference: "", failureReason: message };
    }
  }
}
