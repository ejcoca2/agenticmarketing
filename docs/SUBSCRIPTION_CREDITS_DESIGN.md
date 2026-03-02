# Subscription & Credit Usage System Design

## Overview

This document designs the billing architecture for the AI Marketing OS, covering individual accounts, team accounts, monthly credits, overages, per-seat pricing, yearly discounts, agency client sharing, and AI usage tracking. Stripe is assumed as the payment provider.

---

## 1. Account Types

| Type | Description | Billing Entity |
|------|-------------|---------------|
| **Individual** | Single user, personal projects | Organization (1 seat) |
| **Team** | Multiple users, shared workspace | Organization (N seats) |
| **Agency** | Manages multiple clients; clients access via link + code | Organization (agency seats) + optional client access |

**Model:** One **Organization** = one billing entity. Individual vs Team is determined by seat count and plan tier.

---

## 2. Plan Structure

### 2.1 Plan Tiers

| Tier | Seats | Monthly Credits | Overage | Billing |
|------|-------|-----------------|---------|---------|
| **Starter** | 1 | 500 | Blocked or pay-as-you-go | Individual |
| **Pro** | 1–5 | 2,000 | $0.02/credit | Per-seat |
| **Team** | 6–20 | 10,000 | $0.015/credit | Per-seat |
| **Agency** | 21+ | 50,000 | $0.01/credit | Per-seat |

### 2.2 Per-Seat Pricing

- **Starter:** $29/mo (1 seat, fixed)
- **Pro:** $49/seat/mo (1–5 seats)
- **Team:** $39/seat/mo (6–20 seats, volume discount)
- **Agency:** $29/seat/mo (21+ seats)

### 2.3 Yearly Discount

- **20% off** when billed annually
- Stripe: `billing_cycle_anchor` + `interval: year`
- Store `billingInterval: "monthly" | "yearly"` on subscription

---

## 3. Credits

### 3.1 Credit Definition

- **1 credit** ≈ 1 AI agent run (e.g., one strategist call, one copywriter call)
- Alternative: 1 credit = N tokens (e.g., 1 credit = 1,000 output tokens) — recommend agent-run for simplicity
- Credits reset at the start of each billing period

### 3.2 Overage Behavior

| Mode | Behavior |
|------|----------|
| **Hard cap** | Block further AI usage when credits exhausted |
| **Overage** | Allow usage; charge per-credit overage at end of period |
| **Top-up** | Allow one-time credit packs (e.g., 500 credits for $X) |

**Recommendation:** Overage for Pro/Team/Agency; hard cap for Starter (or optional add-on pack).

---

## 4. Agency Client Sharing

### 4.1 Access Model

- **Access link:** `https://app.example.com/join/{orgId}/{code}`
- **Code:** 6–8 character alphanumeric, unique per org, optionally time-limited
- Client enters code on join page; gains read-only or limited access to specified campaigns/clients

### 4.2 Sharing Scopes

| Scope | Description |
|-------|-------------|
| **Campaign** | Share specific campaign(s) |
| **Client** | Share all campaigns for a client |
| **Org** | Full org access (agency member) |

### 4.3 Data Model

- `ClientAccessLink` — orgId, code, expiresAt, scope (campaignIds | clientIds | "org")
- `ClientAccessGrant` — linkId, email (or anonymous), grantedAt, lastUsedAt
- Usage under a grant is attributed to the **organization** for credit/billing

---

## 5. AI Usage Tracking

### 5.1 Attribution

- Every AI run is attributed to an **Organization** (via `orgId` on `Run` or `campaign.client.orgId`)
- Track: `orgId`, `creditsUsed`, `agentId`, `runId`, `timestamp`

### 5.2 Credit Consumption Points

| Event | Credits |
|-------|---------|
| Single agent run (e.g., copywriter) | 1 |
| Full pipeline (e.g., strategy → copy → review) | 3 |
| Retry (same logical run) | 0 (or 0.5 if desired) |

**Recommendation:** 1 credit per agent invocation; pipeline of 5 agents = 5 credits.

---

## 6. Billing Architecture (Stripe)

### 6.1 Stripe Objects

