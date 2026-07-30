import nodemailer, { Transporter } from "nodemailer";
import { NotificationService } from "../../core/ports/notification-service.port";

/**
 * ADAPTER. Sends transactional email. Could be swapped for an SMS
 * adapter (Twilio, Hubtel) or a push-notification adapter without
 * touching a single use case.
 */
export class EmailNotificationAdapter implements NotificationService {
  private readonly transporter: Transporter;

  constructor(smtpUrl: string, private readonly fromAddress: string) {
    this.transporter = nodemailer.createTransport(smtpUrl);
  }

  async notifyTransferCompleted(accountOwnerId: string, amountDescription: string): Promise<void> {
    await this.send(
      accountOwnerId,
      "Transfer received",
      `You received a transfer of ${amountDescription}.`
    );
  }

  async notifyDepositCompleted(accountOwnerId: string, amountDescription: string): Promise<void> {
    await this.send(
      accountOwnerId,
      "Deposit successful",
      `Your deposit of ${amountDescription} was successful.`
    );
  }

  private async send(toUserId: string, subject: string, text: string): Promise<void> {
    // In a real app, accountOwnerId would be resolved to an email
    // address via a small user-lookup port. Simplified here.
    await this.transporter.sendMail({
      from: this.fromAddress,
      to: `${toUserId}@notifications.internal`,
      subject,
      text,
    });
  }
}
