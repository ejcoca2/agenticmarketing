# Brand Knowledge Base Architecture

## Current State

- **BrandKnowledge** (Prisma) – Table exists: `clientId`, `type` (tone | personas | do_dont | positioning), `content` (Json). **Not used** by any agent.
- **Brand Guardian** – Uses only `intake.brand` and `intake.tone` from campaign intake. No retrieval, no embeddings, no structured profile.

---

## Design Overview

### Goals

1. **Structured brand profile** – Single source of truth per client
2. **Agent context** – Agents pull relevant brand context at runtime
3. **Compliance** – Brand Guardian enforces rules from the knowledge base
4. **Incremental** – MVP without embeddings; add embeddings later

---

## 1. Structured JSON Brand Profile

### Schema (per client)

```typescript
// lib/brand-knowledge/schema.ts

export const brandProfileSchema = z.object({
  // Core identity
  name: z.string(),
  tagline: z.string().optional(),
  description: z.string().optional(),
  industry: z.string().optional(),

  // Voice & tone
  tone: z.array(z.string()).default(["professional"]),  // professional | casual | bold | luxury | playful | empathetic
  voiceAttributes: z.array(z.string()).optional(),       // "authoritative", "warm", "direct"
  doNotUse: z.array(z.string()).optional(),             // banned words/phrases
  mustUse: z.array(z.string()).optional(),              // required terms

  // Personas (optional, for targeting)
  personas: z.array(z.object({
    name: z.string(),
    description: z.string(),
    painPoints: z.array(z.string()).optional(),
    motivations: z.array(z.string()).optional(),
  })).optional(),

  // Positioning
  positioning: z.object({
    corePromise: z.string().optional(),
    proofPoints: z.array(z.string()).optional(),
    differentiators: z.array(z.string()).optional(),
  }).optional(),

  // Visual (for designers)
  colors: z.array(z.string()).optional(),
  fonts: z.array(z.string()).optional(),
  logoDescription: z.string().optional(),

  // Compliance rules (for Brand Guardian)
  complianceRules: z.array(z.object({
    rule: z.string(),
    severity: z.enum(["error", "warning"]).default("error"),
  })).optional(),

  // Metadata
  version: z.number().default(1),
  updatedAt: z.string().optional(),
})

export type BrandProfile = z.infer<typeof brandProfileSchema>
```

### Storage Options

| Option | MVP | Later |
|--------|-----|-------|
| **Single JSON per client** | ✅ One `BrandProfile` in `BrandKnowledge` with `type: "profile"` | Same |
| **Fragmented by type** | ✅ One row per type (tone, personas, do_dont, positioning) | Migrate to single profile |
| **Versioned** | ❌ | Add `version` and `BrandProfileRevision` table |

**MVP:** Single row per client, `type: "profile"`, `content` = full `BrandProfile` JSON.

---

## 2. Embeddings Storage (Phase 2)

### When to Add

- After MVP works with full-profile retrieval
- When profile + docs exceed ~4K tokens (context limit)
- When you need semantic search over long-form docs

### Schema Addition

```prisma
model BrandEmbedding {
  id        String   @id @default(cuid())
  clientId  String
  sourceId  String   // BrandKnowledge.id or document id
  chunk     String   // text chunk
  embedding Float[]  // vector, e.g. 1536 dims for OpenAI ada-002
  metadata  Json?    // { section: "compliance", type: "rule" }
  createdAt DateTime @default(now())

  @@index([clientId])
  // pgvector: @@index([embedding], type: Ivfflat) when using pgvector
}
```

### Embedding Strategy

- **Chunk:** By section (tone, personas, compliance, etc.) or by paragraph
- **Model:** `text-embedding-3-small` (OpenAI) or `text-embedding-ada-002`
- **Storage:** PostgreSQL + pgvector, or Pinecone/Supabase/Weaviate

**MVP:** Skip embeddings. Use full profile as context.

---

## 3. Retrieval Strategy

### MVP (No Embeddings)

