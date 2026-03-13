"use client"

import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { PLATFORMS } from "@/lib/jobs/config"
import type { UseFormRegister, UseFormWatch, UseFormSetValue, FieldErrors } from "react-hook-form"
import type { SocialContentBatchIntake } from "@/lib/jobs/types"

interface Props {
  register: UseFormRegister<SocialContentBatchIntake>
  watch: UseFormWatch<SocialContentBatchIntake>
  setValue: UseFormSetValue<SocialContentBatchIntake>
  errors: FieldErrors<SocialContentBatchIntake>
}

export function SocialContentFields({ register, watch, setValue, errors }: Props) {
  const platforms = watch("platforms") ?? []
  const toggle = (p: string) => {
    const next = platforms.includes(p) ? platforms.filter((x) => x !== p) : [...platforms, p]
    setValue("platforms", next)
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        <Label className="text-sm">Platforms</Label>
        <div className="grid grid-cols-2 gap-2.5">
          {PLATFORMS.map((p) => (
            <label key={p.id} className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 text-sm cursor-pointer hover:bg-accent/50">
              <Checkbox checked={platforms.includes(p.channel)} onCheckedChange={() => toggle(p.channel)} />
              <span>{p.channel}</span>
            </label>
          ))}
        </div>
        {errors.platforms && <p className="text-xs text-destructive">Select at least one platform</p>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Number of posts</Label>
          <Input type="number" min={1} max={30} {...register("numberOfPosts", { valueAsNumber: true })} className="bg-background" />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
          <Label className="text-sm">Include Reels / short video</Label>
          <Switch checked={watch("includeReels")} onCheckedChange={(v) => setValue("includeReels", v)} />
        </div>
      </div>
    </>
  )
}
