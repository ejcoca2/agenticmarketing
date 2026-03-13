"use client"

import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { CAMPAIGN_JOB_TYPE_OPTIONS } from "@/lib/campaign/campaign-intake-types"
import type { CampaignJobType } from "@/lib/campaign/campaign-intake-types"
import { cn } from "@/lib/utils"

interface JobSelectionStepProps {
  selected: CampaignJobType[]
  onChange: (next: CampaignJobType[]) => void
  error?: string
}

export function JobSelectionStep({ selected, onChange, error }: JobSelectionStepProps) {
  const toggle = (value: CampaignJobType) => {
    const next = selected.includes(value)
      ? selected.filter((j) => j !== value)
      : [...selected, value]
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Add jobs to this campaign</h3>
        <p className="text-xs text-muted-foreground">Select one or more job types. Each will get its own configuration.</p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {CAMPAIGN_JOB_TYPE_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={cn(
              "flex items-center gap-3 rounded-lg border border-border bg-background px-4 py-3 text-sm cursor-pointer transition-colors hover:bg-accent/50",
              selected.includes(opt.value) && "border-primary bg-primary/5 ring-1 ring-primary/30"
            )}
          >
            <Checkbox
              checked={selected.includes(opt.value)}
              onCheckedChange={() => toggle(opt.value)}
            />
            <span className="font-medium text-foreground">{opt.label}</span>
          </label>
        ))}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