| Stripe Object | Purpose |
|---------------|---------|
| **Customer** | One per Organization; `metadata.orgId` |
| **Subscription** | Plan + seats + interval |
| **Product** | e.g., "Pro Plan", "Team Plan" |
| **Price** | Per-seat monthly/yearly |
| **Usage-based Price** | Overage credits (metered) |
| **Meter Event** | `credits_used` reported per run |

### 6.2 Subscription Flow

1. **Checkout:** Stripe Checkout Session → `customer`, `subscription`, `price`
2. **Webhook:** `customer.subscription.created/updated/deleted` → update `Subscription` in DB
3. **Seat changes:** Update `quantity` on subscription; Stripe prorates
4. **Usage:** Report `credits_used` to Stripe Meter; Stripe bills overage

### 6.3 Stripe Billing Setup

```
Products:
  - Starter (1 seat, 500 credits)
  - Pro (1–5 seats, 2K credits)
  - Team (6–20 seats, 10K credits)
  - Agency (21+ seats, 50K credits)

Prices (recurring):
  - starter_monthly, starter_yearly
  - pro_seat_monthly, pro_seat_yearly
  - team_seat_monthly, team_seat_yearly
  - agency_seat_monthly, agency_seat_yearly

Meter (usage):
  - credits_overage (reports credits above included amount)
```

---

## 7. Database Schema

### 7.1 New/Extended Models

```prisma
// ─── Billing & Subscription ─────────────────────────────────────────────

model Organization {
  id                String    @id @default(cuid())
  name              String
  slug              String?   @unique
  stripeCustomerId   String?   @unique
  subscription      Subscription?
  creditBalance     CreditBalance?
  usageRecords      UsageRecord[]
  clientAccessLinks ClientAccessLink[]
  // ... existing: clients, etc.
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
}

model Subscription {
  id                   String    @id @default(cuid())
  orgId                String    @unique
  org                  Organization @relation(fields: [orgId], references: [id], onDelete: Cascade)
  stripeSubscriptionId String?   @unique
  stripePriceId        String?   // current price (monthly or yearly)
  planTier             String    // starter | pro | team | agency
  seatCount            Int       @default(1)
  billingInterval      String    @default("monthly") // monthly | yearly
  status               String    @default("active")  // active | past_due | canceled | trialing
  currentPeriodStart   DateTime?
  currentPeriodEnd     DateTime?
  cancelAtPeriodEnd    Boolean   @default(false)
  createdAt            DateTime  @default(now())
  updatedAt            DateTime  @updatedAt

  @@index([orgId])
  @@index([status])
}

model CreditBalance {
  id              String    @id @default(cuid())
  orgId           String    @unique
  org             Organization @relation(fields: [orgId], references: [id], onDelete: Cascade)
  creditsIncluded Int       // from plan this period
  creditsUsed     Int       @default(0)
  creditsOverage  Int       @default(0) // purchased/used overage
  periodStart     DateTime
  periodEnd       DateTime
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([orgId])
  @@index([periodEnd])
}

model UsageRecord {
  id         String    @id @default(cuid())
  orgId      String
  org        Organization @relation(fields: [orgId], references: [id], onDelete: Cascade)
  runId      String?   // orchestration Run
  campaignId String?
  agentId    String
  credits    Int       @default(1)
  createdAt  DateTime  @default(now())

  @@index([orgId])
  @@index([orgId, createdAt])
  @@index([runId])
}

// ─── Agency Client Sharing ──────────────────────────────────────────────

model ClientAccessLink {
  id          String    @id @default(cuid())
  orgId       String
  org         Organization @relation(fields: [orgId], references: [id], onDelete: Cascade)
  code        String    @unique // 6–8 char, e.g. "ABC12XY"
  name        String?   // "Q1 Review - Acme"
  scope       String    // campaign | client | org
  scopeIds    String[]  // campaignIds or clientIds; empty if org
  expiresAt   DateTime?
  maxUses     Int?      // null = unlimited
  useCount    Int       @default(0)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  grants      ClientAccessGrant[]

  @@index([orgId])
  @@index([code])
}

model ClientAccessGrant {
  id        String    @id @default(cuid())
  linkId    String
  link      ClientAccessLink @relation(fields: [linkId], references: [id], onDelete: Cascade)
  email     String?   // optional; null = anonymous/code-only
  grantedAt DateTime  @default(now())
  lastUsedAt DateTime?

  @@index([linkId])
}
```

