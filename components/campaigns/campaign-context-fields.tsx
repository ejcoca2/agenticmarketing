"use client"

import { X, FileText } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { OBJECTIVES } from "@/lib/jobs/config"
import type { CampaignContext } from "@/lib/campaign/campaign-intake-types"
import { CAMPAIGN_MODES } from "@/lib/campaign/campaign-intake-types"
import type { Client } from "@/lib/data"
import { cn } from "@/lib/utils"
import { IntakeFileUpload, type AssetWithContext } from "./intake-file-upload"

export interface StoredAsset {
  name: string
  dataUrl: string
  context: string
}

function parseAssets(assets: string | undefined): { notes: string; uploads: StoredAsset[] } {
  if (!assets?.trim()) return { notes: "", uploads: [] }
  try {
    const parsed = JSON.parse(assets) as { notes?: string; uploads?: StoredAsset[] }
    if (parsed && Array.isArray(parsed.uploads)) {
      const uploads = parsed.uploads.filter(
        (u): u is StoredAsset =>
          u && typeof u.name === "string" && typeof u.dataUrl === "string"
      )
      return { notes: typeof parsed.notes === "string" ? parsed.notes : "", uploads }
    }
  } catch {
    /* legacy: plain string = notes */
  }
  return { notes: assets, uploads: [] }
}

function serializeAssets(notes: string, uploads: StoredAsset[]): string {
  if (uploads.length === 0 && !notes.trim()) return ""
  if (uploads.length === 0) return notes
  return JSON.stringify({ notes, uploads })
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new Error("Failed to read file"))
    r.readAsDataURL(file)
  })
}

function AssetsDropZone({ onFilesAdded }: { onFilesAdded: (files: AssetWithContext[]) => void }) {
  return (
    <IntakeFileUpload
      files={[]}
      onFilesChange={(newFiles) => {
        if (newFiles.length > 0) onFilesAdded(newFiles)
      }}
      accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.mp4,.mov,.svg,.doc,.docx"
    />
  )
}

interface CampaignContextFieldsProps {
  campaign: CampaignContext
  onChange: (next: Partial<CampaignContext>) => void
  errors?: Partial<Record<keyof CampaignContext, string>>
  clients?: Pick<Client, "id" | "name">[]
}

