# Campaign Intake

The campaign intake form collects input for the 9-agent AI pipeline. Data flows from the form → `buildIntake()` → `/api/agents/run` → pipeline.

## Schema

- **Location:** `lib/schemas/campaign.ts` (`intakeSchema`)
- **Form schema:** `lib/campaign/intake-form-schema.ts`
- **Build function:** `lib/campaign/build-intake.ts` (pure, unit-tested)

## Fields

### Required

| Field | Description |
|-------|--------------|
| Client | Selected from tRPC `clients.getAll` |
| Brand name | Client/brand identifier |
| Industry | SaaS, E-commerce, Healthcare, etc. |
| Objective | brand_awareness, lead_generation, conversion, retention, product_launch, event_promotion |
| Audience | Target segment description |
| Offer / Key message | Core offer or CTA |
| Tone | professional, casual, bold, luxury, playful, empathetic |
| Platforms | Meta, Google Ads, LinkedIn, TikTok, X, Email |

### Optional (Extended section)

| Field | Feeds agent(s) |
|-------|----------------|
| Business goals | Marketing Strategist |
| Primary KPI + Target | Marketing Strategist, Campaign Planner |
| Competitors | Marketing Strategist |
| Launch date | Campaign Planner |
| Brand colors, fonts, logo description | Graphic Designer |
| Compliance / legal rules | Brand Voice Guardian |
| Geo targeting | Media Buyer |
| SEO keywords | SEO Specialist |
| Existing URLs | SEO Specialist |
| Additional context | All agents |

## Config

- **Location:** `lib/campaign/intake-config.ts`
- Defines `PLATFORMS`, `OBJECTIVES`, `INDUSTRIES`, `TONES`, `GEO_REGIONS`
- Single source of truth for select options

## Components

- `CampaignIntakeForm` – Main form (~240 lines)
- `IntakeExtendedSection` – Collapsible extended fields
- `IntakeFileUpload` – Brand asset upload (files not yet sent to API)

## Agent handoffs

1. **Marketing Strategist** → Campaign Planner
2. **Campaign Planner** → Copywriter, Graphic Designer, Motion Designer, Media Buyer, SEO Specialist
3. **Copywriter** → Brand Voice Guardian
4. **Brand Voice Guardian** → Approves or kicks back
5. **Graphic Designer** → Motion Designer (if animation) or Media Buyer/SEO
6. **Motion Designer** → Media Buyer, Performance Analyst
7. **Media Buyer** → Performance Analyst (live data)
8. **Performance Analyst** → Strategist, Planner, Media Buyer (re-optimization)
