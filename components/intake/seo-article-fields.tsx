"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { UseFormRegister, FieldErrors } from "react-hook-form"
import type { SeoArticleIntake } from "@/lib/jobs/types"

interface Props {
  register: UseFormRegister<SeoArticleIntake>
  errors: FieldErrors<SeoArticleIntake>
}

export function SeoArticleFields({ register, errors }: Props) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label className="text-sm">Target keyword</Label>
        <Input {...register("keyword")} placeholder="e.g. best project management tools 2026" className="bg-background" />
        {errors.keyword && <p className="text-xs text-destructive">{errors.keyword.message}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <Label className="text-sm">Word count target</Label>
        <Input type="number" min={300} max={10000} {...register("wordCount", { valueAsNumber: true })} className="bg-background" />
      </div>
    </>
  )
}
