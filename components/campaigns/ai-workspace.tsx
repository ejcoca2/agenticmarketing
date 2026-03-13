"use client"

import { useEffect, useMemo, useState, useRef } from "react"
import { RefreshCw, Check, Download, Sparkles, Copy, ShieldCheck, ShieldAlert, Save, BookmarkCheck, Library, Image as ImageIcon, Film, Loader2, XCircle, Upload, Trash2 } from "lucide-react"
import { normalizeIntakeForApi } from "@/lib/campaign"
import { getCampaignJobsWithAgents, AGENT_DISPLAY_NAMES } from "@/lib/campaign"
import { TAB_TO_AGENTS, AGENT_TAB_IDS, AGENT_TAB_LABELS } from "@/lib/campaign/agent-tab-map"
import type { AgentId } from "@/lib/agents/config"
import { fetchAgentsPipeline } from "@/lib/api/fetch-agents"
import { fetchRenderConcept } from "@/lib/api/fetch-render"
import { useCampaignMutations } from "@/lib/hooks/use-campaign-mutations"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import type { CampaignDraft, CampaignSavePayload } from "@/lib/types"
import { parseDraftFromApiResponse } from "@/lib/types"
import { JOB_TYPE_FLOW } from "@/lib/campaign/intake-form-schema"
import type { JobType } from "@/lib/campaign/intake-form-schema"
import { OBJECTIVE_OUTPUT_GUIDELINES, OBJECTIVES } from "@/lib/jobs/config"
import { trpc } from "@/lib/trpc/client"
import { cn } from "@/lib/utils"

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new Error("Failed to read file"))
    r.readAsDataURL(file)
  })
}

// ─── Types ───────────────────────────────────────────────────────────────────

interface ContentCard {
  id: string
  title: string
  content: string
  status: "draft" | "approved"
}

/** True when the card has no real content and should show N/A (no approve). */
function isCardNotApplicable(content: string): boolean {
  const t = content?.trim() ?? ""
  if (!t || t === "—") return true
  return /^(generate to see|click "?regenerate this tab|will appear here after|will be added when|visual concepts will be added|fill out the campaign brief)/i.test(t)
}

/** True when the draft has no real agent-generated content yet (strategy/plan/copy empty or placeholder). */
function draftHasNoContent(draft: CampaignDraft | null | undefined): boolean {
  if (!draft) return true
  const s = draft.strategy as Record<string, unknown> | undefined
  const p = draft.plan as Record<string, unknown> | undefined
  const hasStrategy = s && (s.strategic_direction || s.campaign_name || (p && Object.keys(p).length > 0))
  const copyKeys = draft.copy && typeof draft.copy === "object" ? Object.keys(draft.copy) : []
  const hasCopy = copyKeys.some((k) => {
    const v = (draft.copy as Record<string, unknown>)[k]
    return Array.isArray(v) && v.length > 0 || (typeof v === "object" && v !== null && Object.keys(v as object).length > 0)
  })
  return !hasStrategy && !hasCopy
}

const ALL_TAB_IDS = ["strategy", "copy", "visuals", "motion", "variations", "media", "seo", "performance"] as const

export interface AIWorkspaceProps {
  draft?: CampaignDraft | null
  savePayload?: CampaignSavePayload | null
  campaignId?: string
  editPayload?: CampaignSavePayload | null
  editMode?: boolean
  onDraftChange?: (draft: CampaignDraft) => void
  campaignStatus?: string
  /** When set, only these tabs are shown (and first is default). */
  jobType?: JobType
  /** When set, workspace shows 9 agent tabs; only these agents are enabled. Regenerate All uses only these. */
  usedAgentIds?: AgentId[]
}

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULT_STRATEGY: ContentCard[] = [
  { id: "s1", title: "Campaign Overview", content: "Fill out the campaign brief and click Generate with AI to create your strategy.", status: "draft" },
  { id: "s2", title: "Channel Strategy", content: "—", status: "draft" },
  { id: "s3", title: "Phased Rollout", content: "—", status: "draft" },
]

const DEFAULT_COPY: ContentCard[] = [
  { id: "a1", title: "Ad Copy", content: "Generate a campaign to see ad copy here.", status: "draft" },
]

const DEFAULT_VISUALS: ContentCard[] = [
  { id: "v1", title: "Visual Concepts", content: "Visual concepts will be added when the Designer agent is implemented.", status: "draft" },
]

const DEFAULT_VARIATIONS: ContentCard[] = [
  { id: "var1", title: "A/B Test Plan", content: "—", status: "draft" },
]

const TAB_TRIGGER_CLASS = "rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none text-xs px-4"

const ALL_AGENT_IDS = [
  "marketing_strategist",
  "campaign_planner",
  "copy_writer",
  "brand_voice_guardian",
  "graphic_designer",
  "motion_designer",
  "media_buyer",
  "seo_specialist",
  "performance_analyst",
] as const

// ─── Draft → Card helpers ────────────────────────────────────────────────────

/** Cards from Marketing Strategist output. We always show strategic_direction and target_positioning:
 * from strategy, or from intakeFallback (campaign context), or a short prompt to regenerate. */
function draftToStrategistCards(
  strategy: Record<string, unknown>,
  intakeFallback?: { brandName?: string; objective?: string; audience?: string; offer?: string }
): ContentCard[] {
  let dir = (strategy.strategic_direction as string | undefined)?.trim()
  let pos = (strategy.target_positioning as string | undefined)?.trim()
  if (intakeFallback && (!dir || !pos)) {
    const { brandName = "Brand", objective = "brand_awareness", audience = "target audience", offer } = intakeFallback
    if (!dir) dir = `Campaign for ${brandName} targeting ${audience}. Objective: ${objective}.${offer ? ` Offer: ${offer}.` : ""}`
    if (!pos) pos = `Position ${brandName} as the preferred choice for ${audience} based on their needs and motivations.`
  }
  if (!dir) dir = "Click \"Regenerate this tab\" to generate strategic direction from your campaign brief."
  if (!pos) pos = "Click \"Regenerate this tab\" to generate target positioning from your campaign brief."
  const diff = strategy.key_differentiators as string[] | undefined
  const angles = strategy.competitive_angles as string[] | undefined
  const recs = strategy.strategic_recommendations as string[] | undefined
  const cards: ContentCard[] = []
  cards.push({ id: "strat1", title: "Strategic direction", content: dir, status: "draft" })
  cards.push({ id: "strat2", title: "Target positioning", content: pos, status: "draft" })
  if (diff?.length) cards.push({ id: "strat3", title: "Key differentiators", content: diff.join("\n"), status: "draft" })
  if (angles?.length) cards.push({ id: "strat4", title: "Competitive angles", content: angles.join("\n"), status: "draft" })
  if (recs?.length) cards.push({ id: "strat5", title: "Strategic recommendations", content: recs.join("\n"), status: "draft" })
  return cards
}

function draftToStrategyCards(strategy: Record<string, unknown>): ContentCard[] {
  const pos = strategy.positioning as { core_promise?: string; proof_points?: string[] } | undefined
  const channelPlan = strategy.channel_plan as Record<string, unknown> | undefined
  const kpis = strategy.kpis as { primary?: string; secondary?: string[] } | undefined
  const abTest = strategy.ab_test_plan

  const cards: ContentCard[] = []

  cards.push({
    id: "s1",
    title: "Campaign Overview",
    content: [
      strategy.campaign_name && `Campaign: ${strategy.campaign_name}`,
      pos?.core_promise && `Core promise: ${pos.core_promise}`,
      pos?.proof_points?.length && `Proof points: ${pos.proof_points.join(", ")}`,
      strategy.compliance_notes && `Compliance: ${strategy.compliance_notes}`,
    ].filter(Boolean).join("\n\n") || "—",
    status: "draft",
  })

  cards.push({
    id: "s2",
    title: "Channel Strategy",
    content: channelPlan && Object.keys(channelPlan).length > 0
      ? JSON.stringify(channelPlan, null, 2)
      : "—",
    status: "draft",
  })

  cards.push({
    id: "s3",
    title: "KPIs & A/B Plan",
    content: [
      kpis?.primary && `Primary KPI: ${kpis.primary}`,
      kpis?.secondary?.length && `Secondary: ${kpis.secondary.join(", ")}`,
      abTest && `A/B plan: ${JSON.stringify(abTest, null, 2)}`,
    ].filter(Boolean).join("\n\n") || "—",
    status: "draft",
  })

  return cards
}

const CHANNEL_LABELS: Record<string, string> = {
  meta_ads: "Meta Ads",
  x_ads: "X (Twitter)",
  google_search_ads: "Google Search",
  linkedin_ads: "LinkedIn",
  email: "Email",
}

function draftToCopyCards(copy: Record<string, unknown>): ContentCard[] {
  const cards: ContentCard[] = []
  let idx = 0

  for (const [key, variants] of Object.entries(copy)) {
    const arr = Array.isArray(variants) ? variants : []
    const label = CHANNEL_LABELS[key] ?? key

    arr.forEach((v: { headline?: string; body?: string; cta?: string }, i: number) => {
      const parts = [
        v.headline && `Headline: ${v.headline}`,
        v.body && `Body: ${v.body}`,
        v.cta && `CTA: ${v.cta}`,
      ].filter(Boolean)
      cards.push({
        id: `a${++idx}`,
        title: `${label} ${arr.length > 1 ? `— Variant ${i + 1}` : ""}`.trim(),
        content: parts.join("\n\n") || "—",
        status: "draft",
      })
    })
  }

  return cards.length > 0 ? cards : DEFAULT_COPY
}

function draftToVisualCards(creatives: Record<string, unknown>): ContentCard[] {
  const concepts = creatives.visual_concepts as Array<{ name?: string; description?: string; image_prompt?: string }> | undefined
  const motion = creatives.motion_concepts as Array<{ name?: string; description?: string; video_prompt?: string }> | undefined
  const cards: ContentCard[] = []
  if (concepts?.length) {
    concepts.forEach((c, i) => {
      cards.push({
        id: `v${i + 1}`,
        title: c.name ?? `Visual ${i + 1}`,
        content: [c.description, c.image_prompt].filter(Boolean).join("\n\n") || "—",
        status: "draft",
      })
    })
  }
  if (motion?.length) {
    motion.forEach((m, i) => {
      cards.push({
        id: `m${i + 1}`,
        title: m.name ?? `Motion ${i + 1}`,
        content: [m.description, m.video_prompt].filter(Boolean).join("\n\n") || "—",
        status: "draft",
      })
    })
  }
  return cards.length > 0 ? cards : DEFAULT_VISUALS
}

function draftToMediaPlanCards(mediaPlan: Record<string, unknown> | undefined): ContentCard[] {
  if (!mediaPlan) return []
  const alloc = mediaPlan.budget_allocation as Array<{ channel?: string; amount_pct?: number; rationale?: string }> | undefined
  const targeting = mediaPlan.targeting_recommendations as string[] | undefined
  const pacing = mediaPlan.pacing_strategy as string | undefined
  const content = [
    alloc?.length && alloc.map((a) => `${a.channel}: ${a.amount_pct}% — ${a.rationale ?? ""}`).join("\n"),
    targeting?.length && `Targeting: ${targeting.join(", ")}`,
    pacing && `Pacing: ${pacing}`,
  ].filter(Boolean).join("\n\n")
  if (!content) return []
  return [{ id: "mp1", title: "Media Plan", content, status: "draft" }]
}

function draftToSeoCards(seo: Record<string, unknown> | undefined): ContentCard[] {
  if (!seo) return []
  const parts = [
    seo.meta_title && `Meta Title: ${seo.meta_title}`,
    seo.meta_description && `Meta Description: ${seo.meta_description}`,
    seo.landing_page_headline && `Headline: ${seo.landing_page_headline}`,
    seo.keywords && Array.isArray(seo.keywords) && `Keywords: ${(seo.keywords as string[]).join(", ")}`,
  ].filter(Boolean)
  if (parts.length === 0) return []
  return [{ id: "seo1", title: "SEO Copy", content: parts.join("\n\n"), status: "draft" }]
}

function draftToPerformanceCards(performance: Record<string, unknown> | undefined): ContentCard[] {
  if (!performance) return []
  const forecast = performance.forecast as Record<string, string> | undefined
  const benchmarks = performance.benchmarks as string[] | undefined
  const content = [
    forecast && Object.entries(forecast).map(([k, v]) => `${k}: ${v}`).join("\n"),
    benchmarks?.length && `Benchmarks: ${benchmarks.join(", ")}`,
  ].filter(Boolean).join("\n\n")
  if (!content) return []
  return [{ id: "perf1", title: "Performance Forecast", content, status: "draft" }]
}

function draftToVariationCards(strategy: Record<string, unknown>): ContentCard[] {
  const abTest = strategy.ab_test_plan
  if (abTest && typeof abTest === "object") {
    return [{
      id: "var1",
      title: "A/B Test Plan",
      content: JSON.stringify(abTest, null, 2),
      status: "draft",
    }]
  }
  return DEFAULT_VARIATIONS
}

function collectAllCardIds(d: CampaignDraft): string[] {
  const planBlob = (d.plan ?? d.strategy) as Record<string, unknown>
  if (!d.strategy && !d.copy) return []
  return [
    ...draftToStrategistCards(d.strategy ?? {}),
    ...draftToStrategyCards(planBlob),
    ...draftToCopyCards(d.copy ?? {}),
    ...draftToVisualCards(d.creatives ?? {}),
    ...draftToVariationCards(planBlob),
    ...draftToMediaPlanCards(d.mediaPlan),
    ...draftToSeoCards(d.seo),
    ...draftToPerformanceCards(d.performance),
  ].map((c) => c.id)
}

/** Returns cards to show for a single-agent tab (9-tab mode). intakeSummary fills empty Strategy fields from campaign context. */
function getCardsForAgent(
  d: CampaignDraft | null,
  agentId: AgentId,
  intakeSummary?: { brandName?: string; objective?: string; audience?: string; offer?: string }
): ContentCard[] {
  if (!d) return []
  const planBlob = (d.plan ?? d.strategy) as Record<string, unknown>
  switch (agentId) {
    case "marketing_strategist": {
      const cards = draftToStrategistCards(d.strategy ?? {}, intakeSummary)
      return cards.length > 0 ? cards : [{ id: "strat1", title: "Strategy", content: "Generate to see strategy.", status: "draft" }]
    }
    case "campaign_planner": {
      const s = draftToStrategyCards(planBlob)
      const v = draftToVariationCards(planBlob)
      return s.length > 0 || v.length > 0 ? [...s, ...v] : [{ id: "s1", title: "Campaign plan", content: "Generate to see plan.", status: "draft" }]
    }
    case "copy_writer":
      return draftToCopyCards(d.copy ?? {})
    case "brand_voice_guardian":
      if (!d.review) return [{ id: "rev1", title: "Brand review", content: "Generate to see brand voice review.", status: "draft" }]
      const r = d.review as Record<string, unknown>
      const issues = (r.issues as Array<{ field?: string; message?: string }>) ?? []
      const suggestions = (r.suggestions as string[]) ?? []
      return [{
        id: "rev1",
        title: "Brand Voice Guardian",
        content: [
          r.approved !== undefined && `Approved: ${r.approved}`,
          issues.length > 0 && issues.map((i) => `${i.field}: ${i.message}`).join("\n"),
          suggestions.length > 0 && `Suggestions: ${suggestions.join("; ")}`,
        ].filter(Boolean).join("\n\n") || "—",
        status: "draft",
      }]
    case "graphic_designer": {
      const all = draftToVisualCards(d.creatives ?? {})
      return all.filter((c) => c.id.startsWith("v"))
    }
    case "motion_designer": {
      const all = draftToVisualCards(d.creatives ?? {})
      return all.filter((c) => c.id.startsWith("m"))
    }
    case "media_buyer":
      return draftToMediaPlanCards(d.mediaPlan)
    case "seo_specialist":
      return draftToSeoCards(d.seo)
    case "performance_analyst":
      return draftToPerformanceCards(d.performance)
    default:
      return []
  }
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function TabRegenerateHeader({
  tab,
  agentIdsForTab,
  isRegenerating,
  onRegenerate,
  hasPayload,
  cardIds,
  onApproveAll,
  editable,
  comment,
}: {
  tab: string
  /** Agents to run when regenerating this tab (single agent for 9-tab mode, or TAB_TO_AGENTS[tab] for 7-tab). */
  agentIdsForTab: string[]
  isRegenerating: boolean
  onRegenerate: (agentIds: string[], comment?: string, cardIdsToUnapprove?: string[]) => void
  hasPayload: boolean
  cardIds: string[]
  onApproveAll: (ids: string[]) => void
  editable?: boolean
  comment: string
}) {
  const showRegenerate = agentIdsForTab?.length > 0 && hasPayload
  const showApproveAll = editable && cardIds.length > 0
  if (!showRegenerate && !showApproveAll) return null
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
        {showApproveAll && (
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => onApproveAll(cardIds)}>
            <Check className="h-3.5 w-3.5" />
            Approve All
          </Button>
        )}
        {showRegenerate && (
          <Button
            variant="default"
            size="sm"
            className="gap-1.5 text-xs"
            disabled={isRegenerating}
            onClick={() => onRegenerate(agentIdsForTab, comment || undefined, cardIds)}
          >
            {isRegenerating ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {comment.trim() ? "Regenerate with proposed changes" : "Regenerate this tab"}
          </Button>
        )}
      </div>
      {showRegenerate && (
        <p className="text-xs text-muted-foreground">
          This will use the proposed changes you enter for each item below as guidance for regeneration. The original AI output stays read-only.
        </p>
      )}
    </div>
  )
}

function ContentCardComponent({
  card,
  onApprovalChange,
  editable = true,
  campaignStatus,
  onRequestEdit,
  allowedEditCardId,
  proposal,
  onProposalChange,
}: {
  card: ContentCard
  onApprovalChange?: (id: string, approved: boolean) => void
  editable?: boolean
  campaignStatus?: string
  onRequestEdit?: (cardId: string) => void
  allowedEditCardId?: string | null
  /** Reviewer-proposed changes for this specific item (used for regeneration). */
  proposal?: string
  onProposalChange?: (id: string, value: string) => void
}) {
  const isApproved = card.status === "approved"
  const notApplicable = isCardNotApplicable(card.content)
  const needsConfirm = campaignStatus === "active" && onRequestEdit

  return (
    <div className="group rounded-xl border border-border bg-background p-4 transition-all hover:shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-foreground">{card.title}</h4>
          {isApproved && !notApplicable && (
            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs" variant="outline">
              Approved
            </Badge>
          )}
          {notApplicable && (
            <Badge variant="secondary" className="text-xs text-muted-foreground">N/A</Badge>
          )}
        </div>
        {!notApplicable && (
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <Copy className="h-3.5 w-3.5" />
            <span className="sr-only">Copy content</span>
          </Button>
        )}
      </div>

      <p
        className={`text-sm leading-relaxed whitespace-pre-line rounded-lg p-2 -m-2 ${
          notApplicable ? "text-muted-foreground italic" : "text-muted-foreground"
        }`}
      >
        {notApplicable ? "N/A" : card.content}
      </p>

      {editable && !notApplicable && (
        <div className="mt-3 space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground block">
            Proposed changes for this item
          </label>
          <Textarea
            value={proposal ?? ""}
            onChange={(e) => onProposalChange?.(card.id, e.target.value)}
            placeholder="Describe how you want this specific variant or asset changed. This text will be sent to the AI on regeneration; the original content above will remain unchanged."
            className="min-h-20 resize-none text-sm bg-background"
          />
        </div>
      )}

      {editable && !notApplicable && (
        <div className="mt-3 flex items-center gap-1.5 border-t border-border pt-3">
          <Button
            variant={isApproved ? "outline" : "default"}
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => onApprovalChange?.(card.id, !isApproved)}
          >
            <Check className="h-3 w-3" />
            {isApproved ? "Unapprove" : "Approve"}
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
            <Download className="h-3 w-3" />
            Export
          </Button>
        </div>
      )}
    </div>
  )
}

