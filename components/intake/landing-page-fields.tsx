"use client"

import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { UseFormRegister, FieldErrors } from "react-hook-form"
import type { LandingPageIntake } from "@/lib/jobs/types"

interface Props {
  register: UseFormRegister<LandingPageIntake>
  errors: FieldErrors<LandingPageIntake>
}

export function LandingPageFields({ register, errors }: Props) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label className="text-sm">Goal</Label>
        <Textarea
          {...register("goal")}
          placeholder="e.g. Drive demo signups, Capture emails for waitlist..."
          className="bg-background min-h-16 resize-none"
        />
        {errors.goal && <p className="text-xs text-destructive">{errors.goal.message}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <Label className="text-sm">Offer</Label>
        <Textarea
          {...register("offer")}
          placeholder="e.g. Free 14-day trial, 30% launch discount..."
          className="bg-background min-h-16 resize-none"
        />
        {errors.offer && <p className="text-xs text-destructive">{errors.offer.message}</p>}
      </div>
    </>
  )
}