export function CampaignContextFields({
  campaign,
  onChange,
  errors = {},
  clients = [],
}: CampaignContextFieldsProps) {
  const isLaunchPlan = campaign.campaignMode === "launch_plan"

  return (
    <div className="flex flex-col gap-5">
      <div className="mb-1">
        <h3 className="text-sm font-semibold text-foreground">Campaign context</h3>
        <p className="text-xs text-muted-foreground">Shared by all jobs in this campaign.</p>
      </div>

      {/* Campaign mode selector (at the beginning) */}
      <div className="flex flex-col gap-2">
        <Label className="text-sm">Campaign mode</Label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CAMPAIGN_MODES.map((mode) => (
            <button
              key={mode.value}
              type="button"
              onClick={() => onChange({ campaignMode: mode.value })}
              className={cn(
                "flex flex-col items-start rounded-lg border p-3 text-left transition-colors",
                campaign.campaignMode === mode.value
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border bg-background hover:bg-muted/50"
              )}
            >
              <span className="text-sm font-medium text-foreground">{mode.label}</span>
              <span className="mt-0.5 text-xs text-muted-foreground">{mode.description}</span>
            </button>
          ))}
        </div>
      </div>

      {clients.length > 0 && (
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Client</Label>
          <Select
            value={campaign.clientId ?? ""}
            onValueChange={(v) => onChange({ clientId: v })}
          >
            <SelectTrigger className="bg-background w-full">
              <SelectValue placeholder="Select client" />
            </SelectTrigger>
            <SelectContent>
              {clients.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.clientId && (
            <p className="text-xs text-destructive">{errors.clientId}</p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Campaign name</Label>
        <Input
          value={campaign.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="e.g. Q2 Product Launch"
          className="bg-background"
        />
        {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Objective</Label>
        <Select
          value={campaign.objective}
          onValueChange={(v) => onChange({ objective: v })}
        >
          <SelectTrigger className="bg-background w-full">
            <SelectValue placeholder="Select objective" />
          </SelectTrigger>
          <SelectContent>
            {OBJECTIVES.map((obj) => (
              <SelectItem key={obj.value} value={obj.value}>{obj.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.objective && <p className="text-xs text-destructive">{errors.objective}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Audience</Label>
        <Textarea
          value={campaign.audience}
          onChange={(e) => onChange({ audience: e.target.value })}
          placeholder="Describe your ideal customer: demographics, interests, pain points..."
          className="bg-background min-h-20 resize-none"
        />
        {errors.audience && <p className="text-xs text-destructive">{errors.audience}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Offer</Label>
        <Textarea
          value={campaign.offer}
          onChange={(e) => onChange({ offer: e.target.value })}
          placeholder="Core offer or key message..."
          className="bg-background min-h-16 resize-none"
        />
        {errors.offer && <p className="text-xs text-destructive">{errors.offer}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Tone / constraints</Label>
        <Textarea
          value={campaign.toneOrConstraints}
          onChange={(e) => onChange({ toneOrConstraints: e.target.value })}
          placeholder="Brand voice, tone, do's and don'ts, constraints..."
          className="bg-background min-h-20 resize-none"
        />
        {errors.toneOrConstraints && <p className="text-xs text-destructive">{errors.toneOrConstraints}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">References (optional)</Label>
        <Textarea
          value={campaign.references ?? ""}
          onChange={(e) => onChange({ references: e.target.value })}
          placeholder="Links, benchmarks, competitor examples..."
          className="bg-background min-h-16 resize-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Assets (optional)</Label>
        <p className="text-xs text-muted-foreground">
          Upload logos, images, or reference files and add notes so the AI can use them.
        </p>
        {(() => {
          const { notes, uploads } = parseAssets(campaign.assets)
          const handleNotesChange = (value: string) => {
            onChange({ assets: serializeAssets(value, uploads) })
          }
          const handleRemoveUpload = (index: number) => {
            const next = uploads.filter((_, i) => i !== index)
            onChange({ assets: serializeAssets(notes, next) })
          }
          const handleNewFiles = async (newFiles: AssetWithContext[]) => {
            if (newFiles.length === 0) return
            const newUploads: StoredAsset[] = await Promise.all(
              newFiles.map(async ({ file, context }) => ({
                name: file.name,
                dataUrl: await readFileAsDataUrl(file),
                context: context.trim(),
              }))
            )
            onChange({ assets: serializeAssets(notes, [...uploads, ...newUploads]) })
          }
          return (
            <div className="space-y-3">
              <Textarea
                value={notes}
                onChange={(e) => handleNotesChange(e.target.value)}
                placeholder="e.g. Existing brand assets, logo usage notes, imagery guidelines..."
                className="bg-background min-h-16 resize-none"
              />
              {uploads.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-muted-foreground">Uploaded files</p>
                  <ul className="flex flex-col gap-2">
                    {uploads.map((u, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2"
                      >
                        <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{u.name}</p>
                          {u.context ? (
                            <p className="text-xs text-muted-foreground truncate">{u.context}</p>
                          ) : null}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => handleRemoveUpload(i)}
                          title="Remove"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <AssetsDropZone onFilesAdded={handleNewFiles} />
            </div>
          )
        })()}
      </div>

      {/* Launch plan only: budget, timeline, KPI focus, tracking notes */}
      {isLaunchPlan && (
        <>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Budget (optional)</Label>
            <Input
              value={campaign.budget ?? ""}
              onChange={(e) => onChange({ budget: e.target.value })}
              placeholder="e.g. $5,000"
              className="bg-background"
            />
            {errors.budget && <p className="text-xs text-destructive">{errors.budget}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Timeline (optional)</Label>
            <Input
              value={campaign.timeline ?? ""}
              onChange={(e) => onChange({ timeline: e.target.value })}
              placeholder="e.g. 4 weeks, Launch by March 15"
              className="bg-background"
            />
            {errors.timeline && <p className="text-xs text-destructive">{errors.timeline}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">KPI focus (optional)</Label>
            <Textarea
              value={campaign.kpiFocus ?? ""}
              onChange={(e) => onChange({ kpiFocus: e.target.value })}
              placeholder="e.g. CTR &gt; 2%, CPA &lt; $50"
              className="bg-background min-h-16 resize-none"
            />
            {errors.kpiFocus && <p className="text-xs text-destructive">{errors.kpiFocus}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Tracking notes (optional)</Label>
            <Textarea
              value={campaign.tracking ?? ""}
              onChange={(e) => onChange({ tracking: e.target.value })}
              placeholder="UTM, events, pixels..."
              className="bg-background min-h-16 resize-none"
            />
            {errors.tracking && <p className="text-xs text-destructive">{errors.tracking}</p>}
          </div>
        </>
      )}
    </div>
  )
}
