export interface NotificationService {
  notifyTransferCompleted(accountOwnerId: string, amountDescription: string): Promise<void>;
  notifyDepositCompleted(accountOwnerId: string, amountDescription: string): Promise<void>;
}
