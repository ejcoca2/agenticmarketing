# Schema Alignment: Current vs Requirements

## Summary

| Requirement | Current | Status |
|-------------|---------|--------|
| Multi-tenancy (organization-based) | ✅ Organization → Client | Aligned |
| Users (agency, SaaS subscriber, client) | ❌ None | **Missing** |
| Teams | ❌ None | **Missing** |
| Campaigns | ✅ Campaign | Aligned |
| Assets | ❌ None | **Missing** |
| AgentRuns | ✅ AgentRun | Aligned |
| BrandProfiles | ⚠️ BrandKnowledge (client-scoped, partial) | **Partial** |
| Credits system | ❌ Comment only | **Missing** |
| Subscriptions | ❌ Comment only | **Missing** |
| Activity logs | ✅ ActivityLog | Aligned |

---

## Target Schema (Normalized Relational Design)

### 1. Organization (multi-tenant root)

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| name | String | |
| slug | String? | Unique, for org subdomain/URL |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** clients, users, teams, subscriptions, credits, activityLogs

**Indexes:** `slug` (unique)

---

### 2. User (agency, SaaS subscriber, client)

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| orgId | String | FK → Organization |
| email | String | Unique per org |
| name | String | |
| role | Enum | `agency_admin`, `agency_member`, `client_subscriber`, `saas_subscriber` |
| avatar | String? | |
| emailVerified | DateTime? | |
| lastLoginAt | DateTime? | |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** org, teamMemberships, activityLogs (as actor)

**Indexes:** `orgId`, `(orgId, email)` (unique)

---

### 3. Team

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| orgId | String | FK → Organization |
| name | String | |
| slug | String? | Unique per org |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** org, members (TeamMember), clients (optional: team assignment)

**Indexes:** `orgId`, `(orgId, slug)` (unique)

---

### 4. TeamMember (join table)

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| teamId | String | FK → Team |
| userId | String | FK → User |
| role | Enum | `owner`, `admin`, `member` |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** team, user

**Indexes:** `teamId`, `userId`, `(teamId, userId)` (unique)

---

### 5. Client

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| orgId | String | FK → Organization |
| name | String | |
| industry | String | |
| status | Enum | `active`, `paused`, `onboarding` |
| website | String? | |
| contactEmail | String? | |
| monthlyBudget | String? | |
| joinedDate | String? | |
| activeCampaigns | Int | Default 0 |
| lastActivity | String? | |
| teamId | String? | FK → Team (optional) |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** org, team?, campaigns, staff, brandProfiles, activityLogs

**Indexes:** `orgId`, `teamId`, `status`

---

### 6. Campaign

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| clientId | String | FK → Client |
| name | String | |
| status | Enum | `draft`, `active`, `completed`, `paused` |
| platforms | String[] | |
| budget | String | |
| aiAgents | String[] | |
| aiGenerated | Boolean | Default false |
| intake | Json? | |
| schedule | Json? | |
| metrics | Json? | |
| strategy | Json? | |
| copy | Json? | |
| creatives | Json? | |
| review | Json? | |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** client, agentRuns, assets

**Indexes:** `clientId`, `status`, `(clientId, createdAt)`

---

### 7. Asset

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| orgId | String | FK → Organization |
| clientId | String? | FK → Client (null = org-level) |
| campaignId | String? | FK → Campaign (null = standalone) |
| name | String | |
| type | Enum | `image`, `video`, `document`, `other` |
| mimeType | String? | |
| url | String | Storage path/URL |
| sizeBytes | Int? | |
| metadata | Json? | Dimensions, format, etc. |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** org, client?, campaign?

**Indexes:** `orgId`, `clientId`, `campaignId`, `type`, `(orgId, createdAt)`

---

### 8. AgentRun

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| orgId | String | FK → Organization |
| campaignId | String? | FK → Campaign |
| step | String | Agent identifier |
| input | Json? | |
| output | Json? | |
| status | Enum | `pending`, `success`, `error` |
| error | String? | |
| tokensUsed | Int? | For credits |
| createdAt | DateTime | |
| completedAt | DateTime? | |