```
┌─────────────────────────────────────────────────────────────┐
│  getBrandContext(clientId: string, sections?: string[])     │
│                                                             │
│  1. Fetch BrandKnowledge where clientId + type = "profile"  │
│  2. Parse content as BrandProfile                            │
│  3. If sections provided, filter to those keys               │
│  4. Return formatted string for agent prompt                 │
└─────────────────────────────────────────────────────────────┘
```

**Sections** (optional filter):

- `tone` | `personas` | `positioning` | `compliance` | `visual` | `all`

### Phase 2 (With Embeddings)

```
┌─────────────────────────────────────────────────────────────┐
│  getBrandContext(clientId, query?: string, topK?: number)  │
│                                                             │
│  If query:                                                  │
│    1. Embed query                                           │
│    2. Vector similarity search over BrandEmbedding          │
│    3. Return top-K chunks + metadata                         │
│  Else:                                                      │
│    Fall back to full profile (MVP behavior)                 │
└─────────────────────────────────────────────────────────────┘
```

### Context Budget

- Reserve ~1–2K tokens for brand context in agent prompts
- MVP: Include full profile; truncate if needed
- Phase 2: Use retrieved chunks to stay under budget

---

## 4. How Agents Pull Context

### Flow

```
Campaign/Intake (clientId) ──► getBrandContext(clientId) ──► Agent system prompt
```

### Integration Points

| Agent | Brand Context Used | When |
|-------|--------------------|------|
| Marketing Strategist | tone, positioning, personas | Strategy generation |
| Campaign Planner | tone, positioning | Plan creation |
| Copy Writer | tone, voiceAttributes, doNotUse, mustUse | Ad copy |
| Brand Guardian | tone, complianceRules, doNotUse, mustUse | Review |
| Graphic Designer | colors, fonts, logoDescription | Visual concepts |
| SEO Specialist | positioning, tone | SEO copy |

### API

```typescript
// lib/brand-knowledge/context.ts

export async function getBrandContext(
  clientId: string,
  options?: { sections?: (keyof BrandProfile)[]; maxTokens?: number }
): Promise<string> {
  const profile = await getBrandProfile(clientId)
  if (!profile) return ""

  const sections = options?.sections ?? ["tone", "voiceAttributes", "doNotUse", "mustUse", "complianceRules"]
  const filtered = pick(profile, sections)
  return formatBrandForPrompt(filtered, options?.maxTokens ?? 1500)
}

function formatBrandForPrompt(profile: Partial<BrandProfile>, maxTokens: number): string {
  const parts: string[] = []
  if (profile.tone?.length) parts.push(`Tone: ${profile.tone.join(", ")}`)
  if (profile.voiceAttributes?.length) parts.push(`Voice: ${profile.voiceAttributes.join(", ")}`)
  if (profile.doNotUse?.length) parts.push(`Never use: ${profile.doNotUse.join(", ")}`)
  if (profile.mustUse?.length) parts.push(`Must use: ${profile.mustUse.join(", ")}`)
  if (profile.complianceRules?.length) {
    parts.push("Compliance rules:\n" + profile.complianceRules.map(r => `- ${r.rule} (${r.severity})`).join("\n"))
  }
  // ... truncate if over maxTokens
  return parts.join("\n\n")
}
```

### Agent Call Site

```typescript
// In lib/agents/copy-writer.ts (example)

const brandContext = await getBrandContext(intake.clientId ?? clientId, {
  sections: ["tone", "voiceAttributes", "doNotUse", "mustUse"],
})

const systemPrompt = `${AGENT_CONFIG.systemPrompt}

Brand Guidelines (follow strictly):
${brandContext}`
```

### MVP Simplification

- **Intake has no clientId** – Campaign has clientId. Pass `campaign.clientId` or `clientId` from intake.
- **Add `clientId` to Intake** – Or resolve from campaign when running agents.
- **Fallback** – If no brand profile, use `intake.brand` and `intake.tone` (current behavior).

---

## 5. Compliance Enforcement

### Brand Guardian Flow

```
1. Copy Writer produces ad copy
2. Brand Guardian receives: copy + brand context
3. Brand Guardian checks:
   - doNotUse: any banned words in copy?
   - mustUse: required terms present?
   - complianceRules: each rule satisfied?
   - tone: does copy match tone?
4. Output: { approved, issues[], suggestions[] }
```

### Compliance Severity

