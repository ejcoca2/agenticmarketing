"use client"

import { useState } from "react"
import { Target, Users, MessageSquare, Tag, Radio } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { normalizeIntakeForApi } from "@/lib/campaign"
import { OBJECTIVES } from "@/lib/campaign/intake-config"
import type { Campaign } from "@/lib/data"

const objectiveLabels: Record<string, string> = Object.fromEntries(
  OBJECTIVES.map((o) => [o.value, o.label])
)
const objectiveValues = OBJECTIVES.map((o) => o.value)

interface BriefRowProps {
  icon: React.ReactNode
  label: string
  value: string
}

function BriefRow({ icon, label, value }: BriefRowProps) {
  return (
    <div className="flex gap-3">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted">
        {icon}
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="text-sm text-foreground">{value}</span>
      </div>
    </div>
  )
}

interface CampaignBriefCardProps {
  campaign: Campaign
  editable?: boolean
  onSave?: (intake: Record<string, unknown>) => void
  isSaving?: boolean
}

function getIntakeString(intake: Campaign["intake"], key: string): string {
  if (!intake || typeof intake !== "object") return ""
  const raw = intake as Record<string, unknown>
  // New intake shape: { campaign: { objective, audience, offer, toneOrConstraints, ... }, jobs: [...] }
  const campaign = raw.campaign as Record<string, unknown> | undefined
  if (campaign && typeof campaign === "object") {
    if (key === "tone") {
      const v = campaign.toneOrConstraints ?? campaign.tone
      return typeof v === "string" ? v : ""
    }
    const v = campaign[key]
    if (typeof v === "string") return v
    return ""
  }
  // Legacy flat shape
  const v = raw[key]
  if (typeof v === "string") return v
  if (Array.isArray(v) && v.length > 0 && typeof v[0] === "string") return v[0]
  if (v && typeof v === "object" && "primarySegment" in v) {
    const seg = (v as { primarySegment?: string }).primarySegment
    return typeof seg === "string" ? seg : ""
  }
  return ""
}

export function CampaignBriefCard({ campaign, editable = false, onSave, isSaving = false }: CampaignBriefCardProps) {
  const { intake, platforms } = campaign

  const [form, setForm] = useState(() => ({
    objective: getIntakeString(intake, "objective") || "brand_awareness",
    audience:  getIntakeString(intake, "audience"),
    toneOrConstraints: getIntakeString(intake, "tone") || "",
    offer:    getIntakeString(intake, "offer") || "",
  }))

  if (!intake && !editable) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">No campaign brief yet. Complete the form to generate your campaign.</p>
      </div>
    )
  }

  if (editable) {
    return (
      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h3 className="text-sm font-semibold text-card-foreground">Campaign Brief</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Edit the inputs used for this campaign</p>
        </div>
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Objective</Label>
            <Select value={form.objective} onValueChange={(v) => setForm((p) => ({ ...p, objective: v }))}>
              <SelectTrigger className="h-9 bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {objectiveValues.map((k) => (
                  <SelectItem key={k} value={k}>{objectiveLabels[k]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Target Audience</Label>
            <Textarea
              value={form.audience}
              onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))}
              className="min-h-20 resize-none bg-background text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Tone / constraints</Label>
            <Textarea
              value={form.toneOrConstraints}
              onChange={(e) => setForm((p) => ({ ...p, toneOrConstraints: e.target.value }))}
              placeholder="Brand voice, tone, do's and don'ts..."
              className="min-h-20 resize-none bg-background text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Offer / Key Message</Label>
            <Textarea
              value={form.offer}
              onChange={(e) => setForm((p) => ({ ...p, offer: e.target.value }))}
              className="min-h-20 resize-none bg-background text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Channels</Label>
            <p className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
              {platforms.join(", ")}
            </p>
            <p className="text-xs text-muted-foreground">Channels are set at campaign creation and cannot be edited here.</p>
          </div>
          <Button
            size="sm"
            className="w-full text-xs"
            disabled={isSaving}
            onClick={() => {
              const raw = (campaign.intake ?? {}) as Record<string, unknown>
              if (raw.campaign && typeof raw.campaign === "object" && Array.isArray(raw.jobs)) {
                const nextIntake = {
                  ...raw,
                  campaign: {
                    ...(raw.campaign as Record<string, unknown>),
                    objective: form.objective,
                    audience: form.audience,
                    offer: form.offer,
                    toneOrConstraints: form.toneOrConstraints,
                  },
                }
                onSave?.(nextIntake)
              } else {
                const intake = normalizeIntakeForApi(raw, {
                  objective: form.objective,
                  audience: form.audience,
                  tone: form.toneOrConstraints || "professional",
                  offer: form.offer,
                  channels: campaign.platforms,
                })
                onSave?.(intake as Record<string, unknown>)
              }
            }}
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    )
  }

  const obj = getIntakeString(intake, "objective") || "brand_awareness"
  const aud = getIntakeString(intake, "audience")
  const ton = getIntakeString(intake, "tone")
  const off = getIntakeString(intake, "offer")

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="border-b border-border px-5 py-4">
        <h3 className="text-sm font-semibold text-card-foreground">Campaign Brief</h3>
        <p className="text-xs text-muted-foreground mt-0.5">Inputs used to generate this campaign</p>
      </div>
      <div className="flex flex-col gap-5 p-5">
        <BriefRow
          icon={<Target className="h-3.5 w-3.5 text-muted-foreground" />}
          label="Objective"
          value={objectiveLabels[obj] ?? obj}
        />
        <BriefRow
          icon={<Users className="h-3.5 w-3.5 text-muted-foreground" />}
          label="Target Audience"
          value={aud || "—"}
        />
        <BriefRow
          icon={<Tag className="h-3.5 w-3.5 text-muted-foreground" />}
          label="Tone / constraints"
          value={ton || "—"}
        />
        <BriefRow
          icon={<MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />}
          label="Offer / Key Message"
          value={off || "—"}
        />
        <BriefRow
          icon={<Radio className="h-3.5 w-3.5 text-muted-foreground" />}
          label="Channels"
          value={platforms.join(", ")}
        />
      </div>
    </div>
  )
}
