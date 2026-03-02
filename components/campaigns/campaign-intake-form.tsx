"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { trpc } from "@/lib/trpc/client"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { buildIntake } from "@/lib/campaign/build-intake"
import { intakeFormSchema, type IntakeFormSchema } from "@/lib/campaign/intake-form-schema"
import { IntakeFileUpload, type AssetWithContext } from "./intake-file-upload"
import { IntakeExtendedSection } from "./intake-extended-section"
import { IntakeBasicFields } from "./intake-basic-fields"
import { fetchAgentsPipeline } from "@/lib/api/fetch-agents"
import { parseDraftFromApiResponse } from "@/lib/types"
import type { CampaignDraft } from "@/lib/types"

export interface GeneratedPayload {
  draft: CampaignDraft
  intake: Record<string, unknown>
  clientId: string
  brandName: string
  channels: string[]
  budget?: string
}

interface CampaignIntakeFormProps {
  onNext: () => void
  onGenerated: (payload: GeneratedPayload) => void
  initialClientId?: string
  initialBrandName?: string
  initialIndustry?: string
}

export function CampaignIntakeForm({
  onNext,
  onGenerated,
  initialClientId = "",
  initialBrandName = "",
  initialIndustry = "SaaS",
}: CampaignIntakeFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [files, setFiles] = useState<AssetWithContext[]>([])

  const { data: clients = [] } = trpc.clients.getAll.useQuery()

  const form = useForm<IntakeFormSchema>({
    resolver: zodResolver(intakeFormSchema),
    defaultValues: {
      clientId: initialClientId,
      brandName: initialBrandName,
      industry: initialIndustry,
      objective: "brand_awareness",
      audience: "",
      budget: "",
      tone: "professional",
      offer: "",
      channels: [],
    },
  })

  const { register, handleSubmit, watch, setValue, formState } = form

  const onSubmit = async (values: IntakeFormSchema) => {
    setIsSubmitting(true)
    setError(null)
    try {
      const intake = buildIntake(values)
      const data = await fetchAgentsPipeline(intake as Record<string, unknown>)
      onGenerated({
        draft: parseDraftFromApiResponse(data),
        intake,
        clientId: values.clientId,
        brandName: values.brandName,
        channels: values.channels,
        budget: values.budget,
      })
      onNext()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-2xl">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-6">
          <h2 className="text-base font-semibold text-card-foreground">Campaign Brief</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Provide the details and our AI will generate a full campaign strategy and creative assets.
          </p>
        </div>

        <div className="flex flex-col gap-5">
          <IntakeBasicFields
            register={register}
            watch={watch}
            setValue={setValue}
            errors={formState.errors}
            clients={clients}
          />

          <IntakeExtendedSection register={register} watch={watch} setValue={setValue} />

          <div className="flex flex-col gap-2">
            <Label className="text-sm">Upload Brand Assets</Label>
            <IntakeFileUpload files={files} onFilesChange={setFiles} />
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button type="submit" disabled={isSubmitting} className="gap-1.5">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                Generate with AI
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-foreground/60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-foreground" />
                </span>
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}
