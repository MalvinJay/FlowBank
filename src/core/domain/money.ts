/**
 * Money value object.
 *
 * Lives in the core. Knows nothing about Postgres, Stripe, or Express.
 * Amounts are stored in the smallest currency unit (cents) to avoid
 * floating point drift — a classic banking-app footgun.
 */
export class Money {
  private constructor(
    private readonly amountInCents: number,
    private readonly currency: string
  ) {}

  static fromCents(amountInCents: number, currency: string): Money {
    if (!Number.isInteger(amountInCents)) {
      throw new Error("Money must be represented in whole cents");
    }
    if (amountInCents < 0) {
      throw new Error("Money cannot be negative");
    }
    return new Money(amountInCents, currency.toUpperCase());
  }

  static zero(currency: string): Money {
    return Money.fromCents(0, currency);
  }

  get cents(): number {
    return this.amountInCents;
  }

  get currencyCode(): string {
    return this.currency;
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return Money.fromCents(this.amountInCents + other.amountInCents, this.currency);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    return Money.fromCents(this.amountInCents - other.amountInCents, this.currency);
  }

  isGreaterThanOrEqualTo(other: Money): boolean {
    this.assertSameCurrency(other);
    return this.amountInCents >= other.amountInCents;
  }

  equals(other: Money): boolean {
    return this.amountInCents === other.amountInCents && this.currency === other.currency;
  }

  toString(): string {
    return `${(this.amountInCents / 100).toFixed(2)} ${this.currency}`;
  }

  private assertSameCurrency(other: Money) {
    if (this.currency !== other.currency) {
      throw new CurrencyMismatchError(this.currency, other.currency);
    }
  }
}

export class CurrencyMismatchError extends Error {
  constructor(expected: string, actual: string) {
    super(`Currency mismatch: expected ${expected}, got ${actual}`);
    this.name = "CurrencyMismatchError";
  }
}
