"use client"

import { useState } from "react"
import { PauseCircle, ChevronDown, ChevronUp, Pencil, X } from "lucide-react"
import { buildDraftFromCampaign } from "@/lib/campaign"
import { useCampaignMutations } from "@/lib/hooks/use-campaign-mutations"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CampaignHeader } from "./campaign-header"
import { CampaignBriefCard } from "./campaign-brief-card"
import { CampaignMetricsGrid } from "./campaign-metrics-grid"
import { AIWorkspace } from "@/components/campaigns/ai-workspace"
import type { Campaign } from "@/lib/data"

interface CampaignActiveViewProps {
  campaign: Campaign
}

export function CampaignActiveView({ campaign }: CampaignActiveViewProps) {
  const { updateMutation } = useCampaignMutations({
    campaignId: campaign.id,
    clientId: campaign.clientId,
  })
  const [briefExpanded, setBriefExpanded] = useState(false)
  const [editMode, setEditMode] = useState(true)

  const actions = (
    <>
      <Button
        variant={editMode ? "secondary" : "outline"}
        size="sm"
        className="gap-1.5 text-xs"
        onClick={() => setEditMode((v) => !v)}
      >
        {editMode ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
        {editMode ? "Exit Edit" : "Edit Mode"}
      </Button>
      <Button variant="outline" size="sm" className="gap-1.5 text-xs">
        <PauseCircle className="h-3.5 w-3.5" />
        Pause Campaign
      </Button>
    </>
  )

  return (
    <div className="flex flex-col min-h-screen">
      <CampaignHeader campaign={campaign} actions={actions} />

      <div className="flex flex-col gap-6 p-6 lg:p-8">
        {editMode && (
          <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5">
            <Pencil className="h-4 w-4 text-primary shrink-0" />
            <span className="text-sm font-medium text-foreground">Edit mode</span>
            <span className="text-xs text-muted-foreground">— Click any content to edit. Changes are saved locally.</span>
          </div>
        )}

        {campaign.schedule && (
          <ScheduleBar startDate={campaign.schedule.startDate} endDate={campaign.schedule.endDate} />
        )}

        {campaign.metrics ? (
          <CampaignMetricsGrid metrics={campaign.metrics} />
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-card px-5 py-8 text-center">
            <p className="text-sm text-muted-foreground">Performance data will appear once the campaign starts delivering.</p>
          </div>
        )}

        <div className="rounded-xl border border-border bg-card">
          <button
            onClick={() => setBriefExpanded((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-4 text-left"
          >
            <span className="text-sm font-semibold text-card-foreground">Campaign Brief</span>
            <div className="flex items-center gap-2">
              {editMode && <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">Editable</Badge>}
              {briefExpanded
                ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
                : <ChevronDown className="h-4 w-4 text-muted-foreground" />
              }
            </div>
          </button>
          {briefExpanded && (
            <div className="border-t border-border p-5">
              <CampaignBriefCard
                campaign={campaign}
                editable={editMode}
                onSave={(intake) => updateMutation.mutate({ id: campaign.id, intake })}
                isSaving={updateMutation.isPending}
              />
            </div>
          )}
        </div>

        <AIWorkspace
          draft={buildDraftFromCampaign(campaign)}
          campaignId={campaign.id}
          editPayload={{
            clientId: campaign.clientId,
            intake: (campaign.intake ?? {}) as Record<string, unknown>,
            brandName: campaign.name,
            channels: campaign.platforms,
            budget: campaign.budget,
          }}
          editMode={editMode}
          campaignStatus={campaign.status}
        />
      </div>
    </div>
  )
}

function ScheduleBar({ startDate, endDate }: { startDate: string; endDate: string }) {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const now = new Date()
  const total = end.getTime() - start.getTime()
  const elapsed = Math.max(0, Math.min(now.getTime() - start.getTime(), total))
  const pct = total > 0 ? Math.round((elapsed / total) * 100) : 0

  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

  return (
    <div className="rounded-xl border border-border bg-card px-5 py-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground">Campaign Progress</span>
        <span className="text-xs font-semibold text-foreground">{pct}% elapsed</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{fmt(start)}</span>
        <span className="text-xs text-muted-foreground">{fmt(end)}</span>
      </div>
    </div>
  )
}
