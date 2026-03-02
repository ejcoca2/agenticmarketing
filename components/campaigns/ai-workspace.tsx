"use client"

import { useEffect, useMemo, useState } from "react"
import { RefreshCw, Check, Download, Sparkles, Copy, ShieldCheck, ShieldAlert, Save, MessageSquare } from "lucide-react"
import { normalizeIntakeForApi } from "@/lib/campaign"
import { TAB_TO_AGENTS } from "@/lib/campaign/agent-tab-map"
import { fetchAgentsPipeline } from "@/lib/api/fetch-agents"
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
import type { CampaignDraft, CampaignSavePayload } from "@/lib/types"
import { parseDraftFromApiResponse } from "@/lib/types"

// ─── Types ───────────────────────────────────────────────────────────────────

interface ContentCard {
  id: string
  title: string
  content: string
  status: "draft" | "approved"
}

export interface AIWorkspaceProps {
  draft?: CampaignDraft | null
  savePayload?: CampaignSavePayload | null
  campaignId?: string
  editPayload?: CampaignSavePayload | null
  editMode?: boolean
  onDraftChange?: (draft: CampaignDraft) => void
  campaignStatus?: string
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
  if (!d.strategy || !d.copy) return []
  return [
    ...draftToStrategyCards(d.strategy),
    ...draftToCopyCards(d.copy),
    ...draftToVisualCards(d.creatives ?? {}),
    ...draftToVariationCards(d.strategy),
    ...draftToMediaPlanCards(d.mediaPlan),
    ...draftToSeoCards(d.seo),
    ...draftToPerformanceCards(d.performance),
  ].map((c) => c.id)
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function TabRegenerateHeader({
  tab,
  isRegenerating,
  onRegenerate,
  hasPayload,
  cardIds,
  onApproveAll,
  editable,
  comment,
  onCommentChange,
}: {
  tab: string
  isRegenerating: boolean
  onRegenerate: (agentIds: string[], comment?: string) => void
  hasPayload: boolean
  cardIds: string[]
  onApproveAll: (ids: string[]) => void
  editable?: boolean
  comment: string
  onCommentChange: (value: string) => void
}) {
  const [showComment, setShowComment] = useState(false)
  const agentIds = TAB_TO_AGENTS[tab]
  const showRegenerate = agentIds?.length && hasPayload
  const showApproveAll = editable && cardIds.length > 0
  if (!showRegenerate && !showApproveAll) return null
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-end gap-2">
        {showApproveAll && (
          <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => onApproveAll(cardIds)}>
            <Check className="h-3.5 w-3.5" />
            Approve All
          </Button>
        )}
        {editable && (
          <Button
            variant={comment ? "secondary" : "outline"}
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => setShowComment((v) => !v)}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {comment ? "Edit Feedback" : "Add Feedback"}
          </Button>
        )}
        {showRegenerate && (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
            disabled={isRegenerating}
            onClick={() => onRegenerate(agentIds, comment || undefined)}
          >
            {isRegenerating ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {comment ? "Regenerate with feedback" : "Regenerate this tab"}
          </Button>
        )}
      </div>
      {showComment && (
        <div className="rounded-lg border border-border bg-muted/30 p-3">
          <Textarea
            value={comment}
            onChange={(e) => onCommentChange(e.target.value)}
            placeholder="Tell the AI what to change, e.g. 'Make the headline more urgent' or 'Use a warmer tone in the body copy'"
            className="min-h-20 resize-none text-sm bg-background"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            This feedback will be included when you regenerate this section.
          </p>
        </div>
      )}
      {!showComment && comment && (
        <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
          <MessageSquare className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
          <p className="text-xs text-foreground line-clamp-2">{comment}</p>
        </div>
      )}
    </div>
  )
}

