"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { PLATFORMS } from "@/lib/jobs/config"
import type { UseFormRegister, UseFormWatch, UseFormSetValue, FieldErrors } from "react-hook-form"
import type { CampaignIntake } from "@/lib/jobs/types"

type FormSlice = Pick<CampaignIntake, "budget" | "channels">

interface CampaignFieldsProps {
  register: UseFormRegister<CampaignIntake>
  watch: UseFormWatch<CampaignIntake>
  setValue: UseFormSetValue<CampaignIntake>
  errors: FieldErrors<FormSlice>
  /** When "content_only", budget is hidden (value is set to N/A for validation). */
  campaignMode?: string
}

export function CampaignFields({ register, watch, setValue, errors, campaignMode }: CampaignFieldsProps) {
  const isContentOnly = campaignMode === "content_only"
  const channels = watch("channels") ?? []
  const toggleChannel = (channel: string) => {
    const next = channels.includes(channel)
      ? channels.filter((c) => c !== channel)
      : [...channels, channel]
    setValue("channels", next)
  }

  return (
    <>
      {!isContentOnly && (
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Budget</Label>
          <Input {...register("budget")} placeholder="e.g. $5,000" className="bg-background" />
          {errors.budget && <p className="text-xs text-destructive">{errors.budget.message}</p>}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <Label className="text-sm">Channels</Label>
        <p className="text-xs text-muted-foreground">
          {isContentOnly ? "Where this content will be used or distributed." : "Select at least one channel."}
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {PLATFORMS.map((p) => (
            <label
              key={p.id}
              className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm cursor-pointer transition-colors hover:bg-accent/50"
            >
              <Checkbox
                checked={channels.includes(p.channel)}
                onCheckedChange={() => toggleChannel(p.channel)}
              />
              <span className="text-card-foreground">{p.channel}</span>
            </label>
          ))}
        </div>
        {errors.channels && <p className="text-xs text-destructive">Select at least one channel</p>}
      </div>
    </>
  )
}
