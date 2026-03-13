"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { UseFormRegister, FieldErrors } from "react-hook-form"
import type { EmailSequenceIntake } from "@/lib/jobs/types"

interface Props {
  register: UseFormRegister<EmailSequenceIntake>
  errors: FieldErrors<EmailSequenceIntake>
}

export function EmailSequenceFields({ register, errors }: Props) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label className="text-sm">Goal</Label>
        <Textarea
          {...register("goal")}
          placeholder="e.g. Onboard new trial users, Re-engage churned subscribers..."
          className="bg-background min-h-16 resize-none"
        />
        {errors.goal && <p className="text-xs text-destructive">{errors.goal.message}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <Label className="text-sm">Sequence length (emails)</Label>
        <Input type="number" min={1} max={20} {...register("sequenceLength", { valueAsNumber: true })} className="bg-background" />
      </div>
    </>
  )
}
