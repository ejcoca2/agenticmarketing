"use client"

import { useState } from "react"
import { ArrowLeft, Check } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { CampaignIntakeForm, type GeneratedPayload } from "@/components/campaigns/campaign-intake-form"
import { AIWorkspace } from "@/components/campaigns/ai-workspace"
import { CampaignPlatformPreview } from "@/components/campaigns/campaign-platform-preview"
import { cn } from "@/lib/utils"

const steps = [
  { id: 1, label: "Campaign Brief" },
  { id: 2, label: "AI Generation" },
]

interface CampaignCreationFlowProps {
  initialClientId?: string
  initialBrandName?: string
  initialIndustry?: string
  backHref?: string
  backLabel?: string
}

export function CampaignCreationFlow({
  initialClientId,
  initialBrandName,
  initialIndustry,
  backHref = "/campaigns",
  backLabel = "Back",
}: CampaignCreationFlowProps = {}) {
  const [currentStep, setCurrentStep] = useState(1)
  const [payload, setPayload] = useState<GeneratedPayload | null>(null)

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
        <h1 className="text-lg font-semibold tracking-tight text-foreground">New Campaign</h1>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-3">
        {steps.map((step, index) => (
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
            {index < steps.length - 1 && (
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

      {/* Step Content */}
      {currentStep === 1 && (
        <CampaignIntakeForm
          onNext={() => setCurrentStep(2)}
          onGenerated={(p) => setPayload(p)}
          initialClientId={initialClientId}
          initialBrandName={initialBrandName}
          initialIndustry={initialIndustry}
        />
      )}
      {currentStep === 2 && payload && (
        <div className="flex flex-col gap-6">
          <AIWorkspace
            draft={payload.draft}
            savePayload={{
              clientId: payload.clientId,
              intake: payload.intake,
              brandName: payload.brandName,
              channels: payload.channels,
              budget: payload.budget,
            }}
            editMode
          />
          <div className="rounded-xl border border-border bg-card p-5">
            <CampaignPlatformPreview
              draft={{
                copy: payload.draft.copy,
                creatives: payload.draft.creatives,
                intake: payload.intake as Record<string, unknown>,
                platforms: payload.channels,
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
