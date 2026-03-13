# .env.local — exact structure

Copy this into `.env.local` and replace placeholders with your real values. Remove or comment out any line you don’t need.

```env
# ─── Required (at least one AI key) ─────────────────────────────────────────
# Used for chat and (unless overridden below) for image generation.
OPENAI_API_KEY=sk-your-openai-key

# Optional: use Claude for agents whose AGENT_*_MODEL is claude-*
# ANTHROPIC_API_KEY=sk-ant-your-anthropic-key


# ─── Database (required if using DB) ───────────────────────────────────────
DATABASE_URL=postgresql://YOUR_USERNAME@localhost:5432/agenticmarketing


# ─── Per-agent API keys (optional) ─────────────────────────────────────────
# If unset, OPENAI_API_KEY is used for that agent. Set only when you want a different key.
# AGENT_MARKETING_STRATEGIST_API_KEY=sk-...
# AGENT_CAMPAIGN_PLANNER_API_KEY=sk-...
# AGENT_COPY_WRITER_API_KEY=sk-...
# AGENT_BRAND_VOICE_GUARDIAN_API_KEY=sk-...
# AGENT_GRAPHIC_DESIGNER_API_KEY=sk-...
# AGENT_MOTION_DESIGNER_API_KEY=sk-...
# AGENT_MEDIA_BUYER_API_KEY=sk-...
# AGENT_SEO_SPECIALIST_API_KEY=sk-...
# AGENT_PERFORMANCE_ANALYST_API_KEY=sk-...


# ─── Per-agent model (optional) ────────────────────────────────────────────
# Default: gpt-4o-mini. Use OpenAI ids (gpt-4o, gpt-4o-mini) or Anthropic (claude-3-5-sonnet-20241022).
# claude-* → uses ANTHROPIC_API_KEY; anything else → OPENAI_API_KEY.
# AGENT_MARKETING_STRATEGIST_MODEL=gpt-4o
# AGENT_CAMPAIGN_PLANNER_MODEL=gpt-4o
# AGENT_COPY_WRITER_MODEL=gpt-4o-mini
# AGENT_BRAND_VOICE_GUARDIAN_MODEL=gpt-4o-mini
# AGENT_GRAPHIC_DESIGNER_MODEL=gpt-4o
# AGENT_MOTION_DESIGNER_MODEL=gpt-4o
# AGENT_MEDIA_BUYER_MODEL=gpt-4o-mini
# AGENT_SEO_SPECIALIST_MODEL=gpt-4o-mini
# AGENT_PERFORMANCE_ANALYST_MODEL=gpt-4o-mini


# ─── Image generation (optional) ───────────────────────────────────────────
# Turn on to generate real images for graphic designer and/or motion previews.
# AGENT_GRAPHIC_DESIGNER_GENERATE_IMAGES=true
# AGENT_MOTION_DESIGNER_GENERATE_IMAGES=true
# Or both:
# ENABLE_IMAGE_GENERATION=true

# Which DALL-E model: dall-e-3 (default) or dall-e-2
# AGENT_GRAPHIC_DESIGNER_IMAGE_ENGINE=dall-e-3
# AGENT_MOTION_DESIGNER_IMAGE_ENGINE=dall-e-3

# How many images per run (optional)
# AGENT_GRAPHIC_DESIGNER_MAX_IMAGES=5
# AGENT_MOTION_DESIGNER_MAX_IMAGES=3


# ─── Runway video (optional) ───────────────────────────────────────────────
# Only if you want motion designer to generate videos (Runway Gen-3).
# AGENT_MOTION_DESIGNER_VIDEO_ENGINE=runway
# RUNWAY_API_KEY=your-runway-api-key
# RUNWAYML_API_SECRET=your-runway-api-key
# RUNWAY_API_BASE_URL=https://api.runwayml.com/v1
# RUNWAY_VIDEO_MODEL=gen3a_turbo
```

## Minimal .env.local (chat only, no images)

```env
OPENAI_API_KEY=sk-your-openai-key
DATABASE_URL=postgresql://YOUR_USERNAME@localhost:5432/agenticmarketing
```

## Example: OpenAI + images (DALL-E 3), no Runway

```env
OPENAI_API_KEY=sk-your-openai-key
DATABASE_URL=postgresql://you@localhost:5432/agenticmarketing

ENABLE_IMAGE_GENERATION=true
AGENT_GRAPHIC_DESIGNER_IMAGE_ENGINE=dall-e-3
AGENT_MOTION_DESIGNER_IMAGE_ENGINE=dall-e-3
```

## Example: Mixed OpenAI + Anthropic + images + Runway

```env
OPENAI_API_KEY=sk-your-openai-key
ANTHROPIC_API_KEY=sk-ant-your-anthropic-key
DATABASE_URL=postgresql://you@localhost:5432/agenticmarketing

AGENT_MARKETING_STRATEGIST_MODEL=gpt-4o
AGENT_CAMPAIGN_PLANNER_MODEL=claude-3-5-sonnet-20241022
AGENT_GRAPHIC_DESIGNER_MODEL=gpt-4o

ENABLE_IMAGE_GENERATION=true
AGENT_MOTION_DESIGNER_VIDEO_ENGINE=runway
RUNWAY_API_KEY=your-runway-key
```
