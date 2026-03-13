/**
 * Runway API client for video generation (e.g. Gen-3 Alpha / Gen-4).
 * Uses image_to_video: provide promptImage (URL or data URI) + promptText.
 * For text-only prompts, generate an image first (e.g. DALL-E) and pass it as promptImage.
 *
 * Env: RUNWAY_API_KEY (or RUNWAYML_API_SECRET), optional RUNWAY_API_BASE_URL
 */

const DEFAULT_BASE = "https://api.runwayml.com/v1"
const POLL_INTERVAL_MS = 5000
const MAX_POLL_MS = 300000 // 5 min

export interface GenerateVideoOptions {
  /** Runway API key. Uses RUNWAY_API_KEY or RUNWAYML_API_SECRET if not set. */
  apiKey?: string
  /** Model: gen4.5, gen4_turbo, gen3a_turbo, veo3, etc. */
  model?: string
  /** Duration in seconds (2–10). */
  duration?: number
  /** Aspect ratio, e.g. "1280:720", "720:1280". */
  ratio?: string
}

export interface GenerateVideoResult {
  url?: string
  error?: string
}

/**
 * Generate a short video via Runway image_to_video.
 * Requires promptImage (HTTPS URL or data URI) and promptText.
 * Polls the task until success or failure.
 */
export async function generateVideo(
  promptText: string,
  promptImage: string,
  options: GenerateVideoOptions = {}
): Promise<GenerateVideoResult> {
  const key =
    options.apiKey?.trim() ||
    process.env.RUNWAY_API_KEY?.trim() ||
    process.env.RUNWAYML_API_SECRET?.trim()
  if (!key) return { error: "No Runway API key (RUNWAY_API_KEY or RUNWAYML_API_SECRET)" }

  const base = (process.env.RUNWAY_API_BASE_URL ?? DEFAULT_BASE).replace(/\/?$/, "")
  const model = options.model ?? process.env.RUNWAY_VIDEO_MODEL ?? "gen3a_turbo"
  const duration = options.duration ?? 5
  const ratio = options.ratio ?? "1280:720"

  try {
    const createRes = await fetch(`${base}/image_to_video`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        "X-Runway-Version": "2024-11-06",
      },
      body: JSON.stringify({
        promptText: promptText.slice(0, 1000),
        promptImage,
        model,
        duration,
        ratio,
      }),
    })

    if (!createRes.ok) {
      const errBody = await createRes.text()
      return { error: `Runway create failed: ${createRes.status} ${errBody}` }
    }

    const createJson = (await createRes.json()) as { id?: string; status?: string; error?: string }
    const taskId = createJson.id
    if (!taskId) return { error: "Runway did not return a task id" }

    const started = Date.now()
    while (Date.now() - started < MAX_POLL_MS) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS))
      const statusRes = await fetch(`${base}/tasks/${taskId}`, {
        headers: {
          Authorization: `Bearer ${key}`,
          "X-Runway-Version": "2024-11-06",
        },
      })
      if (!statusRes.ok) {
        return { error: `Runway status failed: ${statusRes.status}` }
      }
      const task = (await statusRes.json()) as {
        status?: string
        output?: string[]
        failure?: string
      }
      const s = (task.status ?? "").toLowerCase()
      if (s === "succeeded" || s === "success") {
        const url = task.output?.[0]
        return url ? { url } : { error: "Runway returned no output URL" }
      }
      if (s === "failed" || s === "cancelled") {
        return { error: task.failure ?? "Runway task failed" }
      }
    }
    return { error: "Runway task timed out" }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { error: message }
  }
}

/** Whether motion designer should use Runway for video (env: AGENT_MOTION_DESIGNER_VIDEO_ENGINE=runway). */
export function isMotionDesignerRunwayVideoEnabled(): boolean {
  const v = (process.env.AGENT_MOTION_DESIGNER_VIDEO_ENGINE ?? "preview-image").trim().toLowerCase()
  return v === "runway" || v === "runwayml"
}
