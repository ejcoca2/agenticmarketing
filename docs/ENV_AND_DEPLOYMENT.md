# Environment variables and deployment

How API keys and feature flags work across **local**, **dev**, **staging**, and **production**.

---

## Where do keys live?

Keys are **environment variables**. They are **not** in the repo (except examples). Each environment has its own config:

| Environment   | Where keys live |
|---------------|------------------|
| **Local**     | `.env.local` or `.env` in the project root (git-ignored). |
| **Dev**       | Your dev host’s env config (e.g. Vercel → Project → Settings → Environment Variables → **Development**). |
| **Staging**   | Same host: create a **Preview** or **Staging** env and set variables for that environment. |
| **Production**| Same host: set variables for **Production** (or default) environment. |

### Examples by host

- **Vercel**: Project → Settings → Environment Variables. Add each variable and choose **Development**, **Preview**, or **Production**.
- **Railway / Render / Fly.io**: Project → Variables (or Secrets). Set per-environment or use one env and override per service.
- **Docker / Kube**: Use `env_file:` or ConfigMaps/Secrets; inject `OPENAI_API_KEY` and any `AGENT_*_API_KEY` / flags.
- **CI (e.g. GitHub Actions)**: Put secrets in repo Settings → Secrets and Variables → Actions; reference them in the workflow (e.g. `OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}`).

---

## Required in every environment

At least one key is required so the app can call an AI provider:

- **`OPENAI_API_KEY`** — required when any agent uses an OpenAI model (default is `gpt-4o-mini`, or set `AGENT_<ID>_MODEL` to a non–claude-* model).
- **`ANTHROPIC_API_KEY`** — required when any agent uses an Anthropic model (set `AGENT_<ID>_MODEL` to a `claude-*` model, e.g. `claude-3-5-sonnet-20241022`). The same key is used for all Claude models.

You can use both: assign OpenAI models to some agents and Claude models to others via `AGENT_<ID>_MODEL`.

If you use a database:

```bash
DATABASE_URL=postgresql://...
```

---

## Enabling agents and image generation per environment

Same variable names everywhere; set them only in the environments where you want the behavior.

### 1. All agents (chat only)

- Set **`OPENAI_API_KEY`** in that environment.
- No need to set any `AGENT_*_API_KEY` unless you want a different key for specific agents.

### 2. Per-agent API keys (optional)

Use these when you want one key for chat and another for image-capable agents (e.g. separate billing or limits):

```bash
# Optional — only in envs where you want a dedicated key for that agent
AGENT_GRAPHIC_DESIGNER_API_KEY=sk-...
AGENT_MOTION_DESIGNER_API_KEY=sk-...
```

If unset, that agent uses `OPENAI_API_KEY`.

### 3. Image generation (graphic / motion)

Image generation is **off** unless you turn it on with a flag. Set only in envs where you want real image generation:

```bash
# Enable graphic designer to generate images (DALL·E)
AGENT_GRAPHIC_DESIGNER_GENERATE_IMAGES=true

# Enable motion designer to generate preview images
AGENT_MOTION_DESIGNER_GENERATE_IMAGES=true

# Or enable both at once
ENABLE_IMAGE_GENERATION=true
```

Typical pattern:

- **Local**: set `ENABLE_IMAGE_GENERATION=true` (or the two flags) in `.env.local` when you want to test images.
- **Dev**: same as local if you want images in dev.
- **Staging**: set the same flags if you want to test image generation before production.
- **Production**: set the flags only when you’re ready to use (and pay for) image generation; ensure `OPENAI_API_KEY` (or the per-agent keys) have image API access.

### 4. Per-agent model overrides (optional)

Same idea — set only where you want a different model. **Model selection determines the provider:** if the value starts with `claude-`, that agent uses Anthropic (and `ANTHROPIC_API_KEY`); otherwise it uses OpenAI (and `OPENAI_API_KEY`).

```bash
# OpenAI models
AGENT_MARKETING_STRATEGIST_MODEL=gpt-4o
AGENT_GRAPHIC_DESIGNER_MODEL=gpt-4o

# Anthropic models (same ANTHROPIC_API_KEY for all)
AGENT_CAMPAIGN_PLANNER_MODEL=claude-3-5-sonnet-20241022
AGENT_COPY_WRITER_MODEL=claude-3-haiku-20240307
```

### 5. Image and video engines (optional)

**DALL-E version for images**

- **`AGENT_GRAPHIC_DESIGNER_IMAGE_ENGINE`** — `dall-e-3` (default) or `dall-e-2`. Which OpenAI image model the graphic designer uses.
- **`AGENT_MOTION_DESIGNER_IMAGE_ENGINE`** — same for motion designer preview images.

**Runway for motion video**

- **`AGENT_MOTION_DESIGNER_VIDEO_ENGINE`** — `preview-image` (default: one DALL-E image per concept) or `runway` (generate short videos via Runway Gen-3).
- When `runway`: set **`RUNWAY_API_KEY`** (or **`RUNWAYML_API_SECRET`**). The motion designer first generates a preview image per concept (DALL-E), then calls Runway’s image-to-video API with that image + the concept’s prompt to produce a `video_url`.
- Optional: **`RUNWAY_API_BASE_URL`** (default `https://api.runwayml.com/v1`), **`RUNWAY_VIDEO_MODEL`** (e.g. `gen3a_turbo`).

**Images API rate limit**

- **`DALL_E_DELAY_MS`** — Milliseconds to wait between each DALL·E request (default `2000`). Use `65000` for 1 image per minute if your tier is strict.
- If the app shows "no Images API quota (0 images/min)", the **same key** in `OPENAI_API_KEY` must belong to an organization that has Images quota in [OpenAI Platform → Rate limits](https://platform.openai.com/docs/guides/rate-limits). Set a budget and ensure the Images limit is &gt; 0 for that org; quota is per key/org.

---

## Checklist by environment

**Local**

- [ ] `OPENAI_API_KEY` in `.env.local`
- [ ] `DATABASE_URL` if using DB
- [ ] `AGENT_GRAPHIC_DESIGNER_GENERATE_IMAGES=true` / `ENABLE_IMAGE_GENERATION=true` if you want images

**Dev / Staging / Production**

- [ ] `OPENAI_API_KEY` set in that environment’s config
- [ ] `DATABASE_URL` set for that environment’s database
- [ ] Image flags set only in envs where image generation is allowed
- [ ] Per-agent keys only if you use separate keys for specific agents

After changing env vars, **restart the app** (or trigger a new deploy) so the process picks them up.