function ContentCardComponent({
  card,
  onEdit,
  onApprovalChange,
  editable = true,
  campaignStatus,
  onRequestEdit,
  allowedEditCardId,
}: {
  card: ContentCard
  onEdit: (id: string, content: string) => void
  onApprovalChange?: (id: string, approved: boolean) => void
  editable?: boolean
  campaignStatus?: string
  onRequestEdit?: (cardId: string) => void
  allowedEditCardId?: string | null
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(card.content)
  const isApproved = card.status === "approved"
  const needsConfirm = campaignStatus === "active" && onRequestEdit

  const handleEditClick = () => {
    if (!editable) return
    if (needsConfirm) {
      onRequestEdit?.(card.id)
    } else {
      setIsEditing(true)
    }
  }

  useEffect(() => {
    if (allowedEditCardId === card.id) setIsEditing(true)
  }, [allowedEditCardId, card.id])

  return (
    <div className="group rounded-xl border border-border bg-background p-4 transition-all hover:shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-foreground">{card.title}</h4>
          {isApproved && (
            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs" variant="outline">
              Approved
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <Copy className="h-3.5 w-3.5" />
          <span className="sr-only">Copy content</span>
        </Button>
      </div>

      {isEditing && editable ? (
        <div className="flex flex-col gap-2">
          <Textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="min-h-32 bg-card text-sm resize-none"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>Cancel</Button>
            <Button size="sm" onClick={() => { onEdit(card.id, editContent); setIsEditing(false) }}>Save</Button>
          </div>
        </div>
      ) : (
        <p
          className={`text-sm text-muted-foreground leading-relaxed whitespace-pre-line rounded-lg p-2 -m-2 ${editable ? "cursor-pointer transition-colors hover:bg-accent/50" : ""}`}
          onClick={handleEditClick}
        >
          {editContent}
        </p>
      )}

      {editable && (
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
  runRegenerate: (agentIds: string[], comment?: string) => void
  hasPayload: boolean
  onApproveAll: (ids: string[]) => void
  editMode: boolean
  tabComment: string
  onCommentChange: (v: string) => void
  cardWithApproval: (card: ContentCard) => ContentCard
  handleEdit: (id: string, content: string) => void
  handleApprovalChange: (id: string, approved: boolean) => void
  campaignStatus?: string
  handleRequestEdit: (cardId: string) => void
  allowedEditCardId: string | null
}) {
  return (
    <>
      <TabRegenerateHeader
        tab={tab}
        isRegenerating={isRegenerating}
        onRegenerate={runRegenerate}
        hasPayload={hasPayload}
        cardIds={cards.map((c) => c.id)}
        onApproveAll={onApproveAll}
        editable={editMode}
        comment={tabComment}
        onCommentChange={onCommentChange}
      />
      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-1 mt-4">
        {cards.length > 0 ? cards.map((card) => (
          <ContentCardComponent
            key={card.id}
            card={cardWithApproval(card)}
            onEdit={handleEdit}
            onApprovalChange={handleApprovalChange}
            editable={editMode}
            campaignStatus={campaignStatus}
            onRequestEdit={handleRequestEdit}
            allowedEditCardId={allowedEditCardId}
          />
        )) : emptyMessage ? (
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        ) : null}
      </div>
    </>
  )
}

// ─── Main component ──────────────────────────────────────────────────────────

export function AIWorkspace({
  draft: initialDraft,
  savePayload,
  campaignId,
  editPayload,
  editMode = true,
  onDraftChange,
  campaignStatus,
}: AIWorkspaceProps) {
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

  const setTabComment = (tab: string, value: string) => {
    setTabComments((prev) => ({ ...prev, [tab]: value }))
  }

  const draft = localDraft ?? initialDraft ?? null
  const payload = editPayload ?? savePayload
  const isLaunchedStatus = campaignStatus === "active" || campaignStatus === "scheduled"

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
    const name = (draft.strategy.campaign_name as string) || payload.brandName || "Untitled Campaign"
    const strategyData = { ...draft.strategy, mediaPlan: draft.mediaPlan, seo: draft.seo, performance: draft.performance }
    const reviewToSave = reviewOverride ?? draft.review

    if (campaignId) {
      updateMutation.mutate({
        id: campaignId, name, intake: payload.intake, strategy: strategyData,
        copy: draft.copy, creatives: draft.creatives, review: reviewToSave,
      })
    } else {
      createMutation.mutate({
        clientId: payload.clientId, name, intake: payload.intake, platforms: payload.channels,
        budget: payload.budget, strategy: strategyData, copy: draft.copy,
        creatives: draft.creatives, review: reviewToSave,
      })
    }
  }

  const runRegenerate = async (agentIds: string[], reviewerComment?: string) => {
    if (!payload || agentIds.length === 0) return
    setIsRegenerating(true)
    setRegenError(null)
    try {
      const intake = normalizeIntakeForApi(payload.intake as Record<string, unknown>, { channels: payload.channels })
      const body: Record<string, unknown> = {
        ...intake,
        agentIds,
        campaignId: campaignId ?? undefined,
        priorOutputs: draft ? {
          strategy: draft.strategy, copy: draft.copy, creatives: draft.creatives,
          review: draft.review, mediaPlan: draft.mediaPlan, seo: draft.seo, performance: draft.performance,
        } : undefined,
      }
      if (reviewerComment) {
        body.additionalContext = [(intake.additionalContext ?? ""), `\n\nReviewer feedback: ${reviewerComment}`].filter(Boolean).join("")
      }

      const data = await fetchAgentsPipeline(body)
      const next = parseDraftFromApiResponse(data, draft)
      setLocalDraft(next)
      onDraftChange?.(next)
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : "Regeneration failed")
    } finally {
      setIsRegenerating(false)
    }
  }

  const { strategyCards, adCopyCards, visualCards, variationCards, mediaPlanCards, seoCards, performanceCards } = useMemo(() => {
    if (draft?.strategy && draft?.copy) {
      return {
        strategyCards: draftToStrategyCards(draft.strategy),
        adCopyCards: draftToCopyCards(draft.copy),
        visualCards: draftToVisualCards(draft.creatives ?? {}),
        variationCards: draftToVariationCards(draft.strategy),
        mediaPlanCards: draftToMediaPlanCards(draft.mediaPlan),
        seoCards: draftToSeoCards(draft.seo),
        performanceCards: draftToPerformanceCards(draft.performance),
      }
    }
    return {
      strategyCards: DEFAULT_STRATEGY, adCopyCards: DEFAULT_COPY, visualCards: DEFAULT_VISUALS,
      variationCards: DEFAULT_VARIATIONS, mediaPlanCards: [] as ContentCard[],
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
              runRegenerate([...ALL_AGENT_IDS], allFeedback || undefined)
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

      {/* Tabs */}
      <Tabs defaultValue="strategy" className="p-0">
        <div className="border-b border-border px-5">
          <TabsList className="h-10 bg-transparent p-0 rounded-none">
            <TabsTrigger value="strategy" className={TAB_TRIGGER_CLASS}>Strategy</TabsTrigger>
            <TabsTrigger value="copy" className={TAB_TRIGGER_CLASS}>Ad Copy</TabsTrigger>
            <TabsTrigger value="visuals" className={TAB_TRIGGER_CLASS}>Visual Concepts</TabsTrigger>
            <TabsTrigger value="variations" className={TAB_TRIGGER_CLASS}>Variations</TabsTrigger>
            <TabsTrigger value="media" className={TAB_TRIGGER_CLASS}>Media Plan</TabsTrigger>
            <TabsTrigger value="seo" className={TAB_TRIGGER_CLASS}>SEO</TabsTrigger>
            <TabsTrigger value="performance" className={TAB_TRIGGER_CLASS}>Performance</TabsTrigger>
          </TabsList>
        </div>

        {([
          { value: "strategy", cards: strategyCards, emptyMessage: undefined },
          { value: "copy", cards: adCopyCards, emptyMessage: undefined },
          { value: "visuals", cards: visualCards, emptyMessage: undefined },
          { value: "variations", cards: variationCards, emptyMessage: undefined },
          { value: "media", cards: mediaPlanCards, emptyMessage: "Media plan will appear here after generation." },
          { value: "seo", cards: seoCards, emptyMessage: "SEO copy will appear here after generation." },
          { value: "performance", cards: performanceCards, emptyMessage: "Performance forecast will appear here after generation." },
        ] as const).map(({ value, cards, emptyMessage }) => (
          <TabsContent key={value} value={value} className="p-5">
            <TabSection
              tab={value}
              cards={cards}
              emptyMessage={emptyMessage}
              {...tabSectionProps}
              tabComment={tabComments[value] ?? ""}
              onCommentChange={(v) => setTabComment(value, v)}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
