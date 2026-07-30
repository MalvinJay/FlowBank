# Hexagonal Banking — reference implementation

A minimal but "real" TypeScript banking API demonstrating hexagonal
architecture (ports & adapters). Companion code for the article
*"The $26 Billion Leak: Why Frameworks Are Making Your Codebase Rot."*

## Why a banking example

Money movement makes the payoff of isolation obvious: business rules
(insufficient funds, frozen accounts, currency mismatches) must be
enforced correctly regardless of whether the request came from a REST
API, a CLI script, or a scheduled job — and they must be trivially
testable without a live database or a real Stripe account.

## Structure

```
src/
  core/                     <- the hexagon's interior. No framework imports allowed.
    domain/                 <- Account, Money, Transaction: pure business rules
    ports/                  <- interfaces the core depends on (never concretes)
    use-cases/              <- application logic, orchestrates domain + ports
    errors/                 <- domain-specific error types

  adapters/                 <- everything outside the hexagon
    postgres/                  <- real DB implementation of the repository ports
    stripe/                    <- real payment gateway implementation
    email/                     <- real notification implementation
    http/                      <- Express router (a DRIVING adapter — calls IN to use cases)
    in-memory/                  <- fakes used by tests (swap-in for Postgres/Stripe/email)

  main.ts                   <- composition root: the ONLY file that wires
                                concrete adapters into the use cases

tests/                      <- unit tests against the core, using only in-memory adapters
migrations/                 <- SQL schema for the Postgres adapter
```

## The rule that makes this work

Dependencies only point **inward**:

```
adapters/http    ─┐
adapters/postgres ─┼──> core/use-cases ──> core/domain
adapters/stripe   ─┤         │
adapters/email    ─┘         └──> core/ports (interfaces)
```

`core/` never imports from `adapters/`. Adapters import from `core/`
to implement its ports. `main.ts` is the single exception — it's
allowed to import everything, because wiring concrete adapters to
abstract ports is its entire job.

## Running it

```bash
npm install
npm test        # runs unit tests against core/ — no DB, no network, milliseconds
npm run build
npm run dev      # requires DATABASE_URL, STRIPE_SECRET_KEY, SMTP_URL env vars
```

## What to try swapping

To feel the isolation for real, try these without touching `core/`:

- Replace `StripePaymentGateway` with a `PaystackPaymentGateway` that
  implements `PaymentGateway`.
- Replace `PostgresAccountRepository` with a `MongoAccountRepository`.
- Add a `CliAccountCommand` driving adapter that calls the same
  `TransferFundsUseCase` from a terminal script instead of HTTP.

None of those changes require editing `Account`, `Money`, or either
use case — which is the entire point.
