"use client"

import { useState } from "react"
import { CalendarDays, Sparkles, CheckCircle2, Clock, Rocket } from "lucide-react"
import { buildDraftFromCampaign, getCampaignUsedAgentIds } from "@/lib/campaign"
import { useCampaignMutations } from "@/lib/hooks/use-campaign-mutations"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CampaignHeader } from "./campaign-header"
import { CampaignBriefCard } from "./campaign-brief-card"
import { CampaignPlatformPreview } from "@/components/campaigns/campaign-platform-preview"
import { AIWorkspace } from "@/components/campaigns/ai-workspace"
import type { Campaign } from "@/lib/data"

interface CampaignDraftViewProps {
  campaign: Campaign
}

function getLaunchButtonLabel(campaign: Campaign, startDate: string): string {
  if (campaign.status === "paused") return "Resume Campaign"
  if (campaign.status === "scheduled") return "Launch Now"
  if (!startDate) return "Launch Campaign"
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const s = new Date(startDate)
  s.setHours(0, 0, 0, 0)
  return s.getTime() > today.getTime() ? "Schedule Campaign" : "Launch Campaign"
}

export function CampaignDraftView({ campaign }: CampaignDraftViewProps) {
  const { updateMutation } = useCampaignMutations({
    campaignId: campaign.id,
    clientId: campaign.clientId,
  })
  const [startDate, setStartDate] = useState(campaign.schedule?.startDate ?? "")
  const [endDate, setEndDate] = useState(campaign.schedule?.endDate ?? "")
  const [showWorkspace, setShowWorkspace] = useState(campaign.aiGenerated)

  const intakeRaw = (campaign.intake ?? {}) as Record<string, unknown>
  const campaignMode = (intakeRaw.campaign as Record<string, unknown> | undefined)?.campaignMode as string | undefined
  const isContentOnly = campaignMode === "content_only"
  const usedAgentIds = getCampaignUsedAgentIds(intakeRaw)

  const isScheduled = Boolean(startDate && endDate)
  const canLaunch = isScheduled && campaign.aiGenerated

  const handleLaunch = () => {
    if (!canLaunch) return
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)
    const startsInFuture = start.getTime() > today.getTime()
    const alreadyScheduled = campaign.status === "scheduled"

    const nextStatus = alreadyScheduled ? "active" : startsInFuture ? "scheduled" : "active"

    updateMutation.mutate({
      id: campaign.id,
      ...(startDate && endDate && { schedule: { startDate, endDate } }),
      status: nextStatus,
      review: { ...((campaign.review as object) ?? {}), approved: true },
    })
  }

  const actions = (
    <>
      {campaign.status === "paused" && (
        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
          Archive
        </Button>
      )}
      <Button
        size="sm"
        className="gap-1.5 text-xs"
        disabled={!canLaunch || updateMutation.isPending}
        title={!canLaunch ? "Complete scheduling and AI generation before launching" : undefined}
        onClick={handleLaunch}
      >
        {updateMutation.isPending ? (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          <Rocket className="h-3.5 w-3.5" />
        )}
        {getLaunchButtonLabel(campaign, startDate)}
      </Button>
    </>
  )

  return (
    <div className="flex flex-col min-h-screen">
      <CampaignHeader campaign={campaign} actions={actions} />

      <div className="flex flex-col gap-6 p-6 lg:p-8">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 flex-1">
            <ChecklistItem done={Boolean(campaign.intake)} label="Campaign brief" />
            <ChecklistItem done={campaign.aiGenerated} label="AI content generated" />
            <ChecklistItem done={isScheduled} label="Dates scheduled" />
          </div>
          {!canLaunch && (
            <p className="text-xs text-muted-foreground shrink-0">Complete all steps to launch</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-5 lg:col-span-1">
            <CampaignBriefCard
              campaign={campaign}
              editable={campaign.status === "draft" || campaign.status === "scheduled"}
              onSave={(intake) => updateMutation.mutate({ id: campaign.id, intake })}
              isSaving={updateMutation.isPending}
            />

            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center gap-2 border-b border-border px-5 py-4">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-card-foreground">Schedule</h3>
                {isContentOnly && (
                  <span className="text-xs text-muted-foreground ml-auto">Optional for content-only</span>
                )}
                {!isContentOnly && isScheduled && (
                  <Badge variant="outline" className="ml-auto text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                    Set
                  </Badge>
                )}
              </div>
              <div className="flex flex-col gap-4 p-5">
                {isContentOnly && (
                  <p className="text-xs text-muted-foreground rounded-lg bg-muted/50 px-3 py-2">
                    This campaign is content-only. Dates and budget are optional; set them if you plan to launch later.
                  </p>
                )}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-muted-foreground">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                {isScheduled && startDate && endDate && (
                  <div className="flex items-center gap-1.5 rounded-lg bg-muted px-3 py-2">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{getDurationLabel(startDate, endDate)}</span>
                  </div>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full text-xs"
                  disabled={!startDate || !endDate || updateMutation.isPending}
                  onClick={() => {
                    if (!startDate || !endDate) return
                    const startInFuture = new Date(startDate) > new Date()
                    updateMutation.mutate({
                      id: campaign.id,
                      schedule: { startDate, endDate },
                      ...(startInFuture && campaign.status === "draft" && { status: "scheduled" }),
                    })
                  }}
                >
                  Save Schedule
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center gap-2 border-b border-border px-5 py-4">
                <Sparkles className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-card-foreground">AI Generation</h3>
                {campaign.aiGenerated
                  ? <Badge variant="outline" className="ml-auto text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/20">Done</Badge>
                  : <Badge variant="outline" className="ml-auto text-xs bg-amber-500/10 text-amber-600 border-amber-500/20">Pending</Badge>
                }
              </div>
              <div className="p-5">
                {campaign.aiGenerated ? (
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-muted-foreground">
                      Strategy, ad copy, visual concepts, and A/B variations have been generated and are ready for review.
                    </p>
                    <Button size="sm" variant="outline" className="w-full text-xs" onClick={() => setShowWorkspace(true)}>
                      Review AI Content
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-muted-foreground">
                      AI hasn&apos;t generated content yet. Make sure your campaign brief is complete, then generate.
                    </p>
                    <Button size="sm" className="w-full gap-1.5 text-xs" onClick={() => setShowWorkspace(true)}>
                      <Sparkles className="h-3.5 w-3.5" />
                      Generate with AI
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-6">
            {showWorkspace ? (
              <>
                <AIWorkspace
                  draft={buildDraftFromCampaign(campaign)}
                  campaignId={campaign.id}
                  editPayload={{
                    clientId: campaign.clientId,
                    intake: (campaign.intake ?? {}) as Record<string, unknown>,
                    brandName: campaign.name,
                    channels: campaign.platforms,
                    budget: campaign.budget,
                    reusedAssets: (campaign.intake as Record<string, unknown> | undefined)?.reusedAssets as { copy?: string[]; images?: string[]; motion?: string[]; audio?: string[]; concepts?: string[] } | undefined,
                  }}
                  editMode
                  campaignStatus={campaign.status}
                  usedAgentIds={usedAgentIds ?? undefined}
                  onDraftChange={(draft) => {
                    updateMutation.mutate({
                      id: campaign.id,
                      creatives: draft.creatives as Record<string, unknown>,
                    })
                  }}
                />
                {campaign.aiGenerated && (
                  <div className="rounded-xl border border-border bg-card p-5">
                    <CampaignPlatformPreview campaign={campaign} />
                  </div>
                )}
              </>
            ) : (
              <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <Sparkles className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-foreground">AI Workspace</h3>
                <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                  Once your brief is complete, AI will generate strategy, copy, visual concepts, and A/B variations here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function ChecklistItem({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      {done
        ? <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        : <div className="h-4 w-4 rounded-full border-2 border-border" />
      }
      <span className={`text-xs font-medium ${done ? "text-foreground" : "text-muted-foreground"}`}>
        {label}
      </span>
    </div>
  )
}

function getDurationLabel(start: string, end: string): string {
  const days = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86_400_000)
  if (days < 7) return `${days} day${days !== 1 ? "s" : ""}`
  if (days < 30) return `${Math.round(days / 7)} week${Math.round(days / 7) !== 1 ? "s" : ""}`
  return `${Math.round(days / 30)} month${Math.round(days / 30) !== 1 ? "s" : ""}`
}
