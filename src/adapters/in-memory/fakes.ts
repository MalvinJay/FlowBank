import { Money } from "../../core/domain/money";
import { NotificationService } from "../../core/ports/notification-service.port";
import { ChargeResult, PaymentGateway } from "../../core/ports/payment-gateway.port";

export class FakeNotificationService implements NotificationService {
  public readonly sent: string[] = [];

  async notifyTransferCompleted(accountOwnerId: string, amountDescription: string): Promise<void> {
    this.sent.push(`transfer:${accountOwnerId}:${amountDescription}`);
  }

  async notifyDepositCompleted(accountOwnerId: string, amountDescription: string): Promise<void> {
    this.sent.push(`deposit:${accountOwnerId}:${amountDescription}`);
  }
}

/**
 * Lets tests control whether a "card charge" succeeds or fails,
 * without ever talking to Stripe's real API.
 */
export class FakePaymentGateway implements PaymentGateway {
  constructor(private readonly shouldSucceed: boolean = true) {}

  async chargeCard(_cardToken: string, _amount: Money): Promise<ChargeResult> {
    if (!this.shouldSucceed) {
      return { success: false, providerReference: "", failureReason: "card_declined" };
    }
    return { success: true, providerReference: `fake_ref_${Date.now()}` };
  }
}
