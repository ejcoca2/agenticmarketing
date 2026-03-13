"use client"

import { useState } from "react"
import { ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { trpc } from "@/lib/trpc/client"
import type { CampaignContext, CampaignJobType, CampaignIntakePayload, JobEntry } from "@/lib/campaign/campaign-intake-types"
import {
  campaignContextSchema,
  campaignIntakePayloadSchema,
  campaignStrategyJobConfigSchema,
  adCreativeBatchJobConfigSchema,
  socialContentBatchJobConfigSchema,
  emailSequenceJobConfigSchema,
  landingPageJobConfigSchema,
} from "@/lib/campaign/campaign-intake-schemas"
import { CAMPAIGN_JOB_TYPE_OPTIONS } from "@/lib/campaign/campaign-intake-types"
import { CampaignContextFields } from "./campaign-context-fields"
import { JobSelectionStep } from "./job-selection-step"
import { JobConfigPanel, getDefaultJobConfig } from "./job-config-panel"
import { cn } from "@/lib/utils"

export type { CampaignIntakePayload }

const DEFAULT_CONTEXT: CampaignContext = {
  campaignMode: "content_only",
  name: "",
  objective: "brand_awareness",
  audience: "",
  offer: "",
  toneOrConstraints: "",
  clientId: "",
}

interface CampaignIntakeFormProps {
  onNext: () => void
  onConfigured: (payload: CampaignIntakePayload) => void
  initialClientId?: string
}

export function CampaignIntakeForm({
  onNext,
  onConfigured,
  initialClientId = "",
}: CampaignIntakeFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [campaign, setCampaign] = useState<CampaignContext>({ ...DEFAULT_CONTEXT, clientId: initialClientId })
  const [selectedJobTypes, setSelectedJobTypes] = useState<CampaignJobType[]>([])
  const [jobConfigs, setJobConfigs] = useState<Partial<Record<CampaignJobType, unknown>>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [contextErrors, setContextErrors] = useState<Partial<Record<keyof CampaignContext, string>>>({})
  const [jobErrors, setJobErrors] = useState<Partial<Record<CampaignJobType, Record<string, string>>>>({})
  const [jobsError, setJobsError] = useState<string | null>(null)

  const { data: clients = [] } = trpc.clients.getAll.useQuery()

  const updateCampaign = (partial: Partial<CampaignContext>) => {
    setCampaign((prev) => ({ ...prev, ...partial }))
    setContextErrors({})
  }

  const updateJobConfig = (jobType: CampaignJobType, config: unknown) => {
    setJobConfigs((prev) => ({ ...prev, [jobType]: config }))
    setJobErrors((prev) => ({ ...prev, [jobType]: undefined }))
  }

  const ensureJobConfig = (jobType: CampaignJobType): unknown => {
    const existing = jobConfigs[jobType]
    const def = getDefaultJobConfig(jobType, campaign.offer)
    // If no config yet, create with campaign offer
    if (existing == null) {
      setJobConfigs((prev) => ({ ...prev, [jobType]: def }))
      return def
    }
    // If config exists but offer/offerTieIn is empty and campaign has offer, backfill so Step 1 offer appears in Step 3
    const offerFromStep1 = campaign.offer?.trim() ?? ""
    if (offerFromStep1 === "") return existing
    const c = existing as Record<string, unknown>
    if (jobType === "landing_page" && (c.offer == null || String(c.offer).trim() === "")) {
      const merged = { ...c, offer: offerFromStep1 }
      setJobConfigs((prev) => ({ ...prev, [jobType]: merged }))
      return merged
    }
    if (jobType === "social_content_batch" && (c.offerTieIn == null || String(c.offerTieIn).trim() === "")) {
      const merged = { ...c, offerTieIn: offerFromStep1 }
      setJobConfigs((prev) => ({ ...prev, [jobType]: merged }))
      return merged
    }
    return existing
  }

  const validateAndSubmit = () => {
    setSubmitError(null)
    setContextErrors({})
    setJobErrors({})
    setJobsError(null)

    const ctxResult = campaignContextSchema.safeParse(campaign)
    if (!ctxResult.success) {
      const fieldErrors = ctxResult.error.flatten().fieldErrors as Partial<Record<keyof CampaignContext, string[]>>
      setContextErrors(
        Object.fromEntries(
          Object.entries(fieldErrors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
        ) as Partial<Record<keyof CampaignContext, string>>
      )
      setSubmitError("Fix campaign context errors above.")
      return
    }

    if (selectedJobTypes.length === 0) {
      setJobsError("Select at least one job type.")
      setSubmitError("Select at least one job type.")
      return
    }

    const jobSchemas = {
      campaign_strategy: campaignStrategyJobConfigSchema,
      ad_creative_batch: adCreativeBatchJobConfigSchema,
      social_content_batch: socialContentBatchJobConfigSchema,
      email_sequence: emailSequenceJobConfigSchema,
      landing_page: landingPageJobConfigSchema,
    }

    const jobs: JobEntry[] = []
    let hasJobErrors = false
    for (const jobType of selectedJobTypes) {
      const config = ensureJobConfig(jobType) as Record<string, unknown>
      const schema = jobSchemas[jobType]
      const result = schema.safeParse(config)
      if (!result.success) {
        const fieldErrors = result.error.flatten().fieldErrors as Record<string, string[]>
        setJobErrors((prev) => ({
          ...prev,
          [jobType]: Object.fromEntries(
            Object.entries(fieldErrors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
          ),
        }))
        hasJobErrors = true
      } else {
        jobs.push({ jobType, config: result.data } as JobEntry)
      }
    }

    if (hasJobErrors) {
      setSubmitError("Fix errors in the job configurations below.")
      return
    }

    const payload: CampaignIntakePayload = {
      campaign: ctxResult.data,
      jobs,
    }
    const fullResult = campaignIntakePayloadSchema.safeParse(payload)
    if (!fullResult.success) {
      setSubmitError(fullResult.error.issues.map((e) => e.message).join(". ") || "Validation failed.")
      return
    }
    onConfigured(fullResult.data)
    onNext()
  }

  const canGoStep2 =
    campaign.name.trim().length > 0 &&
    campaign.audience.trim().length > 0 &&
    campaign.offer.trim().length > 0 &&
    campaign.toneOrConstraints.trim().length > 0
  const canSubmit = selectedJobTypes.length > 0

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {/* Step 1: Campaign context */}
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">1. Campaign context</h2>
          {step > 1 && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setStep(1)}>
              Edit
            </Button>
          )}
        </div>
        {step >= 1 && (
          <CampaignContextFields
            campaign={campaign}
            onChange={updateCampaign}
            errors={contextErrors}
            clients={clients}
          />
        )}
        {step === 1 && (
          <div className="mt-6 flex justify-end">
            <Button
              type="button"
              onClick={() => setStep(2)}
              disabled={!canGoStep2}
            >
              Next: Select jobs
            </Button>
          </div>
        )}
      </section>

      {/* Step 2: Job selection */}
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">2. Job selection</h2>
          {step > 2 && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setStep(2)}>
              Edit
            </Button>
          )}
        </div>
        {step >= 2 && (
          <>
            <JobSelectionStep
              selected={selectedJobTypes}
              onChange={setSelectedJobTypes}
              error={jobsError ?? undefined}
            />
            {step === 2 && (
              <div className="mt-6 flex justify-end">
                <Button
                  type="button"
                  onClick={() => setStep(3)}
                  disabled={selectedJobTypes.length === 0}
                >
                  Next: Configure jobs
                </Button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Step 3: Per-job config */}
      {step >= 3 && selectedJobTypes.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-base font-semibold text-foreground">3. Job configuration</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Configure each selected job. Only fields relevant to that job are shown.
          </p>
          <div className="space-y-4">
            {selectedJobTypes.map((jobType) => {
              const label = CAMPAIGN_JOB_TYPE_OPTIONS.find((o) => o.value === jobType)?.label ?? jobType
              const config = ensureJobConfig(jobType)
              const errors = jobErrors[jobType]
              return (
                <div
                  key={jobType}
                  className="rounded-lg border border-border bg-muted/30 overflow-hidden"
                >
                  <div className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-foreground">
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    {label}
                  </div>
                  <div className="border-t border-border bg-background px-4 py-4">
                    <JobConfigPanel
                      jobType={jobType}
                      campaignMode={campaign.campaignMode}
                      config={config as Parameters<typeof JobConfigPanel>[0]["config"]}
                      onChange={(c) => updateJobConfig(jobType, c)}
                      errors={errors}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {submitError && (
            <div className="mt-4 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-sm text-destructive">
              {submitError}
            </div>
          )}

          <div className="mt-6 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button type="button" onClick={validateAndSubmit} disabled={!canSubmit}>
              Save campaign configuration
            </Button>
          </div>
        </section>
      )}
    </div>
  )
}