**Relations:** org, campaign?

**Indexes:** `orgId`, `campaignId`, `(orgId, createdAt)`, `status`

---

### 9. BrandProfile

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| clientId | String | FK → Client |
| name | String | |
| type | Enum | `tone`, `personas`, `do_dont`, `positioning`, `colors`, `fonts` |
| content | Json | |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** client

**Indexes:** `clientId`, `(clientId, type)` (unique per client per type)

---

### 10. Credits (org-level balance)

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| orgId | String | FK → Organization |
| balance | Int | Default 0 |
| lastTopUpAt | DateTime? | |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** org

**Indexes:** `orgId` (unique)

---

### 11. CreditTransaction (audit trail)

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| orgId | String | FK → Organization |
| amount | Int | + for top-up, - for usage |
| reason | String | `subscription`, `usage`, `refund`, `grant` |
| referenceId | String? | AgentRun id, etc. |
| createdAt | DateTime | |

**Relations:** org

**Indexes:** `orgId`, `(orgId, createdAt)`

---

### 12. Subscription

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| orgId | String | FK → Organization |
| plan | Enum | `free`, `starter`, `pro`, `enterprise` |
| status | Enum | `active`, `canceled`, `past_due`, `trialing` |
| stripeCustomerId | String? | |
| stripeSubscriptionId | String? | |
| currentPeriodStart | DateTime? | |
| currentPeriodEnd | DateTime? | |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** org

**Indexes:** `orgId`, `status`, `stripeSubscriptionId` (unique)

---

### 13. ActivityLog

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| orgId | String | FK → Organization |
| clientId | String? | FK → Client |
| userId | String? | FK → User (actor) |
| type | Enum | `campaign`, `asset`, `meeting`, `billing`, `ai`, `user` |
| action | String | |
| description | String? | |
| metadata | Json? | |
| timestamp | DateTime | |
| createdAt | DateTime | |

**Relations:** org, client?, user?

**Indexes:** `orgId`, `clientId`, `userId`, `(orgId, createdAt)`, `type`

---

### 14. ClientStaff (client contact / team member)

| Field | Type | Constraints |
|-------|------|--------------|
| id | String | PK, cuid |
| clientId | String | FK → Client |
| name | String | |
| role | String | |
| email | String | |
| avatar | String? | |
| createdAt | DateTime | |
| updatedAt | DateTime | |

**Relations:** client

**Indexes:** `clientId`

---

## Entity Relationship Diagram (Simplified)

```
Organization
├── User (many)
├── Team (many)
│   └── TeamMember (many) → User
├── Client (many)
│   ├── Campaign (many)
│   │   ├── AgentRun (many)
│   │   └── Asset (many)
│   ├── BrandProfile (many)
│   ├── ClientStaff (many)
│   └── ActivityLog (many, via clientId)
├── Asset (many, org-level)
├── AgentRun (many, org-level)
├── Credits (one)
├── CreditTransaction (many)
├── Subscription (many)
└── ActivityLog (many, org-level)
```

---

## Migration Path from Current Schema

1. **Add Users** – New table; link to Organization.
2. **Add Teams + TeamMember** – New tables; optionally link Client to Team.
3. **Add Assets** – New table; link to Org, Client, Campaign.
4. **Rename BrandKnowledge → BrandProfile** – Add FK to Client; add `name`; extend `type` enum.
5. **Add orgId to AgentRun** – For org-scoped queries and credits.
6. **Add Credits + CreditTransaction** – New tables.
7. **Add Subscription** – New table.
8. **Add orgId to ActivityLog** – Add orgId; optionally add userId for actor.
9. **Add ClientStaff.createdAt/updatedAt** – If missing.

---

## Notes

- **Client** in the current schema is the “brand” or “customer” of the agency, not a login user. **User** is the person who logs in (agency staff, SaaS subscriber, or client portal user).
- **BrandProfile** replaces **BrandKnowledge** with a clearer name and FK to Client.
- **ActivityLog** is scoped to org for global queries; `clientId` and `userId` remain optional for filtering.
- **Asset** supports org-level and campaign-level assets.
