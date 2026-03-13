"use client"

import { useState } from "react"
import { ArrowLeft, Check } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { JobIntakeForm, type ExecutionPlanPayload } from "@/components/intake"
import { JOB_TYPE_OPTIONS } from "@/lib/jobs/types"
import { OBJECTIVES } from "@/lib/jobs/config"
import { useCampaignMutations } from "@/lib/hooks/use-campaign-mutations"
import { cn } from "@/lib/utils"

/** Map execution plan (from intake wizard) to API create input. */
function executionPlanToCreateInput(plan: ExecutionPlanPayload) {
  const platforms: string[] = []
  for (const job of plan.jobs) {
    const config = job.config as Record<string, unknown>
    if (job.jobType === "campaign" && Array.isArray(config.channels)) {
      platforms.push(...(config.channels as string[]))
    }
    if (job.jobType === "ad_creative_batch" && Array.isArray(config.platforms)) {
      platforms.push(...(config.platforms as string[]))
    }
    if (job.jobType === "social_content_batch" && Array.isArray(config.platforms)) {
      platforms.push(...(config.platforms as string[]))
    }
  }
  const budgetJob = plan.jobs.find((j) => j.jobType === "campaign")
  const rawBudget = (budgetJob?.config as Record<string, unknown>)?.budget as string | undefined
  const budget = (rawBudget?.trim() && rawBudget?.trim() !== "N/A") ? rawBudget.trim() : "$0"

  return {
    clientId: plan.campaign.clientId ?? "",
    name: plan.campaign.name,
    intake: {
      campaign: plan.campaign,
      jobs: plan.jobs,
      reusedAssets: plan.reusedAssets,
    } as Record<string, unknown>,
    platforms: Array.from(new Set(platforms)).length > 0 ? Array.from(new Set(platforms)) : ["General"],
    budget: budget ?? "$0",
    strategy: {},
    copy: {},
    creatives: {},
    review: undefined as Record<string, unknown> | undefined,
  }
}

interface CampaignCreationFlowProps {
  initialClientId?: string
  initialBrandName?: string
  initialIndustry?: string
  backHref?: string
  backLabel?: string
}

const STEPS = [
  { id: 1, label: "Plan (wizard)" },
  { id: 2, label: "Review & create" },
]

export function CampaignCreationFlow({
  initialClientId,
  backHref = "/campaigns",
  backLabel = "Back",
}: CampaignCreationFlowProps = {}) {
  const [currentStep, setCurrentStep] = useState(1)
  const [plan, setPlan] = useState<ExecutionPlanPayload | null>(null)

  const { createMutation, saveError, setSaveError, isSaving } = useCampaignMutations()

  const canCreate = plan && !!plan.campaign.clientId && plan.campaign.name.trim().length > 0

  const handleCreate = () => {
    if (!plan || !canCreate) return
    setSaveError(null)
    const input = executionPlanToCreateInput(plan)
    createMutation.mutate(input)
  }

  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8">
      <div className="flex items-center gap-3">
        <Link href={backHref}>
          <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Button>
        </Link>
        <div className="h-4 w-px bg-border" />
        <h1 className="text-lg font-semibold tracking-tight text-foreground">New campaign</h1>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-3">
        {STEPS.map((step, index) => (
          <div key={step.id} className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (step.id < currentStep) setCurrentStep(step.id)
              }}
              className={cn(
                "flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                currentStep === step.id
                  ? "bg-primary text-primary-foreground"
                  : currentStep > step.id
                    ? "bg-emerald-500/10 text-emerald-600 cursor-pointer"
                    : "bg-muted text-muted-foreground"
              )}
            >
              {currentStep > step.id ? (
                <Check className="h-3 w-3" />
              ) : (
                <span>{step.id}</span>
              )}
              {step.label}
            </button>
            {index < STEPS.length - 1 && (
              <div
                className={cn(
                  "h-px w-8",
                  currentStep > step.id ? "bg-emerald-500/40" : "bg-border"
                )}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Full 5-step intake wizard (Campaign Basics → Job Types → Reuse Assets → Configure Jobs → Review Plan) */}
      {currentStep === 1 && (
        <JobIntakeForm
          initialClientId={initialClientId}
          onGenerated={(p) => {
            setPlan(p)
            setCurrentStep(2)
          }}
        />
      )}

      {/* Step 2: Review execution plan and create campaign (no agents run yet) */}
      {currentStep === 2 && plan && (
        <div className="rounded-xl border border-border bg-card p-6 max-w-2xl">
          <h2 className="text-base font-semibold text-foreground mb-2">Review plan</h2>
          <p className="text-sm text-muted-foreground mb-4">
            <strong>{plan.campaign.name}</strong> — {plan.jobs.length} job{plan.jobs.length !== 1 ? "s" : ""} selected.
            Create the campaign to save it as a draft; you can then run AI generation from the campaign page.
          </p>
          <dl className="space-y-2 text-sm mb-6">
            <div>
              <dt className="font-medium text-muted-foreground">Objective</dt>
              <dd className="text-foreground">
                {OBJECTIVES.find((o) => o.value === plan.campaign.objective)?.label ?? plan.campaign.objective ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-muted-foreground">Target audience</dt>
              <dd className="text-foreground">{plan.campaign.audience || "—"}</dd>
            </div>
            <div>
              <dt className="font-medium text-muted-foreground">Offer</dt>
              <dd className="text-foreground">{plan.campaign.offer || "—"}</dd>
            </div>
            <div>
              <dt className="font-medium text-muted-foreground">Tone / constraints</dt>
              <dd className="text-foreground">{plan.campaign.toneOverride || plan.campaign.constraints || "—"}</dd>
            </div>
            <div>
              <dt className="font-medium text-muted-foreground">Jobs</dt>
              <dd className="text-foreground">
                <ul className="list-disc list-inside mt-1">
                  {plan.jobs.map((j) => (
                    <li key={j.jobType}>
                      {JOB_TYPE_OPTIONS.find((o) => o.value === j.jobType)?.label ?? j.jobType}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
            {([plan.reusedAssets.copy, plan.reusedAssets.images, plan.reusedAssets.motion, plan.reusedAssets.audio, plan.reusedAssets.concepts].some((a) => a.length > 0)) && (
              <div>
                <dt className="font-medium text-muted-foreground">Reused assets</dt>
                <dd className="text-foreground">
                  {[
                    plan.reusedAssets.copy.length > 0 && `${plan.reusedAssets.copy.length} copy`,
                    plan.reusedAssets.images.length > 0 && `${plan.reusedAssets.images.length} images`,
                    plan.reusedAssets.motion.length > 0 && `${plan.reusedAssets.motion.length} motion/video`,
                    plan.reusedAssets.audio.length > 0 && `${plan.reusedAssets.audio.length} audio`,
                    plan.reusedAssets.concepts.length > 0 && `${plan.reusedAssets.concepts.length} concepts`,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </dd>
              </div>
            )}
          </dl>

          {saveError && (
            <p className="text-sm text-destructive mb-4">{saveError}</p>
          )}
          {!plan.campaign.clientId && (
            <p className="text-sm text-muted-foreground mb-4">
              Select a client in the wizard (Campaign Basics) to create and save this campaign.
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentStep(1)}
            >
              Edit plan
            </Button>
            <Button
              type="button"
              disabled={!canCreate || isSaving}
              onClick={handleCreate}
            >
              {isSaving ? "Creating…" : "Create campaign"}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