- **error** – Must fix before approval
- **warning** – Should fix but not blocking

### MVP Behavior

- Brand Guardian gets `getBrandContext(clientId, { sections: ["tone", "doNotUse", "mustUse", "complianceRules"] })`
- No structured rule engine; LLM does the check
- Later: add rule engine for deterministic checks (e.g. banned word scan)

---

## 6. Update Lifecycle

### Events That Trigger Updates

| Event | Action |
|-------|--------|
| Client onboarding | Create default profile from intake |
| User edits brand in UI | Update profile, bump version |
| Campaign intake changes | Optional: merge into profile (Phase 2) |
| File upload (brand guidelines) | Phase 2: extract + embed |

### MVP Lifecycle

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Create     │────►│   Read       │────►│   Update     │
│   (onboarding)     │   (agents)   │     │   (manual)   │
└──────────────┘     └──────────────┘     └──────────────┘
       │                    │                    │
       │                    │                    │
       ▼                    ▼                    ▼
  BrandKnowledge       getBrandContext   BrandKnowledge
  insert               fetch + format    update
```

### Versioning (Phase 2)

- Add `version` to `BrandProfile`
- Add `BrandProfileRevision` for history
- On update: `version++`, create revision row

### Embedding Invalidation (Phase 2)

- On profile update: mark embeddings stale or delete
- Background job: re-embed changed sections

---

## 7. Folder Structure

```
lib/
├── brand-knowledge/
│   ├── index.ts           # Public API
│   ├── schema.ts          # BrandProfile zod schema
│   ├── context.ts         # getBrandContext, formatBrandForPrompt
│   ├── storage.ts         # getBrandProfile, upsertBrandProfile
│   └── embeddings.ts      # (Phase 2) embed, search
```

---

## 8. Schema Changes (MVP)

### Option A: Extend BrandKnowledge

Keep current model. Add:

- `client` relation (FK to Client)
- `profile` type: one row per client with full profile

```prisma
model BrandKnowledge {
  id        String   @id @default(cuid())
  clientId  String
  client    Client?  @relation(fields: [clientId], references: [id], onDelete: Cascade)
  type      String   // "profile" | "tone" | "personas" | ... (legacy)
  content   Json
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([clientId, type])  // one profile per client
  @@index([clientId])
}
```

### Option B: New BrandProfile Table

```prisma
model BrandProfile {
  id        String   @id @default(cuid())
  clientId  String   @unique
  client    Client   @relation(...)
  profile   Json     // BrandProfile schema
  version   Int      @default(1)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**MVP:** Option A (extend BrandKnowledge) – less migration, reuses existing table.

---

## 9. MVP Implementation Checklist

### Phase 1 (No Embeddings)

- [ ] Add `BrandProfile` schema (zod)
- [ ] Add `client` relation to BrandKnowledge
- [ ] Implement `getBrandProfile(clientId)`
- [ ] Implement `getBrandContext(clientId, sections?)`
- [ ] Implement `upsertBrandProfile(clientId, profile)`
- [ ] Wire Brand Guardian to use `getBrandContext`
- [ ] Wire Copy Writer to use `getBrandContext`
- [ ] Add `clientId` to pipeline/orchestrator (from campaign)
- [ ] Create UI for editing brand profile (optional, can start with seed)

### Phase 2 (Embeddings)

- [ ] Add BrandEmbedding table
- [ ] Implement `embedAndStore(clientId, profile)`
- [ ] Implement `getBrandContext(clientId, query?: string)`
- [ ] Add re-embed job on profile update

### Phase 3 (Compliance Engine)

- [ ] Add deterministic banned-word check
- [ ] Add required-term check
- [ ] Combine LLM + rule engine for Brand Guardian

---

## 10. Summary

| Component | MVP | Phase 2 |
|-----------|-----|---------|
| **Profile** | Single JSON in BrandKnowledge | Same + versioning |
| **Embeddings** | None | pgvector or external |
| **Retrieval** | Full profile fetch | Semantic search |
| **Agent context** | `getBrandContext(clientId)` | Same + query param |
| **Compliance** | LLM-only | LLM + rule engine |
| **Update** | Manual upsert | Manual + revision history |