### 7.2 Plan Configuration (app config or DB)

```typescript
// lib/billing/plans.ts

export const PLANS = {
  starter: {
    tier: "starter",
    minSeats: 1,
    maxSeats: 1,
    creditsIncluded: 500,
    overageAllowed: false,
    overagePricePerCredit: null,
    seatPriceMonthly: 29,
    seatPriceYearly: 278, // ~20% off
    stripePriceIdMonthly: "price_xxx",
    stripePriceIdYearly: "price_yyy",
  },
  pro: {
    tier: "pro",
    minSeats: 1,
    maxSeats: 5,
    creditsIncluded: 2000,
    overageAllowed: true,
    overagePricePerCredit: 0.02,
    seatPriceMonthly: 49,
    seatPriceYearly: 470,
    stripePriceIdMonthly: "price_xxx",
    stripePriceIdYearly: "price_yyy",
    stripeMeterId: "meter_credits_overage",
  },
  team: { /* ... */ },
  agency: { /* ... */ },
} as const
```

---

## 8. Key Flows

### 8.1 Credit Check Before AI Run

```
1. Resolve orgId (from campaign → client → org, or from request context)
2. Fetch CreditBalance for org, period
3. If creditsUsed >= creditsIncluded && !overageAllowed → block
4. If creditsUsed >= creditsIncluded && overageAllowed → allow, will bill overage
5. Execute run
6. Insert UsageRecord(orgId, runId, agentId, credits: 1)
7. Increment CreditBalance.creditsUsed (and creditsOverage if over included)
8. (Async) Report to Stripe Meter if overage
```

### 8.2 Client Access via Link + Code

```
1. User visits /join/{orgId}/{code}
2. Lookup ClientAccessLink by code, validate orgId, expiresAt, maxUses
3. If valid: create session with scope (campaignIds/clientIds)
4. Create ClientAccessGrant (optional email)
5. Increment link.useCount
6. All AI usage under this session → attributed to orgId
```

### 8.3 Subscription Lifecycle

```
Sign up → Stripe Checkout (plan, seats, interval)
  → Webhook: subscription.created → create Subscription, CreditBalance

Seat change → PATCH subscription quantity → Stripe prorates

Plan change → Create new Checkout or Subscription update
  → Webhook: subscription.updated → update Subscription, CreditBalance.creditsIncluded

Cancel → cancel_at_period_end or immediate
  → Webhook: subscription.deleted → status = canceled, block new usage at period end

Period end → Reset CreditBalance (new period), or create new CreditBalance row
```

---

## 9. Implementation Phases

| Phase | Scope |
|-------|-------|
| **1** | Add `Subscription`, `CreditBalance`, `UsageRecord`; extend `Organization` with `stripeCustomerId`; credit check + decrement in agent run path |
| **2** | Stripe Checkout + webhooks; plan selection UI |
| **3** | Overage metering + Stripe Meter integration |
| **4** | `ClientAccessLink`, `ClientAccessGrant`; join-by-code flow |
| **5** | Per-seat management UI; yearly toggle |

---

## 10. Environment Variables

```
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_STARTER_MONTHLY_PRICE_ID=
STRIPE_STARTER_YEARLY_PRICE_ID=
STRIPE_PRO_SEAT_MONTHLY_PRICE_ID=
STRIPE_PRO_SEAT_YEARLY_PRICE_ID=
# ... etc
STRIPE_CREDITS_OVERAGE_METER_ID=
```

---

## 11. Summary

| Requirement | Solution |
|-------------|----------|
| Individual accounts | Organization with 1 seat, Starter plan |
| Team accounts | Organization with N seats, Pro/Team/Agency plan |
| Monthly credits | CreditBalance per org per period; reset on period end |
| Overages | Allowed for Pro+; Stripe Meter; per-credit billing |
| Per-seat pricing | Stripe subscription `quantity` = seats |
| Yearly discount | Separate yearly prices; 20% off |
| Agency client sharing | ClientAccessLink + code; ClientAccessGrant; scope = campaign/client/org |
| Track AI usage | UsageRecord per run; CreditBalance aggregation; Stripe Meter for overage |
