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
import { PLATFORMS, OBJECTIVES, INDUSTRIES, TONES } from "@/lib/campaign/intake-config"
import type { IntakeFormSchema } from "@/lib/campaign/intake-form-schema"
import type { UseFormRegister, UseFormWatch, UseFormSetValue, FieldErrors } from "react-hook-form"
import type { Client } from "@/lib/data"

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
  const watchedChannels = watch("channels")

  const toggleChannel = (channel: string) => {
    const current = watchedChannels ?? []
    const next = current.includes(channel)
      ? current.filter((c) => c !== channel)
      : [...current, channel]
    setValue("channels", next)
  }

  return (
    <>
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
        <Label className="text-sm">Campaign Objective</Label>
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

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Budget</Label>
          <Input {...register("budget")} placeholder="e.g. $5,000" className="bg-background" />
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
      </div>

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

      <div className="flex flex-col gap-3">
        <Label className="text-sm">Platforms</Label>
        <div className="grid grid-cols-2 gap-2.5">
          {PLATFORMS.map((platform) => (
            <label
              key={platform.id}
              className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm cursor-pointer transition-colors hover:bg-accent/50"
            >
              <Checkbox
                checked={watchedChannels?.includes(platform.channel)}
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
    </>
  )
}
