"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { PLATFORMS, OBJECTIVES, INDUSTRIES, TONES } from "@/lib/campaign/intake-config"
import {
  JOB_TYPE_OPTIONS,
  JOB_TYPE_CONFIG,
  type JobType,
  type IntakeFormSchema,
} from "@/lib/campaign/intake-form-schema"
import type { UseFormRegister, UseFormWatch, UseFormSetValue, FieldErrors } from "react-hook-form"
import type { Client } from "@/lib/data"
import { cn } from "@/lib/utils"

interface IntakeBasicFieldsProps {
  register: UseFormRegister<IntakeFormSchema>
  watch: UseFormWatch<IntakeFormSchema>
  setValue: UseFormSetValue<IntakeFormSchema>
  errors: FieldErrors<IntakeFormSchema>
  clients: Pick<Client, "id" | "name">[]
}

export function IntakeBasicFields({
  register,
  watch,
  setValue,
  errors,
  clients,
}: IntakeBasicFieldsProps) {
  const jobType = watch("jobType") as JobType
  const cfg = JOB_TYPE_CONFIG[jobType]
  const show = (f: string) => cfg.fields.has(f as never)
  const platforms = cfg.platforms ?? PLATFORMS
  const watchedChannels = watch("channels") ?? []

  const toggleChannel = (channel: string) => {
    const next = watchedChannels.includes(channel)
      ? watchedChannels.filter((c) => c !== channel)
      : [...watchedChannels, channel]
    setValue("channels", next)
  }

  return (
    <>
      {/* ── Job type selector ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3">
        <Label className="text-sm font-medium">What would you like to create?</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {JOB_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setValue("jobType", opt.value)}
              className={cn(
                "rounded-lg border px-3 py-2.5 text-sm font-medium text-left transition-colors",
                jobType === opt.value
                  ? "border-primary bg-primary/5 text-primary ring-1 ring-primary/30"
                  : "border-border bg-background text-card-foreground hover:bg-accent/50"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Shared fields (always visible) ────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <Label className="text-sm">Client</Label>
        <Select value={watch("clientId")} onValueChange={(v) => setValue("clientId", v)}>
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
          <p className="text-xs text-destructive">{errors.clientId.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Brand / Client Name</Label>
          <Input {...register("brandName")} placeholder="e.g. Bloom Wellness" className="bg-background" />
          {errors.brandName && (
            <p className="text-xs text-destructive">{errors.brandName.message}</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Industry</Label>
          <Select value={watch("industry")} onValueChange={(v) => setValue("industry", v)}>
            <SelectTrigger className="bg-background w-full">
              <SelectValue placeholder="Select industry" />
            </SelectTrigger>
            <SelectContent>
              {INDUSTRIES.map((ind) => (
                <SelectItem key={ind} value={ind}>{ind}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.industry && (
            <p className="text-xs text-destructive">{errors.industry.message}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Objective</Label>
        <Select
          value={watch("objective")}
          onValueChange={(v) => setValue("objective", v as IntakeFormSchema["objective"])}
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
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Target Audience</Label>
        <Textarea
          {...register("audience")}
          placeholder="Describe your ideal customer: demographics, interests, pain points..."
          className="bg-background min-h-20 resize-none"
        />
        {errors.audience && (
          <p className="text-xs text-destructive">{errors.audience.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-sm">Tone</Label>
        <Select value={watch("tone")} onValueChange={(v) => setValue("tone", v)}>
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

      {/* ── Conditional: Budget (campaign only) ───────────────────────────── */}
      {show("budget") && (
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Budget</Label>
          <Input {...register("budget")} placeholder="e.g. $5,000" className="bg-background" />
          {errors.budget && (
            <p className="text-xs text-destructive">{errors.budget.message}</p>
          )}
        </div>
      )}

      {/* ── Conditional: Offer (campaign, landing_page) ───────────────────── */}
      {show("offer") && (
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Offer / Key Message</Label>
          <Textarea
            {...register("offer")}
            placeholder="What's the core offer or message? e.g. 30% off first purchase, free trial..."
            className="bg-background min-h-20 resize-none"
          />
          {errors.offer && (
            <p className="text-xs text-destructive">{errors.offer.message}</p>
          )}
        </div>
      )}

      {/* ── Conditional: Goal (email_sequence, landing_page) ──────────────── */}
      {show("goal") && (
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Goal</Label>
          <Textarea
            {...register("goal")}
            placeholder={
              jobType === "email_sequence"
                ? "e.g. Onboard new trial users, Re-engage churned subscribers..."
                : "e.g. Drive demo signups, Capture waitlist emails..."
            }
            className="bg-background min-h-16 resize-none"
          />
          {errors.goal && (
            <p className="text-xs text-destructive">{errors.goal.message}</p>
          )}
        </div>
      )}

      {/* ── Conditional: Platforms / Channels ──────────────────────────────── */}
      {show("channels") && (
        <div className="flex flex-col gap-3">
          <Label className="text-sm">Platforms</Label>
          <div className="grid grid-cols-2 gap-2.5">
            {platforms.map((platform) => (
              <label
                key={platform.id}
                className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm cursor-pointer transition-colors hover:bg-accent/50"
              >
                <Checkbox
                  checked={watchedChannels.includes(platform.channel)}
                  onCheckedChange={() => toggleChannel(platform.channel)}
                />
                <span className="text-card-foreground">{platform.channel}</span>
              </label>
            ))}
          </div>
          {errors.channels && (
            <p className="text-xs text-destructive">Select at least one platform</p>
          )}
        </div>
      )}

      {/* ── Conditional: Number of concepts (ad_creative_batch) ────────────── */}
      {show("numberOfConcepts") && (
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Number of ad concepts</Label>
          <Input
            type="number"
            min={1}
            max={20}
            {...register("numberOfConcepts", { valueAsNumber: true })}
            className="bg-background"
          />
        </div>
      )}

      {/* ── Conditional: Number of posts (social_content_batch) ────────────── */}
      {show("numberOfPosts") && (
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Number of posts</Label>
          <Input
            type="number"
            min={1}
            max={30}
            {...register("numberOfPosts", { valueAsNumber: true })}
            className="bg-background"
          />
        </div>
      )}

      {/* ── Conditional: Sequence length (email_sequence) ─────────────────── */}
      {show("sequenceLength") && (
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Sequence length (emails)</Label>
          <Input
            type="number"
            min={1}
            max={20}
            {...register("sequenceLength", { valueAsNumber: true })}
            className="bg-background"
          />
        </div>
      )}

      {/* ── Conditional: Toggles ──────────────────────────────────────────── */}
      {show("includeMotion") && (
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
          <div>
            <p className="text-sm font-medium text-foreground">Include motion / video</p>
            <p className="text-xs text-muted-foreground">Generate video ad concepts</p>
          </div>
          <Switch
            checked={watch("includeMotion") ?? false}
            onCheckedChange={(v) => setValue("includeMotion", v)}
          />
        </div>
      )}

      {show("includeReels") && (
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
          <div>
            <p className="text-sm font-medium text-foreground">Include Reels / short video</p>
            <p className="text-xs text-muted-foreground">Generate Reels and short-form video concepts</p>
          </div>
          <Switch
            checked={watch("includeReels") ?? false}
            onCheckedChange={(v) => setValue("includeReels", v)}
          />
        </div>
      )}

      {show("generateAssets") && (
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
          <div>
            <p className="text-sm font-medium text-foreground">Generate visual assets</p>
            <p className="text-xs text-muted-foreground">Include graphic and motion design concepts</p>
          </div>
          <Switch
            checked={watch("generateAssets") ?? true}
            onCheckedChange={(v) => setValue("generateAssets", v)}
          />
        </div>
      )}
    </>
  )
}
