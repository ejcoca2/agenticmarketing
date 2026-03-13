"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { OBJECTIVES, TONES } from "@/lib/jobs/config"
import type { UseFormRegister, UseFormWatch, UseFormSetValue, FieldErrors } from "react-hook-form"
import type { JobIntakeSchema } from "@/lib/jobs/schemas"

interface SharedFieldsProps {
  register: UseFormRegister<JobIntakeSchema>
  watch: UseFormWatch<JobIntakeSchema>
  setValue: UseFormSetValue<JobIntakeSchema>
  errors: FieldErrors<JobIntakeSchema>
  clients?: { id: string; name: string }[]
  campaignMode?: string
}

export function SharedFields({ register, watch, setValue, errors, clients, campaignMode }: SharedFieldsProps) {
  const showTimeline = campaignMode === "launch_plan"
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Job Name</Label>
          <Input {...register("name")} placeholder="e.g. Q2 Product Launch" className="bg-background" />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        {clients && clients.length > 0 && (
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Client</Label>
            <Select value={watch("clientId") ?? ""} onValueChange={(v) => setValue("clientId", v)}>
              <SelectTrigger className="bg-background w-full">
                <SelectValue placeholder="Select client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Objective</Label>
        <Select value={watch("objective") ?? ""} onValueChange={(v) => setValue("objective", v)}>
          <SelectTrigger className="bg-background w-full">
            <SelectValue placeholder="Select objective" />
          </SelectTrigger>
          <SelectContent>
            {OBJECTIVES.map((obj) => (
              <SelectItem key={obj.value} value={obj.value}>{obj.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Target Audience</Label>
        <Textarea
          {...register("targetAudience")}
          placeholder="Describe your ideal customer: demographics, interests, pain points..."
          className="bg-background min-h-20 resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Tone</Label>
          <Select value={watch("toneOverride") ?? ""} onValueChange={(v) => setValue("toneOverride", v)}>
            <SelectTrigger className="bg-background w-full">
              <SelectValue placeholder="Select tone" />
            </SelectTrigger>
            <SelectContent>
              {TONES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {showTimeline && (
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Timeline</Label>
            <Input {...register("timeline")} placeholder="e.g. 2 weeks" className="bg-background" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Notes / Additional Context</Label>
        <Textarea
          {...register("notes")}
          placeholder="Any other context for the AI..."
          className="bg-background min-h-16 resize-none"
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
        <div>
          <p className="text-sm font-medium text-foreground">Generate visual assets</p>
          <p className="text-xs text-muted-foreground">Include graphic and motion design concepts</p>
        </div>
        <Switch
          checked={watch("generateAssets")}
          onCheckedChange={(v) => setValue("generateAssets", v)}
        />
      </div>
    </>
  )
}
