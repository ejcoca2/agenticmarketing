"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { GEO_REGIONS } from "@/lib/campaign/intake-config"
import type { IntakeFormSchema } from "@/lib/campaign/intake-form-schema"
import type { UseFormRegister, UseFormWatch, UseFormSetValue } from "react-hook-form"

interface IntakeExtendedSectionProps {
  register: UseFormRegister<IntakeFormSchema>
  watch: UseFormWatch<IntakeFormSchema>
  setValue: UseFormSetValue<IntakeFormSchema>
}

export function IntakeExtendedSection({
  register,
  watch,
  setValue,
}: IntakeExtendedSectionProps) {
  const [expanded, setExpanded] = useState(false)
  const geo = watch("geoTargeting") as string[] | undefined

  const toggleGeo = (region: string) => {
    const current = geo ?? []
    const next = current.includes(region)
      ? current.filter((r) => r !== region)
      : [...current, region]
    setValue("geoTargeting", next)
  }

  return (
    <div className="rounded-lg border border-border bg-muted/30">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-card-foreground hover:bg-accent/50 transition-colors rounded-lg"
      >
        <span>Extended context (goals, KPIs, brand kit, SEO)</span>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>
      {expanded && (
        <div className="border-t border-border px-4 py-4 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Business goals</Label>
            <Textarea
              {...register("businessGoals")}
              placeholder="e.g. Increase MQLs by 30%, launch product X..."
              className="bg-background min-h-16 resize-none text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Primary KPI</Label>
              <Input
                {...register("targetKpiPrimary")}
                placeholder="e.g. CPA, ROAS, MQLs"
                className="bg-background"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Target</Label>
              <Input
                {...register("targetKpiTarget")}
                placeholder="e.g. &lt; $50, &gt; 3x"
                className="bg-background"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Competitors</Label>
            <Input
              {...register("competitors")}
              placeholder="Comma-separated: Competitor A, Competitor B"
              className="bg-background"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Launch date</Label>
            <Input
              {...register("launchDate")}
              type="date"
              className="bg-background"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Brand colors</Label>
              <Input
                {...register("brandColors")}
                placeholder="e.g. #FF5733, Navy"
                className="bg-background"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Brand fonts</Label>
              <Input
                {...register("brandFonts")}
                placeholder="e.g. Inter, Georgia"
                className="bg-background"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Logo description</Label>
            <Input
              {...register("logoDescription")}
              placeholder="Brief description for AI image generation"
              className="bg-background"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Compliance / legal rules</Label>
            <Textarea
              {...register("complianceRules")}
              placeholder="Banned terms, required disclaimers, regulated industry notes..."
              className="bg-background min-h-16 resize-none text-sm"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Geo targeting</Label>
            <div className="grid grid-cols-2 gap-2">
              {GEO_REGIONS.map((region) => (
                <label
                  key={region}
                  className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm cursor-pointer hover:bg-accent/50"
                >
                  <Checkbox
                    checked={geo?.includes(region)}
                    onCheckedChange={() => toggleGeo(region)}
                  />
                  <span>{region}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">SEO keywords</Label>
            <Input
              {...register("seoKeywords")}
              placeholder="Comma-separated target keywords"
              className="bg-background"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Existing URLs</Label>
            <Input
              {...register("existingUrls")}
              placeholder="Landing pages, blog URLs (comma-separated)"
              className="bg-background"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Additional context</Label>
            <Textarea
              {...register("additionalContext")}
              placeholder="Any other context for the AI..."
              className="bg-background min-h-16 resize-none text-sm"
            />
          </div>
        </div>
      )}
    </div>
  )
}