/** Concept lifecycle status: draft → approved/rejected; approved concepts can be rendered → rendered. */
type ConceptStatus = "draft" | "approved" | "rejected" | "rendered"

function conceptStatusBadge(status: ConceptStatus): { label: string; variant: "default" | "destructive" | "secondary" | "outline" } {
  switch (status) {
    case "approved": return { label: "Approved", variant: "default" }
    case "rejected": return { label: "Rejected", variant: "destructive" }
    case "rendered": return { label: "Rendered", variant: "secondary" }
    default: return { label: "Draft", variant: "outline" }
  }
}

/** In-context upload of extra reference assets for Visuals/Motion tabs. Merged with intake.uploadedAssets when regenerating. */
function ExtraAssetsUpload({
  assets,
  onAdd,
  onRemove,
  disabled,
}: {
  assets: { name: string; dataUrl: string; context: string }[]
  onAdd: (item: { name: string; dataUrl: string; context: string }) => void
  onRemove: (index: number) => void
  disabled?: boolean
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingContext, setPendingContext] = useState("")
  const [adding, setAdding] = useState(false)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAdding(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      onAdd({ name: file.name, dataUrl, context: pendingContext.trim() })
      setPendingContext("")
      if (fileInputRef.current) fileInputRef.current.value = ""
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Upload more reference assets</p>
      <p className="text-[10px] text-muted-foreground">Add images or files to give the AI more reference when you regenerate this tab.</p>
      <div className="flex flex-wrap items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,.mp4,.webm"
          className="hidden"
          onChange={handleFileChange}
          disabled={disabled || adding}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs gap-1"
          disabled={disabled || adding}
          onClick={() => fileInputRef.current?.click()}
        >
          {adding ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
          {adding ? "Adding…" : "Choose file"}
        </Button>
        <div className="flex-1 min-w-[180px]">
          <Textarea
            value={pendingContext}
            onChange={(e) => setPendingContext(e.target.value)}
            placeholder="Context for this asset (e.g. “Use this style” or “Reference for color”)"
            className="min-h-8 resize-none text-xs"
            disabled={disabled}
          />
        </div>
      </div>
      {assets.length > 0 && (
        <ul className="space-y-1.5 mt-2">
          {assets.map((a, i) => (
            <li key={i} className="flex items-center gap-2 text-xs bg-background rounded px-2 py-1.5">
              <span className="truncate flex-1" title={a.name}>{a.name}</span>
              {a.context && <span className="text-muted-foreground truncate max-w-[120px]" title={a.context}>{a.context}</span>}
              <Button type="button" variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => onRemove(i)} aria-label="Remove">
                <Trash2 className="h-3 w-3" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Renders visual and/or motion concepts with status, Approve/Reject, Keep for campaign, Save to library. Use mode to show only visual or only motion in a tab. */
function VisualConceptsBlock({
  creatives,
  campaignId,
  clientId,
  keptConceptIds,
  onKeepToggle,
  onConceptRendered,
  onConceptStatusChange,
  onConceptPromptChange,
  editMode,
  mode = "all",
  cardProposals,
  onCardProposalChange,
  onRegenerateTabWithComment,
  isRegenerating = false,
  uploadedAssetsFromBriefCount,
}: {
  creatives: Record<string, unknown>
  campaignId?: string
  clientId?: string
  keptConceptIds: Set<string>
  onKeepToggle: (id: string) => void
  /** Called after a concept is rendered (image or motion preview). Use to patch draft with url/error. */
  onConceptRendered?: (kind: "visual" | "motion", index: number, result: { url?: string; error?: string; promptOnly?: boolean; videoUrl?: string }) => void
  /** Called when user approves or rejects a concept. Use to set concept.status in draft. */
  onConceptStatusChange?: (kind: "visual" | "motion", index: number, status: "approved" | "rejected") => void
  /** Called when user saves edited prompt text (description / image_prompt or video_prompt). Use to update draft.creatives. */
  onConceptPromptChange?: (kind: "visual" | "motion", index: number, payload: { description?: string; image_prompt?: string; video_prompt?: string }) => void
  editMode: boolean
  /** Show only visual concepts, only motion concepts, or both (default). */
  mode?: "visual" | "motion" | "all"
  /** Per-concept proposed changes (keyed by id e.g. v1, m1). Used for regeneration feedback. */
  cardProposals?: Record<string, string>
  onCardProposalChange?: (id: string, value: string) => void
  /** Called to regenerate this tab with the given comment (e.g. proposed changes for one concept). Pass options to regenerate only that concept and clear its proposal on success. */
  onRegenerateTabWithComment?: (comment: string, options?: { conceptIndex: number; conceptKind: "visual" | "motion"; conceptId: string }) => void
  /** When true, disable regenerate actions (tab is regenerating). */
  isRegenerating?: boolean
  /** Number of uploaded reference assets in the campaign brief; when > 0 and no concepts yet, we prompt user to regenerate. */
  uploadedAssetsFromBriefCount?: number
}) {
  const [renderingKey, setRenderingKey] = useState<string | null>(null)
  const [fullPreview, setFullPreview] = useState<{ type: "image" | "video"; url: string } | null>(null)
  const visualConcepts = (creatives.visual_concepts ?? []) as Array<{
    name?: string
    description?: string
    image_prompt?: string
    image_url?: string
    image_error?: string
    renderEligible?: boolean
    status?: ConceptStatus
  }>
  const motionConcepts = (creatives.motion_concepts ?? []) as Array<{
    name?: string
    description?: string
    video_prompt?: string
    image_url?: string
    video_url?: string
    image_error?: string
    video_error?: string
    renderEligible?: boolean
    status?: ConceptStatus
  }>
  const showVisual = mode === "all" || mode === "visual"
  const showMotion = mode === "all" || mode === "motion"
  const hasVisual = visualConcepts.length > 0
  const hasMotion = motionConcepts.length > 0
  const hasAny = (showVisual && hasVisual) || (showMotion && hasMotion)
  const createFromConcept = trpc.assets.createFromConcept.useMutation()
  if (!hasAny) {
    const emptyCopy =
      mode === "visual"
        ? "Visual concepts will appear here after you run Generate with AI. Approve each concept and click Generate image to preview."
        : mode === "motion"
          ? "Motion concepts will appear here after you run Generate with AI. Approve each concept and click Generate preview, then Generate video (Runway) if needed."
          : "Visual and motion concepts will appear here after you run Generate with AI. Then use Approve on each concept and click Generate image or Generate preview to render them."
    const hasUploadsFromBrief = (uploadedAssetsFromBriefCount ?? 0) > 0
    const uploadPrompt =
      mode === "visual" && hasUploadsFromBrief
        ? ` This campaign has ${uploadedAssetsFromBriefCount} uploaded reference file(s) in the brief. Click "Regenerate this tab" above to generate concepts that use them (description and usage will be applied).`
        : ""
    return (
      <div className="space-y-6">
        <h3 className="text-sm font-semibold text-foreground">{mode === "visual" ? "Visual concepts" : mode === "motion" ? "Motion concepts" : "Generated assets"}</h3>
        <p className="text-xs text-muted-foreground">
          {emptyCopy}
          {uploadPrompt}
        </p>
        <p className="text-xs text-muted-foreground">
          Image generation uses the OpenAI Images API (DALL·E). Set <code className="rounded bg-muted px-1">OPENAI_API_KEY</code> in <code className="rounded bg-muted px-1">.env.local</code> with an account that has image generation enabled.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-semibold text-foreground">
        {mode === "visual" ? "Visual concepts" : mode === "motion" ? "Motion concepts" : "Generated assets"}
      </h3>
      <p className="text-xs text-muted-foreground">
        Approve or reject each concept — only approved concepts can be rendered. Keep for campaign or save to library for reuse.
      </p>
      <div className="grid gap-4 grid-cols-1">
        {showVisual && visualConcepts.map((c, i) => {
          const id = `v${i + 1}`
          const kept = keptConceptIds.has(id)
          const hasImage = Boolean(c.image_url)
          const errorMsg = c.image_error
          const status = (c.status ?? "draft") as ConceptStatus
          const canRender = status === "approved" && (c.renderEligible !== false)
          const badge = conceptStatusBadge(status)
          return (
            <div
              key={id}
              className={cn(
                "rounded-xl border bg-background overflow-hidden transition-all flex flex-col md:flex-row",
                kept ? "border-primary ring-1 ring-primary/20" : "border-border"
              )}
            >
              <div className="w-full md:w-52 md:min-w-[13rem] md:shrink-0 aspect-square md:aspect-auto md:min-h-[200px] bg-muted/30 relative">
                {hasImage ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onDoubleClick={() => setFullPreview({ type: "image", url: c.image_url! })}
                    className="cursor-pointer w-full h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    title="Double-click for full size"
                  >
                    <img
                      src={c.image_url}
                      alt={c.name ?? ""}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  </div>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground p-4">
                    <ImageIcon className="h-10 w-10 opacity-50" />
                    <span className="text-xs text-center">
                      {errorMsg
                        ? null
                        : status === "rejected"
                          ? "Rejected. Approve to enable image generation."
                          : "Concept ready. Approve then generate an image to preview."}
                    </span>
                    {errorMsg && (
                      <p className="text-xs text-center text-destructive font-medium max-w-[200px]">
                        {errorMsg}
                      </p>
                    )}
                    {/* Render on demand: image — visible in edit mode; enabled only when approved */}
                    {editMode && onConceptRendered && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2 gap-1.5"
                        disabled={renderingKey === id || !canRender}
                        onClick={async () => {
                          if (!canRender) return
                          setRenderingKey(id)
                          try {
                            const res = await fetchRenderConcept(
                              "image",
                              {
                                name: c.name,
                                description: c.description,
                                image_prompt: c.image_prompt,
                                status: "approved",
                              },
                              clientId ? { clientId } : undefined
                            )
                            onConceptRendered("visual", i, res)
                          } catch (e) {
                            onConceptRendered("visual", i, { error: e instanceof Error ? e.message : "Render failed" })
                          } finally {
                            setRenderingKey(null)
                          }
                        }}
                      >
                        {renderingKey === id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ImageIcon className="h-3.5 w-3.5" />
                        )}
                        {renderingKey === id ? "Generating…" : canRender ? "Generate image" : "Generate image (approve first)"}
                      </Button>
                    )}
                    {editMode && status !== "approved" && !hasImage && (
                      <span className="text-xs text-amber-600">
                        {status === "rejected" ? "Rejected — approve to enable render." : "Approve below to enable render."}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground truncate">{c.name ?? `Visual ${i + 1}`}</p>
                  {status !== "draft" && (
                    <Badge variant={badge.variant} className="text-[10px] shrink-0">
                      {badge.label}
                    </Badge>
                  )}
                </div>
                {/* Prompt for review (editable) — used when generating image */}
                {editMode && onConceptPromptChange && (
                  <div className="space-y-1.5 border-t border-border pt-2">
                    <label className="text-xs font-medium text-muted-foreground block">Prompt for review</label>
                    <Textarea
                      value={c.description ?? ""}
                      onChange={(e) => onConceptPromptChange("visual", i, { description: e.target.value, image_prompt: c.image_prompt })}
                      placeholder="Concept description"
                      className="min-h-14 resize-none text-xs bg-muted/30"
                    />
                    <Textarea
                      value={c.image_prompt ?? ""}
                      onChange={(e) => onConceptPromptChange("visual", i, { description: c.description, image_prompt: e.target.value })}
                      placeholder="Image prompt (sent to image generator)"
                      className="min-h-14 resize-none text-xs bg-muted/30"
                    />
                    <p className="text-[10px] text-muted-foreground">Edits are saved to the concept. Use &quot;Generate image&quot; to re-render with the updated prompt.</p>
                  </div>
                )}
                {!editMode && (c.description || c.image_prompt) && (
                  <div className="space-y-1 border-t border-border pt-2">
                    <p className="text-[10px] font-medium text-muted-foreground">Prompt</p>
                    {c.description && <p className="text-xs text-muted-foreground whitespace-pre-wrap">{c.description}</p>}
                    {c.image_prompt && <p className="text-xs text-muted-foreground whitespace-pre-wrap">{c.image_prompt}</p>}
                  </div>
                )}
                {editMode && cardProposals && onCardProposalChange && (
                  <div className="space-y-1 border-t border-border pt-2">
                    <label className="text-xs font-medium text-muted-foreground block">Proposed changes (prompt or graphic)</label>
                    <Textarea
                      value={cardProposals[id] ?? ""}
                      onChange={(e) => onCardProposalChange(id, e.target.value)}
                      placeholder="Describe changes to the prompt or to the generated image. Used when you regenerate this tab."
                      className="min-h-16 resize-none text-xs bg-background"
                    />
                    {(cardProposals[id] ?? "").trim() && onRegenerateTabWithComment && (
                      !hasImage ? (
                        <div className="space-y-1 pt-1">
                          <p className="text-[10px] text-muted-foreground">
No image yet — regenerate the concept to apply your changes to the prompt.
                            </p>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              className="h-7 text-xs gap-1"
                              disabled={isRegenerating}
                              onClick={() => onRegenerateTabWithComment((cardProposals[id] ?? "").trim(), { conceptIndex: i, conceptKind: "visual", conceptId: id })}
                            >
                            <RefreshCw className="h-3 w-3" />
                            Regenerate concept with these changes
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1"
                            disabled={isRegenerating}
                            onClick={() => onRegenerateTabWithComment((cardProposals[id] ?? "").trim(), { conceptIndex: i, conceptKind: "visual", conceptId: id })}
                          >
                            <RefreshCw className="h-3 w-3" />
                            Regenerate prompt
                          </Button>
                          {onConceptRendered && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1"
                              disabled={renderingKey === id || !canRender}
                              onClick={async () => {
                                if (!canRender) return
                                setRenderingKey(id)
                                try {
                                  const res = await fetchRenderConcept(
                                    "image",
                                    {
                                      name: c.name,
                                      description: c.description,
                                      image_prompt: c.image_prompt,
                                      status: "approved",
                                      revisionInstructions: (cardProposals[id] ?? "").trim(),
                                    },
                                    clientId ? { clientId } : undefined
                                  )
                                  onConceptRendered("visual", i, res)
                                } catch (e) {
                                  onConceptRendered("visual", i, { error: e instanceof Error ? e.message : "Re-render failed" })
                                } finally {
                                  setRenderingKey(null)
                                }
                              }}
                            >
                              {renderingKey === id ? <Loader2 className="h-3 w-3 animate-spin" /> : <ImageIcon className="h-3 w-3" />}
                              Re-render with changes
                            </Button>
                          )}
                        </div>
                      )
                    )}
                  </div>
                )}
                {editMode && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
                    {onConceptStatusChange && (
                      <>
                        <Button
                          variant={status === "approved" ? "default" : "outline"}
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => onConceptStatusChange("visual", i, "approved")}
                        >
                          <Check className="h-3 w-3" />
                          Approve
                        </Button>
                        <Button
                          variant={status === "rejected" ? "destructive" : "outline"}
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => onConceptStatusChange("visual", i, "rejected")}
                        >
                          <XCircle className="h-3 w-3" />
                          Reject
                        </Button>
                      </>
                    )}
                    <Button
                      variant={kept ? "default" : "outline"}
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => onKeepToggle(id)}
                    >
                      <BookmarkCheck className="h-3 w-3" />
                      {kept ? "Kept" : "Keep for campaign"}
                    </Button>
                    {hasImage && campaignId && clientId && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1"
                        disabled={createFromConcept.isPending}
                        onClick={() => {
                          createFromConcept.mutate({
                            campaignId,
                            clientId,
                            name: c.name ?? `Visual ${i + 1}`,
                            type: "image",
                            thumbnailUrl: c.image_url!,
                          })
                        }}
                      >
                        <Library className="h-3 w-3" />
                        {createFromConcept.isPending ? "Saving…" : "Save to library"}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        })}
        {showMotion && motionConcepts.map((m, i) => {
          const id = `m${i + 1}`
          const kept = keptConceptIds.has(id)
          const hasVideo = Boolean(m.video_url)
          const hasImage = Boolean(m.image_url)
          const status = (m.status ?? "draft") as ConceptStatus
          const canRender = status === "approved" && (m.renderEligible !== false)
          const badge = conceptStatusBadge(status)
          return (
            <div
              key={id}
              className={cn(
                "rounded-xl border bg-background overflow-hidden transition-all flex flex-col md:flex-row",
                kept ? "border-primary ring-1 ring-primary/20" : "border-border"
              )}
            >
              <div className="w-full md:w-52 md:min-w-[13rem] md:shrink-0 aspect-video md:aspect-auto md:min-h-[200px] bg-muted/30 relative">
                {hasVideo ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onDoubleClick={() => setFullPreview({ type: "video", url: m.video_url! })}
                    className="cursor-pointer w-full h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    title="Double-click for full size"
                  >
                    <video
                      src={m.video_url}
                      controls
                      className="w-full h-full object-contain pointer-events-auto"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                ) : hasImage ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onDoubleClick={() => setFullPreview({ type: "image", url: m.image_url! })}
                    className="cursor-pointer w-full h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    title="Double-click for full size"
                  >
                    <img
                      src={m.image_url}
                      alt={m.name ?? ""}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  </div>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground p-4">
                    <Film className="h-10 w-10 opacity-50" />
                    <span className="text-xs text-center">
                      {m.image_error
                        ? null
                        : status === "rejected"
                          ? "Rejected. Approve to enable preview generation."
                          : "Motion concept — approve then generate a preview image to see it here."}
                    </span>
                    {m.image_error && (
                      <p className="text-xs text-center text-destructive font-medium max-w-[200px]">
                        {m.image_error}
                      </p>
                    )}
                    {/* Render on demand: motion preview — visible in edit mode; enabled only when approved */}
                    {editMode && onConceptRendered && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2 gap-1.5"
                        disabled={renderingKey === id || !canRender}
                        onClick={async () => {
                          if (!canRender) return
                          setRenderingKey(id)
                          try {
                            const res = await fetchRenderConcept(
                              "motion_preview",
                              {
                                name: m.name,
                                description: m.description,
                                video_prompt: m.video_prompt,
                                status: "approved",
                              },
                              clientId ? { clientId } : undefined
                            )
                            onConceptRendered("motion", i, res)
                          } catch (e) {
                            onConceptRendered("motion", i, { error: e instanceof Error ? e.message : "Render failed" })
                          } finally {
                            setRenderingKey(null)
                          }
                        }}
                      >
                        {renderingKey === id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ImageIcon className="h-3.5 w-3.5" />
                        )}
                        {renderingKey === id ? "Generating…" : canRender ? "Generate preview" : "Generate preview (approve first)"}
                      </Button>
                    )}
                    {editMode && status !== "approved" && !hasImage && (
                      <span className="text-xs text-amber-600">
                        {status === "rejected" ? "Rejected — approve to enable render." : "Approve below to enable render."}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground truncate">{m.name ?? `Motion ${i + 1}`}</p>
                  {status !== "draft" && (
                    <Badge variant={badge.variant} className="text-[10px] shrink-0">
                      {badge.label}
                    </Badge>
                  )}
                </div>
                {m.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">{m.description}</p>
                )}
                {/* Prompt for review (editable) — used when generating preview/video */}
                {editMode && onConceptPromptChange && (
                  <div className="space-y-1.5 border-t border-border pt-2">
                    <label className="text-xs font-medium text-muted-foreground block">Prompt for review</label>
                    <Textarea
                      value={m.description ?? ""}
                      onChange={(e) => onConceptPromptChange("motion", i, { description: e.target.value, video_prompt: m.video_prompt })}
                      placeholder="Concept description"
                      className="min-h-14 resize-none text-xs bg-muted/30"
                    />
                    <Textarea
                      value={m.video_prompt ?? ""}
                      onChange={(e) => onConceptPromptChange("motion", i, { description: m.description, video_prompt: e.target.value })}
                      placeholder="Video prompt (sent to preview generator and Runway)"
                      className="min-h-14 resize-none text-xs bg-muted/30"
                    />
                    <p className="text-[10px] text-muted-foreground">Edits are saved. Use &quot;Generate preview&quot; or &quot;Generate video&quot; to re-render.</p>
                  </div>
                )}
                {!editMode && (m.description || m.video_prompt) && (
                  <div className="space-y-1 border-t border-border pt-2">
                    <p className="text-[10px] font-medium text-muted-foreground">Prompt</p>
                    {m.description && <p className="text-xs text-muted-foreground whitespace-pre-wrap">{m.description}</p>}
                    {m.video_prompt && <p className="text-xs text-muted-foreground whitespace-pre-wrap">{m.video_prompt}</p>}
                  </div>
                )}
                {editMode && cardProposals && onCardProposalChange && (
                  <div className="space-y-1 border-t border-border pt-2">
                    <label className="text-xs font-medium text-muted-foreground block">Proposed changes (prompt or graphic)</label>
                    <Textarea
                      value={cardProposals[id] ?? ""}
                      onChange={(e) => onCardProposalChange(id, e.target.value)}
                      placeholder="Describe changes to the prompt or to the generated preview/video. Used when you regenerate this tab."
                      className="min-h-16 resize-none text-xs bg-background"
                    />
                    {(cardProposals[id] ?? "").trim() && onRegenerateTabWithComment && (
                      !(hasImage || hasVideo) ? (
                        <div className="space-y-1 pt-1">
                          <p className="text-[10px] text-muted-foreground">
                            No preview or video yet — regenerate the concept to apply your changes to the prompt.
                          </p>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="h-7 text-xs gap-1"
                            disabled={isRegenerating}
                            onClick={() => onRegenerateTabWithComment((cardProposals[id] ?? "").trim(), { conceptIndex: i, conceptKind: "motion", conceptId: id })}
                          >
                            <RefreshCw className="h-3 w-3" />
                            Regenerate concept with these changes
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1"
                            disabled={isRegenerating}
                            onClick={() => onRegenerateTabWithComment((cardProposals[id] ?? "").trim(), { conceptIndex: i, conceptKind: "motion", conceptId: id })}
                          >
                            <RefreshCw className="h-3 w-3" />
                            Regenerate prompt
                          </Button>
                          {onConceptRendered && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1"
                              disabled={renderingKey === id || !canRender}
                              onClick={async () => {
                                if (!canRender) return
                                setRenderingKey(id)
                                try {
                                  const res = await fetchRenderConcept(
                                    "motion_preview",
                                    {
                                      name: m.name,
                                      description: m.description,
                                      video_prompt: m.video_prompt,
                                      status: "approved",
                                      revisionInstructions: (cardProposals[id] ?? "").trim(),
                                    },
                                    clientId ? { clientId } : undefined
                                  )
                                  onConceptRendered("motion", i, res)
                                } catch (e) {
                                  onConceptRendered("motion", i, { error: e instanceof Error ? e.message : "Re-render failed" })
                                } finally {
                                  setRenderingKey(null)
                                }
                              }}
                            >
                              {renderingKey === id ? <Loader2 className="h-3 w-3 animate-spin" /> : <ImageIcon className="h-3 w-3" />}
                              Re-render preview with changes
                            </Button>
                          )}
                        </div>
                      )
                    )}
                  </div>
                )}
                {editMode && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
                    {onConceptStatusChange && (
                      <>
                        <Button
                          variant={status === "approved" ? "default" : "outline"}
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => onConceptStatusChange("motion", i, "approved")}
                        >
                          <Check className="h-3 w-3" />
                          Approve
                        </Button>
                        <Button
                          variant={status === "rejected" ? "destructive" : "outline"}
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => onConceptStatusChange("motion", i, "rejected")}
                        >
                          <XCircle className="h-3 w-3" />
                          Reject
                        </Button>
                      </>
                    )}
                    {editMode && onConceptRendered && hasImage && !hasVideo && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1"
                        disabled={renderingKey === `${id}-video` || !canRender}
                        onClick={async () => {
                          if (!canRender || !m.image_url) return
                          setRenderingKey(`${id}-video`)
                          try {
                            const res = await fetchRenderConcept(
                              "motion_video",
                              {
                                name: m.name,
                                description: m.description,
                                video_prompt: m.video_prompt,
                                image_url: m.image_url,
                                status: "approved",
                              },
                              clientId ? { clientId } : undefined
                            )
                            onConceptRendered("motion", i, { ...res, videoUrl: res.url })
                          } catch (e) {
                            onConceptRendered("motion", i, { error: e instanceof Error ? e.message : "Video generation failed", videoUrl: undefined })
                          } finally {
                            setRenderingKey(null)
                          }
                        }}
                      >
                        {renderingKey === `${id}-video` ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Film className="h-3 w-3" />
                        )}
                        {renderingKey === `${id}-video` ? "Generating video…" : "Generate video (Runway)"}
                      </Button>
                    )}
                    {m.video_error && (
                      <p className="text-xs text-destructive font-medium">{m.video_error}</p>
                    )}
                    <Button
                      variant={kept ? "default" : "outline"}
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => onKeepToggle(id)}
                    >
                      <BookmarkCheck className="h-3 w-3" />
                      {kept ? "Kept" : "Keep for campaign"}
                    </Button>
                    {(hasVideo || hasImage) && campaignId && clientId && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1"
                        disabled={createFromConcept.isPending}
                        onClick={() => {
                          createFromConcept.mutate({
                            campaignId,
                            clientId,
                            name: m.name ?? `Motion ${i + 1}`,
                            type: "video",
                            thumbnailUrl: m.image_url ?? m.video_url ?? "",
                          })
                        }}
                      >
                        <Library className="h-3 w-3" />
                        {createFromConcept.isPending ? "Saving…" : "Save to library"}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {(createFromConcept.isSuccess || createFromConcept.data) && (
        <p className="text-xs text-emerald-600">Asset saved to library. You can find it on the Assets page.</p>
      )}
      <Dialog open={!!fullPreview} onOpenChange={(open) => !open && setFullPreview(null)}>
        <DialogContent
          className="max-w-[95vw] max-h-[90vh] w-full p-2 sm:p-4"
          showCloseButton={true}
        >
          <DialogTitle className="sr-only">Full size preview</DialogTitle>
          {fullPreview?.type === "image" && (
            <img
              src={fullPreview.url}
              alt="Full size preview"
              className="max-w-full max-h-[85vh] w-auto h-auto object-contain"
            />
          )}
          {fullPreview?.type === "video" && (
            <video
              src={fullPreview.url}
              controls
              autoPlay
              className="max-w-full max-h-[85vh] w-auto h-auto object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Renders a tab's header + card list with shared props */
function TabSection({
  tab,
  cards,
  emptyMessage,
  isRegenerating,
  runRegenerate,
  hasPayload,
  onApproveAll,
  editMode,
  tabComment,
  onCommentChange,
  cardProposals,
  onCardProposalChange,
  cardWithApproval,
  handleEdit,
  handleApprovalChange,
  campaignStatus,
  handleRequestEdit,
  allowedEditCardId,
}: {
  tab: string
  cards: ContentCard[]
  emptyMessage?: string
  isRegenerating: boolean
  runRegenerate: (agentIds: string[], comment?: string, cardIdsToUnapprove?: string[]) => void
  hasPayload: boolean
  onApproveAll: (ids: string[]) => void
  editMode: boolean
  tabComment: string
  onCommentChange: (v: string) => void
  cardProposals: Record<string, string>
  onCardProposalChange: (id: string, value: string) => void
  cardWithApproval: (card: ContentCard) => ContentCard
  handleEdit: (id: string, content: string) => void
  handleApprovalChange: (id: string, approved: boolean) => void
  campaignStatus?: string
  handleRequestEdit: (cardId: string) => void
  allowedEditCardId: string | null
}) {
  useEffect(() => {
    // Build a structured reviewer comment for this tab from per-card proposed changes.
    const feedbackItems = cards
      .map((card) => {
        const note = cardProposals[card.id]
        if (!note || !note.trim()) return null
        return { id: card.id, title: card.title, note: note.trim() }
      })
      .filter((x): x is { id: string; title: string; note: string } => Boolean(x))

    const summary = feedbackItems.length
      ? `Proposed changes for tab "${tab}":\n` +
        feedbackItems
          .map((item) => `- ${item.title} [${item.id}]:\n${item.note}`)
          .join("\n\n")
      : ""

    // Avoid infinite update loops: only propagate when the derived summary actually changes.
    if (summary !== tabComment) {
      onCommentChange(summary)
    }
  }, [cards, cardProposals, tab, onCommentChange])

  return (
    <>
      <TabRegenerateHeader
        tab={tab}
        agentIdsForTab={AGENT_TAB_IDS.includes(tab as AgentId) ? [tab] : (TAB_TO_AGENTS[tab] ?? [])}
        isRegenerating={isRegenerating}
        onRegenerate={runRegenerate}
        hasPayload={hasPayload}
        cardIds={cards.filter((c) => !isCardNotApplicable(c.content)).map((c) => c.id)}
        onApproveAll={onApproveAll}
        editable={editMode}
        comment={tabComment}
      />
      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-1 mt-4">
        {cards.length > 0 ? cards.map((card) => (
          <ContentCardComponent
            key={card.id}
            card={cardWithApproval(card)}
            onApprovalChange={handleApprovalChange}
            editable={editMode}
            campaignStatus={campaignStatus}
            onRequestEdit={handleRequestEdit}
            allowedEditCardId={allowedEditCardId}
            proposal={cardProposals[card.id]}
            onProposalChange={onCardProposalChange}
          />
        )) : emptyMessage ? (
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        ) : null}
      </div>
    </>
  )
}

// ─── Main component ──────────────────────────────────────────────────────────

const TAB_LABELS: Record<string, string> = {
  strategy: "Strategy",
  copy: "Ad Copy",
  visuals: "Visual Concepts",
  motion: "Motion",
  variations: "Variations",
  media: "Media Plan",
  seo: "SEO",
  performance: "Performance",
}

export function AIWorkspace({
  draft: initialDraft,
  savePayload,
  campaignId,
  editPayload,
  editMode = true,
  onDraftChange,
  campaignStatus,
  jobType,
  usedAgentIds,
}: AIWorkspaceProps) {
  const useNineTabs = usedAgentIds && usedAgentIds.length > 0
  const visibleTabIds: string[] = useNineTabs
    ? [...AGENT_TAB_IDS]
    : jobType
      ? [...JOB_TYPE_FLOW[jobType].tabs]
      : [...ALL_TAB_IDS]
  const defaultTab = useNineTabs
    ? (usedAgentIds[0] ?? AGENT_TAB_IDS[0])
    : (visibleTabIds[0] ?? "strategy")
  const agentsToRegenerateAll = useNineTabs ? usedAgentIds : [...ALL_AGENT_IDS]
  const { createMutation, updateMutation, saveError, setSaveError, isSaving } = useCampaignMutations({
    campaignId,
    clientId: (editPayload ?? savePayload)?.clientId,
  })
  const [regenError, setRegenError] = useState<string | null>(null)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [localDraft, setLocalDraft] = useState<CampaignDraft | null>(initialDraft ?? null)
  const [approvedCardIds, setApprovedCardIds] = useState<Set<string>>(() => new Set())
  const [showEditConfirm, setShowEditConfirm] = useState(false)
  const [pendingEditCardId, setPendingEditCardId] = useState<string | null>(null)
  const [allowedEditCardId, setAllowedEditCardId] = useState<string | null>(null)
  const [tabComments, setTabComments] = useState<Record<string, string>>({})
  const [cardProposals, setCardProposals] = useState<Record<string, string>>({})
  const [additionalUploadedAssets, setAdditionalUploadedAssets] = useState<{ name: string; dataUrl: string; context: string }[]>([])
  const [lastRunUsage, setLastRunUsage] = useState<{
    byAgent: Array<{ agentId: string; inputTokens: number; outputTokens: number; totalTokens: number; estimatedCostUsd?: number }>
    totalTokens: number
    totalEstimatedCostUsd: number
  } | null>(null)
  const [failedAgentId, setFailedAgentId] = useState<string | null>(null)
  const [showUsageDetail, setShowUsageDetail] = useState(false)
  const [keptConceptIds, setKeptConceptIds] = useState<Set<string>>(() => {
    const raw = (initialDraft?.creatives as Record<string, unknown>)?._keptForCampaign
    const arr = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : []
    return new Set(arr)
  })
  const hasSyncedKeptFromDraftRef = useRef(false)

  const draft = localDraft ?? initialDraft ?? null
  const payload = editPayload ?? savePayload
  const isLaunchedStatus = campaignStatus === "active" || campaignStatus === "scheduled"

  useEffect(() => {
    const c = draft?.creatives as Record<string, unknown> | undefined
    const kept = c?._keptForCampaign
    if (hasSyncedKeptFromDraftRef.current || !Array.isArray(kept) || kept.length === 0) return
    setKeptConceptIds(new Set(kept.filter((x): x is string => typeof x === "string")))
    hasSyncedKeptFromDraftRef.current = true
  }, [draft?.creatives])

  // Sync proposed changes into tab comments for Visuals/Motion so Regenerate sends feedback
  useEffect(() => {
    const creatives = draft?.creatives as Record<string, unknown> | undefined
    const visual = (creatives?.visual_concepts ?? []) as Array<{ name?: string }>
    const motion = (creatives?.motion_concepts ?? []) as Array<{ name?: string }>
    const visualItems = visual.map((c, i) => ({ id: `v${i + 1}`, title: c.name ?? `Visual ${i + 1}` }))
    const motionItems = motion.map((c, i) => ({ id: `m${i + 1}`, title: c.name ?? `Motion ${i + 1}` }))
    const buildSummary = (tab: string, items: { id: string; title: string }[]) => {
      const feedbackItems = items
        .map((item) => ({ ...item, note: (cardProposals[item.id] ?? "").trim() }))
        .filter((x) => x.note)
      return feedbackItems.length
        ? `Proposed changes for tab "${tab}":\n` + feedbackItems.map((item) => `- ${item.title} [${item.id}]:\n${item.note}`).join("\n\n")
        : ""
    }
    setTabComments((prev) => ({
      ...prev,
      visuals: buildSummary("visuals", visualItems),
      motion: buildSummary("motion", motionItems),
      graphic_designer: buildSummary("graphic_designer", visualItems),
      motion_designer: buildSummary("motion_designer", motionItems),
    }))
  }, [draft?.creatives, cardProposals])

  const setTabComment = (tab: string, value: string) => {
    setTabComments((prev) => ({ ...prev, [tab]: value }))
  }

  const setCardProposal = (cardId: string, value: string) => {
    setCardProposals((prev) => ({ ...prev, [cardId]: value }))
  }

  const jobsWithAgents = useMemo(() => {
    if (!payload?.intake || typeof payload.intake !== "object") return []
    return getCampaignJobsWithAgents(payload.intake as Record<string, unknown>)
  }, [payload?.intake])

  const uploadedAssetsFromBriefCount = useMemo(() => {
    if (!payload?.intake || typeof payload.intake !== "object") return 0
    const i = payload.intake as Record<string, unknown>
    const campaign = i.campaign as Record<string, unknown> | undefined
    const list = (campaign?.uploadedAssets ?? i.uploadedAssets) as unknown[] | undefined
    return Array.isArray(list) ? list.length : 0
  }, [payload?.intake])

  const campaignModeLabel = useMemo(() => {
    if (!payload?.intake || typeof payload.intake !== "object") return null
    const i = payload.intake as Record<string, unknown>
    const mode = (i.campaign as Record<string, unknown> | undefined)?.campaignMode ?? i.campaignMode
    if (mode === "launch_plan") return "Launch plan (strategy, timeline, budget)"
    if (mode === "content_only") return "Content only"
    return null
  }, [payload?.intake])

  const objectiveOutputs = useMemo(() => {
    if (!payload?.intake || typeof payload.intake !== "object") return null
    const i = payload.intake as Record<string, unknown>
    const campaign = i.campaign as Record<string, unknown> | undefined
    const raw = (campaign?.objective ?? i.objective) as string | undefined
    if (!raw) return null
    const obj = OBJECTIVES.find((o) => o.value === raw)
    const value = (obj?.value ?? raw) as keyof typeof OBJECTIVE_OUTPUT_GUIDELINES
    const guidelines = OBJECTIVE_OUTPUT_GUIDELINES[value]
    if (!guidelines?.typicalOutputs?.length) return null
    return { label: obj?.label ?? raw, outputs: guidelines.typicalOutputs }
  }, [payload?.intake])

  const intakeSummary = useMemo(() => {
    if (!payload?.intake || typeof payload.intake !== "object") return undefined
    const i = payload.intake as Record<string, unknown>
    const campaign = i.campaign as Record<string, unknown> | undefined
    const c = campaign ?? i
    const brand = i.brand as { name?: string } | undefined
    const audienceVal = i.audience
    const audienceStr = typeof audienceVal === "string"
      ? audienceVal
      : (audienceVal as { primarySegment?: string } | undefined)?.primarySegment
    return {
      brandName: (payload?.brandName ?? c?.name ?? brand?.name) as string | undefined,
      objective: (c?.objective ?? i.objective) as string | undefined,
      audience: (c?.audience ?? audienceStr ?? audienceVal) as string | undefined,
      offer: (c?.offer ?? i.offer) as string | undefined,
    }
  }, [payload?.intake, payload?.brandName])

  const allCardIds = useMemo(() => {
    const d = localDraft ?? initialDraft ?? null
    if (!d) return []
    return collectAllCardIds(d)
  }, [localDraft, initialDraft])

  useEffect(() => {
    if (isLaunchedStatus && allCardIds.length > 0) {
      setApprovedCardIds((prev) => {
        const next = new Set(prev)
        allCardIds.forEach((id) => next.add(id))
        return next
      })
    }
  }, [isLaunchedStatus, allCardIds])

  useEffect(() => {
    if (allowedEditCardId) {
      const t = setTimeout(() => setAllowedEditCardId(null), 50)
      return () => clearTimeout(t)
    }
  }, [allowedEditCardId])

  const handleRequestEdit = (cardId: string) => {
    setPendingEditCardId(cardId)
    setShowEditConfirm(true)
  }

  const handleEditConfirmProceed = () => {
    if (pendingEditCardId) {
      setAllowedEditCardId(pendingEditCardId)
      setPendingEditCardId(null)
      setShowEditConfirm(false)
    }
  }

  const handleApprovalChange = (cardId: string, approved: boolean) => {
    setApprovedCardIds((prev) => {
      const next = new Set(prev)
      if (approved) next.add(cardId)
      else next.delete(cardId)
      return next
    })
  }

  const handleKeepConceptToggle = (id: string) => {
    setKeptConceptIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleConceptRendered = (
    kind: "visual" | "motion",
    index: number,
    result: { url?: string; error?: string; promptOnly?: boolean; videoUrl?: string }
  ) => {
    if (!draft?.creatives) return
    const creatives = draft.creatives as Record<string, unknown>
    const visual_concepts = Array.isArray(creatives.visual_concepts) ? [...creatives.visual_concepts] : []
    const motion_concepts = Array.isArray(creatives.motion_concepts) ? [...creatives.motion_concepts] : []
    const message = result.error ?? (result.promptOnly ? "Image unavailable; prompt shown." : undefined)
    if (kind === "visual" && visual_concepts[index]) {
      const c = visual_concepts[index] as Record<string, unknown>
      visual_concepts[index] = {
        ...c,
        image_url: result.url,
        image_error: message,
        ...(result.url ? { status: "rendered" as const } : {}),
      }
    } else if (kind === "motion" && motion_concepts[index]) {
      const c = motion_concepts[index] as Record<string, unknown>
      const isVideo = result.videoUrl !== undefined
      motion_concepts[index] = {
        ...c,
        ...(isVideo
          ? { video_url: result.videoUrl ?? result.url, video_error: message }
          : { image_url: result.url, image_error: message }),
        ...(result.url && !isVideo ? { status: "rendered" as const } : {}),
      }
    }
    const nextDraft: CampaignDraft = {
      ...draft,
      creatives: { ...creatives, visual_concepts, motion_concepts },
    }
    setLocalDraft(nextDraft)
    onDraftChange?.(nextDraft)
  }

  const handleConceptStatusChange = (
    kind: "visual" | "motion",
    index: number,
    status: "approved" | "rejected"
  ) => {
    if (!draft?.creatives) return
    const creatives = draft.creatives as Record<string, unknown>
    const visual_concepts = Array.isArray(creatives.visual_concepts) ? [...creatives.visual_concepts] : []
    const motion_concepts = Array.isArray(creatives.motion_concepts) ? [...creatives.motion_concepts] : []
    if (kind === "visual" && visual_concepts[index]) {
      const c = visual_concepts[index] as Record<string, unknown>
      visual_concepts[index] = { ...c, status }
    } else if (kind === "motion" && motion_concepts[index]) {
      const c = motion_concepts[index] as Record<string, unknown>
      motion_concepts[index] = { ...c, status }
    }
    const nextDraft: CampaignDraft = {
      ...draft,
      creatives: { ...creatives, visual_concepts, motion_concepts },
    }
    setLocalDraft(nextDraft)
    onDraftChange?.(nextDraft)
  }

  const handleConceptPromptChange = (
    kind: "visual" | "motion",
    index: number,
    payload: { description?: string; image_prompt?: string; video_prompt?: string }
  ) => {
    if (!draft?.creatives) return
    const creatives = draft.creatives as Record<string, unknown>
    const visual_concepts = Array.isArray(creatives.visual_concepts) ? [...creatives.visual_concepts] : []
    const motion_concepts = Array.isArray(creatives.motion_concepts) ? [...creatives.motion_concepts] : []
    if (kind === "visual" && visual_concepts[index]) {
      const c = visual_concepts[index] as Record<string, unknown>
      visual_concepts[index] = { ...c, ...payload }
    } else if (kind === "motion" && motion_concepts[index]) {
      const c = motion_concepts[index] as Record<string, unknown>
      motion_concepts[index] = { ...c, ...payload }
    }
    const nextDraft: CampaignDraft = {
      ...draft,
      creatives: { ...creatives, visual_concepts, motion_concepts },
    }
    setLocalDraft(nextDraft)
    onDraftChange?.(nextDraft)
  }

  const handleApproveAll = (cardIds: string[]) => {
    setApprovedCardIds((prev) => new Set([...prev, ...cardIds]))
  }

  const cardWithApproval = (card: ContentCard) => ({
    ...card,
    status: (approvedCardIds.has(card.id) ? "approved" : card.status) as "draft" | "approved",
  })

  const handleEdit = (_id: string, _content: string) => {
    onDraftChange?.(draft!)
  }

  const handleSave = (reviewOverride?: Record<string, unknown>) => {
    if (!draft?.strategy || !draft?.copy || !payload) return
    const planBlob = draft.plan ?? draft.strategy
    const name = (planBlob.campaign_name as string) || payload.brandName || "Untitled Campaign"
    const strategyData = {
      _strategist: draft.strategy,
      _plan: draft.plan ?? (planBlob.campaign_name ? planBlob : undefined),
      mediaPlan: draft.mediaPlan,
      seo: draft.seo,
      performance: draft.performance,
    } as Record<string, unknown>
    const reviewToSave = reviewOverride ?? draft.review
    const creativesToSave = {
      ...draft.creatives,
      _keptForCampaign: Array.from(keptConceptIds),
    } as Record<string, unknown>

    if (campaignId) {
      updateMutation.mutate({
        id: campaignId, name, intake: payload.intake, strategy: strategyData,
        copy: draft.copy, creatives: creativesToSave, review: reviewToSave,
      })
    } else {
      createMutation.mutate({
        clientId: payload.clientId, name, intake: payload.intake, platforms: payload.channels,
        budget: payload.budget, strategy: strategyData, copy: draft.copy,
        creatives: creativesToSave, review: reviewToSave,
      })
    }
  }

  const [showTokenWarning, setShowTokenWarning] = useState(false)
  const [pendingRunArgs, setPendingRunArgs] = useState<{
    agentIds: string[]
    reviewerComment?: string
    cardIdsToUnapprove?: string[]
    options?: { conceptIndex?: number; conceptKind?: "visual" | "motion"; conceptIdsWithFeedback?: string[] }
  } | null>(null)

  const runRegenerateInternal = async (
    agentIds: string[],
    reviewerComment?: string,
    cardIdsToUnapprove?: string[],
    options?: { conceptIndex?: number; conceptKind?: "visual" | "motion"; conceptIdsWithFeedback?: string[] }
  ) => {
    if (!payload || agentIds.length === 0) {
      if (!payload) setRegenError("No campaign data. Save the campaign or run Generate first.")
      else if (agentIds.length === 0) setRegenError("No agent selected for this tab.")
      return
    }
    setIsRegenerating(true)
    setRegenError(null)
    setFailedAgentId(null)
    try {
      const intake = normalizeIntakeForApi(payload.intake as Record<string, unknown>, { channels: payload.channels })
      const isScopedRegen = typeof options?.conceptIndex === "number" && options?.conceptKind
      const body: Record<string, unknown> = {
        ...intake,
        agentIds,
        campaignId: campaignId ?? undefined,
        priorOutputs: draft
          ? isScopedRegen
            ? { plan: draft.plan, copy: draft.copy, creatives: draft.creatives }
            : {
                strategy: draft.strategy,
                plan: draft.plan,
                copy: draft.copy,
                creatives: draft.creatives,
                review: draft.review,
                mediaPlan: draft.mediaPlan,
                seo: draft.seo,
                performance: draft.performance,
              }
          : undefined,
      }
      type UploadAsset = { name: string; dataUrl?: string; context?: string; description?: string; usage?: string; category?: string; scope?: string }
      let uploads: UploadAsset[] = (intake as { uploadedAssets?: UploadAsset[] }).uploadedAssets ?? []
      uploads = [...uploads, ...additionalUploadedAssets.map((a) => ({ name: a.name, dataUrl: a.dataUrl, context: a.context }))]
      if (isScopedRegen && uploads.length > 0) {
        body.uploadedAssets = uploads.map((f) => ({
          name: f.name,
          dataUrl: f.dataUrl ?? "",
          context: f.context ?? "",
          description: f.description,
          usage: f.usage,
          category: f.category,
          scope: f.scope,
        }))
      } else {
        body.uploadedAssets = uploads
      }
      if (payload.reusedAssets) body.reusedAssets = payload.reusedAssets
      if (reviewerComment) {
        body.additionalContext = [(intake.additionalContext ?? ""), `\n\nReviewer feedback: ${reviewerComment}`].filter(Boolean).join("")
      }
      if (typeof options?.conceptIndex === "number" && options?.conceptKind) {
        body.regenerateConceptIndex = options.conceptIndex
        body.regenerateConceptKind = options.conceptKind
      }

      const data = await fetchAgentsPipeline(body)
      const usage = (data as { usage?: Record<string, unknown> }).usage
      if (usage && typeof usage === "object" && "totalTokens" in usage) {
        setLastRunUsage(usage as NonNullable<typeof lastRunUsage>)
      }
      const next = parseDraftFromApiResponse(data, draft)
      if (next.creatives === undefined || next.creatives === null) {
        next.creatives = (data.creatives != null ? data.creatives : draft?.creatives) as Record<string, unknown> ?? {}
      }
      setLocalDraft(next)
      onDraftChange?.(next)
      // Clear proposed changes for this tab's cards (and any concept-specific feedback) so UI resets after success.
      const idsToClear = [
        ...new Set([...(options?.conceptIdsWithFeedback ?? []), ...(cardIdsToUnapprove ?? [])]),
      ]
      if (idsToClear.length > 0) {
        setTimeout(() => {
          setCardProposals((prev) => {
            const nextProposals = { ...prev }
            idsToClear.forEach((id) => delete nextProposals[id])
            return nextProposals
          })
        }, 0)
      }
      if (cardIdsToUnapprove?.length) {
        setApprovedCardIds((prev) => {
          const nextSet = new Set(prev)
          cardIdsToUnapprove.forEach((id) => nextSet.delete(id))
          return nextSet
        })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Regeneration failed"
      setRegenError(message)
      const withAgent = err as Error & { failedAgentId?: string }
      setFailedAgentId(withAgent.failedAgentId ?? null)
    } finally {
      setIsRegenerating(false)
    }
  }

  /** Guarded entrypoint for regenerations that warns when uploaded assets are included (higher token usage). */
  const runRegenerate = async (
    agentIds: string[],
    reviewerComment?: string,
    cardIdsToUnapprove?: string[],
    options?: { conceptIndex?: number; conceptKind?: "visual" | "motion"; conceptIdsWithFeedback?: string[] }
  ) => {
    if (!payload || agentIds.length === 0) {
      if (!payload) setRegenError("No campaign data. Save the campaign or run Generate first.")
      else if (agentIds.length === 0) setRegenError("No agent selected for this tab.")
      return
    }

    const hasUploadedFromIntake =
      Array.isArray((payload.intake as any)?.campaign?.uploadedAssets) &&
      (payload.intake as any).campaign.uploadedAssets.length > 0
    const hasUploadedTopLevel =
      Array.isArray((payload.intake as any)?.uploadedAssets) &&
      (payload.intake as any).uploadedAssets.length > 0
    const hasExtraUploads = additionalUploadedAssets.length > 0
    const runIncludesVisualOrMotion = agentIds.some(
      (id) => id === "graphic_designer" || id === "motion_designer"
    )
    const shouldWarn =
      (hasUploadedFromIntake || hasUploadedTopLevel || hasExtraUploads) &&
      runIncludesVisualOrMotion

    if (shouldWarn && !showTokenWarning && !pendingRunArgs) {
      setPendingRunArgs({ agentIds, reviewerComment, cardIdsToUnapprove, options })
      setShowTokenWarning(true)
      return
    }

    await runRegenerateInternal(agentIds, reviewerComment, cardIdsToUnapprove, options)
  }

  /** Run full pipeline (no agentIds) to generate all content from scratch. Used for auto-generate on first open. */
  const runFullPipeline = async () => {
    if (!payload) return
    setIsRegenerating(true)
    setRegenError(null)
    setFailedAgentId(null)
    try {
      const intake = normalizeIntakeForApi(payload.intake as Record<string, unknown>, { channels: payload.channels })
      const body: Record<string, unknown> = { ...intake, campaignId: campaignId ?? undefined }
      const baseUploads = (intake as { uploadedAssets?: { name: string; dataUrl: string; context: string }[] }).uploadedAssets ?? []
      body.uploadedAssets = [...baseUploads, ...additionalUploadedAssets]
      if (payload.reusedAssets) body.reusedAssets = payload.reusedAssets
      const data = await fetchAgentsPipeline(body)
      const usage = (data as { usage?: Record<string, unknown> }).usage
      if (usage && typeof usage === "object" && "totalTokens" in usage) {
        setLastRunUsage(usage as NonNullable<typeof lastRunUsage>)
      }
      const next = parseDraftFromApiResponse(data, draft)
      setLocalDraft(next)
      onDraftChange?.(next)
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : "Auto-generation failed")
      const withAgent = err as Error & { failedAgentId?: string }
      setFailedAgentId(withAgent.failedAgentId ?? null)
    } finally {
      setIsRegenerating(false)
    }
  }

  const autoRunDoneRef = useRef(false)
  useEffect(() => {
    if (autoRunDoneRef.current || !payload || !campaignId) return
    if (!draftHasNoContent(draft)) return
    autoRunDoneRef.current = true
    runFullPipeline()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when opening workspace with empty draft
  }, [payload, campaignId, draft])

  const { strategyCards, adCopyCards, visualCards, motionCards, variationCards, mediaPlanCards, seoCards, performanceCards } = useMemo(() => {
    if (draft?.strategy && draft?.copy) {
      const planBlob = (draft.plan ?? draft.strategy) as Record<string, unknown>
      return {
        strategyCards: draftToStrategyCards(planBlob),
        adCopyCards: draftToCopyCards(draft.copy),
        visualCards: draftToVisualCards(draft.creatives ?? {}).filter((c) => c.id.startsWith("v")),
        motionCards: draftToVisualCards(draft.creatives ?? {}).filter((c) => c.id.startsWith("m")),
        variationCards: draftToVariationCards(planBlob),
        mediaPlanCards: draftToMediaPlanCards(draft.mediaPlan),
        seoCards: draftToSeoCards(draft.seo),
        performanceCards: draftToPerformanceCards(draft.performance),
      }
    }
    return {
      strategyCards: DEFAULT_STRATEGY, adCopyCards: DEFAULT_COPY, visualCards: DEFAULT_VISUALS.filter((c) => c.id.startsWith("v")),
      motionCards: [] as ContentCard[], variationCards: DEFAULT_VARIATIONS, mediaPlanCards: [] as ContentCard[],
      seoCards: [] as ContentCard[], performanceCards: [] as ContentCard[],
    }
  }, [draft])

  const review = draft?.review
  const isApproved = isLaunchedStatus || review?.approved

  const tabSectionProps = {
    isRegenerating, runRegenerate, hasPayload: !!payload, onApproveAll: handleApproveAll,
    editMode, cardWithApproval, handleEdit, handleApprovalChange, campaignStatus,
    handleRequestEdit, allowedEditCardId,
  }

  return (
    <div className="rounded-xl border border-border bg-card">
      <AlertDialog
        open={showTokenWarning}
        onOpenChange={(open) => {
          setShowTokenWarning(open)
          if (!open) setPendingRunArgs(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Run with uploaded assets?</AlertDialogTitle>
            <AlertDialogDescription>
              This run will include uploaded reference files and may use significantly more AI tokens than text-only runs.
              Uploaded assets are summarized into text descriptions so the AI can apply them to your visuals and motion concepts.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setPendingRunArgs(null)
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                const args = pendingRunArgs
                setShowTokenWarning(false)
                setPendingRunArgs(null)
                if (args) {
                  await runRegenerateInternal(
                    args.agentIds,
                    args.reviewerComment,
                    args.cardIdsToUnapprove,
                    args.options
                  )
                }
              }}
            >
              Continue anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={showEditConfirm}
        onOpenChange={(open) => { setShowEditConfirm(open); if (!open) setPendingEditCardId(null) }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Edit active campaign</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to edit an active campaign. Changes may affect live content. Do you want to proceed?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingEditCardId(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleEditConfirmProceed}>Proceed</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-card-foreground">AI Generation Workspace</h2>
            <p className="text-xs text-muted-foreground">Review, edit, and approve generated content</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(review || isLaunchedStatus) && (
            <>
              <Badge
                variant="outline"
                className={`text-xs gap-1 ${isApproved ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : "bg-amber-500/10 text-amber-600 border-amber-500/20"}`}
              >
                {isApproved ? <ShieldCheck className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
                {isApproved ? "Brand approved" : "Review needed"}
              </Badge>
              {!isApproved && (campaignId && editPayload || savePayload) && (
                <Button
                  variant="ghost" size="sm"
                  className="h-7 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10"
                  disabled={isSaving}
                  onClick={() => {
                    const nextReview = { ...(review ?? {}), approved: true }
                    setLocalDraft((prev) => (prev ? { ...prev, review: nextReview } : null))
                    if (campaignId && editPayload) {
                      updateMutation.mutate({ id: campaignId, review: nextReview })
                    }
                  }}
                >
                  Mark as approved
                </Button>
              )}
            </>
          )}
          <Button
            variant="outline" size="sm" className="gap-1.5 text-xs"
            disabled={isRegenerating || !payload}
            onClick={() => {
              const allFeedback = Object.values(tabComments).filter(Boolean).join("\n")
              runRegenerate([...agentsToRegenerateAll], allFeedback || undefined)
            }}
          >
            {isRegenerating ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Regenerate All
          </Button>
          {regenError && <span className="text-xs text-destructive">{regenError}</span>}
          {(savePayload || (campaignId && editPayload)) && (
            <>
              <Button
                size="sm" className="gap-1.5 text-xs"
                onClick={() => { setSaveError(null); handleSave() }}
                disabled={isSaving}
              >
                {isSaving ? (
                  <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> Saving...</>
                ) : (
                  <><Save className="h-3.5 w-3.5" /> Save Campaign</>
                )}
              </Button>
              {saveError && <span className="text-xs text-destructive">{saveError}</span>}
            </>
          )}
          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
            <Download className="h-3.5 w-3.5" />
            Export Campaign
          </Button>
        </div>
      </div>

      {/* Failure notification: one agent failed — offer Retry */}
      {failedAgentId && (
        <div className="border-b border-destructive/30 bg-destructive/5 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-destructive">
              Agent failed: {AGENT_DISPLAY_NAMES[failedAgentId as keyof typeof AGENT_DISPLAY_NAMES] ?? failedAgentId}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">{regenError}</p>
            <p className="text-xs text-muted-foreground mt-1">You can retry the same run below.</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="border-destructive/50 text-destructive hover:bg-destructive/10 shrink-0"
            disabled={isRegenerating || !payload}
            onClick={() => {
              setFailedAgentId(null)
              setRegenError(null)
              const allFeedback = Object.values(tabComments).filter(Boolean).join("\n")
              runRegenerate([...agentsToRegenerateAll], allFeedback || undefined)
            }}
          >
            {isRegenerating ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Retry
          </Button>
        </div>
      )}

      {/* Token usage & cost after last successful run */}
      {lastRunUsage && !failedAgentId && (
        <div className="border-b border-border px-5 py-3 bg-muted/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Last run:</span>{" "}
              {lastRunUsage.totalTokens.toLocaleString()} tokens
              {lastRunUsage.totalEstimatedCostUsd != null && lastRunUsage.totalEstimatedCostUsd > 0 && (
                <> · Est. cost ${lastRunUsage.totalEstimatedCostUsd.toFixed(4)}</>
              )}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-muted-foreground"
              onClick={() => setShowUsageDetail((v) => !v)}
            >
              {showUsageDetail ? "Hide details" : "Show by agent"}
            </Button>
          </div>
          {showUsageDetail && lastRunUsage.byAgent?.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {lastRunUsage.byAgent.map((a) => (
                <li key={a.agentId} className="flex justify-between gap-4">
                  <span>{AGENT_DISPLAY_NAMES[a.agentId as keyof typeof AGENT_DISPLAY_NAMES] ?? a.agentId}:</span>
                  <span>{a.totalTokens.toLocaleString()} tokens{a.estimatedCostUsd != null && a.estimatedCostUsd > 0 ? ` · $${a.estimatedCostUsd.toFixed(4)}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Jobs & agents summary (when campaign has job-based intake) */}
      {(jobsWithAgents.length > 0 || campaignModeLabel || objectiveOutputs) && (
        <div className="border-b border-border px-5 py-4 bg-muted/30">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Job types & supporting agents
          </h3>
          {(campaignModeLabel || objectiveOutputs) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm mb-3">
              {campaignModeLabel && (
                <span className="text-muted-foreground">
                  <span className="font-medium text-foreground">Mode:</span> {campaignModeLabel}
                </span>
              )}
              {objectiveOutputs && (
                <span className="text-muted-foreground">
                  <span className="font-medium text-foreground">Objective:</span> {objectiveOutputs.label}
                  {objectiveOutputs.outputs.length > 0 && (
                    <span className="ml-1">→ {objectiveOutputs.outputs.slice(0, 3).join(", ")}{objectiveOutputs.outputs.length > 3 ? "…" : ""}</span>
                  )}
                </span>
              )}
            </div>
          )}
          {jobsWithAgents.length > 0 && (
            <div className="flex flex-col gap-2">
              {jobsWithAgents.map(({ jobType, jobLabel, agents }, i) => (
                <div key={`${jobType}-${i}`} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium text-foreground">{jobLabel}</span>
                  <span className="text-muted-foreground">→</span>
                  <div className="flex flex-wrap gap-1.5">
                    {agents.map((agentId) => (
                      <Badge key={agentId} variant="secondary" className="text-xs font-normal">
                        {AGENT_DISPLAY_NAMES[agentId]}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            Only the agents above run for this campaign. Performance Analyst is used for analytics/optimization jobs, not content creation.
          </p>
        </div>
      )}

      {/* Tabs: 9 agent tabs when usedAgentIds provided, else 7 composite tabs */}
      <Tabs defaultValue={defaultTab} className="p-0">
        <div className="border-b border-border px-5">
          <TabsList className="h-10 bg-transparent p-0 rounded-none">
            {visibleTabIds.map((value) => {
              const isUsed = !useNineTabs || (usedAgentIds && usedAgentIds.includes(value as AgentId))
              const label = useNineTabs ? (AGENT_TAB_LABELS[value as AgentId] ?? value) : (TAB_LABELS[value] ?? value)
              return (
                <TabsTrigger
                  key={value}
                  value={value}
                  disabled={!isUsed}
                  className={cn(
                    TAB_TRIGGER_CLASS,
                    !isUsed && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {label}
                </TabsTrigger>
              )
            })}
          </TabsList>
        </div>

        {useNineTabs ? (
          AGENT_TAB_IDS.map((agentId) => {
            const cards = getCardsForAgent(draft, agentId, intakeSummary)
            const isUsed = usedAgentIds && usedAgentIds.includes(agentId)
            const isVisualsTab = agentId === "graphic_designer" || agentId === "motion_designer"
            return (
              <TabsContent key={agentId} value={agentId} className="p-5">
                {!isUsed ? (
                  <p className="text-sm text-muted-foreground">This agent was not used in this campaign.</p>
                ) : (
                  <>
                    {isVisualsTab ? (
                      <>
                        <TabRegenerateHeader
                          tab={agentId}
                          agentIdsForTab={[agentId]}
                          isRegenerating={isRegenerating}
                          onRegenerate={runRegenerate}
                          hasPayload={!!payload}
                          cardIds={cards.map((card: ContentCard) => card.id)}
                          onApproveAll={handleApproveAll}
                          editable={editMode}
                          comment={tabComments[agentId] ?? ""}
                        />
                        <div className="mt-3">
                          <ExtraAssetsUpload
                            assets={additionalUploadedAssets}
                            onAdd={(item) => setAdditionalUploadedAssets((prev) => [...prev, item])}
                            onRemove={(i) => setAdditionalUploadedAssets((prev) => prev.filter((_, idx) => idx !== i))}
                            disabled={isRegenerating}
                          />
                        </div>
                        <div className="mt-4">
                          <VisualConceptsBlock
                            creatives={draft?.creatives ?? {}}
                            campaignId={campaignId}
                            clientId={payload?.clientId}
                            keptConceptIds={keptConceptIds}
                            onKeepToggle={handleKeepConceptToggle}
                            onConceptRendered={handleConceptRendered}
                            onConceptStatusChange={handleConceptStatusChange}
                            onConceptPromptChange={handleConceptPromptChange}
                            editMode={editMode}
                            mode={agentId === "graphic_designer" ? "visual" : "motion"}
                            cardProposals={cardProposals}
                            onCardProposalChange={setCardProposal}
                            onRegenerateTabWithComment={(comment, opts) => runRegenerate([agentId], comment, undefined, opts ? { conceptIndex: opts.conceptIndex, conceptKind: opts.conceptKind, conceptIdsWithFeedback: [opts.conceptId] } : undefined)}
                            isRegenerating={isRegenerating}
                            uploadedAssetsFromBriefCount={agentId === "graphic_designer" ? uploadedAssetsFromBriefCount : undefined}
                          />
                        </div>
                      </>
                    ) : (
                      <TabSection
                        tab={agentId}
                        cards={cards}
                        emptyMessage="Generate to see content from this agent."
                        {...tabSectionProps}
                        tabComment={tabComments[agentId] ?? ""}
                        onCommentChange={(v) => setTabComment(agentId, v)}
                        cardProposals={cardProposals}
                        onCardProposalChange={setCardProposal}
                      />
                    )}
                  </>
                )}
              </TabsContent>
            )
          })
        ) : (
          ([
            { value: "strategy", cards: strategyCards, emptyMessage: undefined, conceptsOnly: undefined, conceptsMode: undefined },
            { value: "copy", cards: adCopyCards, emptyMessage: undefined, conceptsOnly: undefined, conceptsMode: undefined },
            { value: "visuals", cards: visualCards, emptyMessage: undefined, conceptsOnly: true as const, conceptsMode: "visual" as const },
            { value: "motion", cards: motionCards, emptyMessage: undefined, conceptsOnly: true as const, conceptsMode: "motion" as const },
            { value: "variations", cards: variationCards, emptyMessage: undefined, conceptsOnly: undefined, conceptsMode: undefined },
            { value: "media", cards: mediaPlanCards, emptyMessage: "Media plan will appear here after generation.", conceptsOnly: undefined, conceptsMode: undefined },
            { value: "seo", cards: seoCards, emptyMessage: "SEO copy will appear here after generation.", conceptsOnly: undefined, conceptsMode: undefined },
            { value: "performance", cards: performanceCards, emptyMessage: "Performance forecast will appear here after generation.", conceptsOnly: undefined, conceptsMode: undefined },
          ] as const)
            .filter(({ value }) => visibleTabIds.includes(value))
            .map(({ value, cards, emptyMessage, conceptsOnly, conceptsMode }) => (
              <TabsContent key={value} value={value} className="p-5">
                {conceptsOnly && conceptsMode ? (
                  <>
                    <TabRegenerateHeader
                      tab={value}
                      agentIdsForTab={TAB_TO_AGENTS[value]?.length ? [TAB_TO_AGENTS[value][0]] : []}
                      isRegenerating={isRegenerating}
                      onRegenerate={runRegenerate}
                      hasPayload={!!payload}
                      cardIds={cards.map((card: ContentCard) => card.id)}
                      onApproveAll={handleApproveAll}
                      editable={editMode}
                      comment={tabComments[value] ?? ""}
                    />
                    <div className="mt-3">
                      <ExtraAssetsUpload
                        assets={additionalUploadedAssets}
                        onAdd={(item) => setAdditionalUploadedAssets((prev) => [...prev, item])}
                        onRemove={(i) => setAdditionalUploadedAssets((prev) => prev.filter((_, idx) => idx !== i))}
                        disabled={isRegenerating}
                      />
                    </div>
                    <div className="mt-4">
                      <VisualConceptsBlock
                        creatives={draft?.creatives ?? {}}
                        campaignId={campaignId}
                        clientId={payload?.clientId}
                        keptConceptIds={keptConceptIds}
                        onKeepToggle={handleKeepConceptToggle}
                        onConceptRendered={handleConceptRendered}
                        onConceptStatusChange={handleConceptStatusChange}
                        onConceptPromptChange={handleConceptPromptChange}
                        editMode={editMode}
                        mode={conceptsMode}
                        cardProposals={cardProposals}
                        onCardProposalChange={setCardProposal}
                        onRegenerateTabWithComment={(comment, opts) =>
                          runRegenerate(
                            TAB_TO_AGENTS[value]?.length ? [TAB_TO_AGENTS[value][0]] : [],
                            comment,
                            undefined,
                            opts
                              ? {
                                  conceptIndex: opts.conceptIndex,
                                  conceptKind: opts.conceptKind,
                                  conceptIdsWithFeedback: [opts.conceptId],
                                }
                              : undefined
                          )
                        }
                        isRegenerating={isRegenerating}
                        uploadedAssetsFromBriefCount={conceptsMode === "visual" ? uploadedAssetsFromBriefCount : undefined}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <TabSection
                      tab={value}
                      cards={cards}
                      emptyMessage={emptyMessage}
                      {...tabSectionProps}
                      tabComment={tabComments[value] ?? ""}
                      onCommentChange={(v) => setTabComment(value, v)}
                      cardProposals={cardProposals}
                      onCardProposalChange={setCardProposal}
                    />
                  </>
                )}
              </TabsContent>
            ))
        )}
      </Tabs>
    </div>
  )
}
