"use client"

import { useState } from "react"
import { useForm, type UseFormRegister, type UseFormWatch, type UseFormSetValue } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, Sparkles } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { JOB_TYPE_OPTIONS, type JobType } from "@/lib/jobs/types"
import { jobIntakeSchema, type JobIntakeSchema } from "@/lib/jobs/schemas"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CAMPAIGN_MODES } from "@/lib/campaign/campaign-intake-types"
import { buildExecutionPlan } from "@/lib/campaign/execution-plan"
import { AGENT_DISPLAY_NAMES } from "@/lib/campaign/campaign-pipeline"

import { IntakeFileUpload, type AssetWithContext } from "@/components/campaigns/intake-file-upload"
import { SharedFields } from "./shared-fields"
import { CampaignFields } from "./campaign-fields"
import { AdCreativeFields } from "./ad-creative-fields"
import { SocialContentFields } from "./social-content-fields"
import { EmailSequenceFields } from "./email-sequence-fields"
import { LandingPageFields } from "./landing-page-fields"
import { SeoArticleFields } from "./seo-article-fields"

// ─── Execution plan types (wizard output) ─────────────────────────────────────

export interface ExecutionCampaign {
  name: string
  clientId?: string
  campaignMode?: string
  objective?: string
  audience?: string
  offer?: string
  toneOverride?: string
  constraints?: string
  /** Instructions for how the AI should use selected/uploaded assets. */
  assetsUsageNotes?: string
  /** New files uploaded in the Assets step (data URLs + context). */
  uploadedAssets?: { name: string; dataUrl: string; context: string }[]
}

export interface ReusedAssetsSelection {
  copy: string[]
  images: string[]
  motion: string[]
  audio: string[]
  concepts: string[]
}

export interface ExecutionPlanJob {
  jobType: JobType
  config: Record<string, unknown>
}

export interface ExecutionPlanPayload {
  campaign: ExecutionCampaign
  reusedAssets: ReusedAssetsSelection
  jobs: ExecutionPlanJob[]
}

interface JobIntakeFormProps {
  onGenerated: (payload: ExecutionPlanPayload) => void
  initialClientId?: string
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new Error("Failed to read file"))
    r.readAsDataURL(file)
  })
}

const DEFAULT_VALUES: Record<JobType, Partial<JobIntakeSchema>> = {
  campaign: { jobType: "campaign", budget: "", channels: [], generateAssets: true },
  ad_creative_batch: { jobType: "ad_creative_batch", platforms: [], numberOfConcepts: 5, includeMotion: false, generateAssets: true },
  social_content_batch: { jobType: "social_content_batch", platforms: [], numberOfPosts: 5, includeReels: false, generateAssets: true },
  email_sequence: { jobType: "email_sequence", sequenceLength: 3, goal: "", generateAssets: false },
  landing_page: { jobType: "landing_page", goal: "", offer: "", generateAssets: true },
  seo_article: { jobType: "seo_article", keyword: "", wordCount: 1500, generateAssets: false },
}

type WizardStep = 0 | 1 | 2 | 3 | 4 | 5

const WIZARD_STEP_LABELS = [
  "Campaign Basics",
  "Campaign Mode",
  "Select Job Types",
  "Reuse Existing Assets",
  "Configure Selected Jobs",
  "Review Plan",
] as const

export function JobIntakeForm({ onGenerated, initialClientId }: JobIntakeFormProps) {
  const [step, setStep] = useState<WizardStep>(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedJobTypes, setSelectedJobTypes] = useState<JobType[]>(["campaign"])
  const [campaignBasics, setCampaignBasics] = useState<ExecutionCampaign | null>(null)
  const [campaignMode, setCampaignMode] = useState<string>("")
  const [offer, setOffer] = useState<string>("")
  const [constraints, setConstraints] = useState<string>("")
  const [reusedAssets, setReusedAssets] = useState<ReusedAssetsSelection>({
    copy: [],
    images: [],
    motion: [],
    audio: [],
    concepts: [],
  })
  const [assetsUsageNotes, setAssetsUsageNotes] = useState("")
  const [uploadedAssetFiles, setUploadedAssetFiles] = useState<AssetWithContext[]>([])
  const [jobConfigs, setJobConfigs] = useState<Partial<Record<JobType, JobIntakeSchema>>>({})
  const [configureJobIndex, setConfigureJobIndex] = useState(0)

  const { data: clients = [] } = trpc.clients.getAll.useQuery()

  const form = useForm<JobIntakeSchema>({
    resolver: zodResolver(jobIntakeSchema) as any,
    defaultValues: {
      name: "",
      clientId: initialClientId,
      generateAssets: true,
      // We only care about base/shared fields here; per-job defaults are set when configuring jobs.
      jobType: "campaign",
      budget: "",
      channels: [],
    } as unknown as JobIntakeSchema,
  })

  const { register, watch, setValue, formState, reset, trigger, getValues, handleSubmit, setError: setFormError, clearErrors } = form

  const clientId = campaignBasics?.clientId ?? watch("clientId")
  const { data: assets = [] } = trpc.assets.getAll.useQuery(
    clientId ? { clientId } : undefined,
    { staleTime: 30_000, enabled: !!clientId }
  )
  const selectedClient = clients.find((c: { id: string }) => c.id === clientId)

  const currentJobType: JobType = selectedJobTypes[configureJobIndex] ?? "campaign"

  const handleToggleJobType = (jt: JobType) => {
    setSelectedJobTypes((prev) =>
      prev.includes(jt) ? prev.filter((x) => x !== jt) : [...prev, jt]
    )
  }

  const goToStep = async (next: WizardStep) => {
    // Step 0 → 1: validate campaign basics only
    if (step === 0 && next > 0) {
      const vals = getValues()
      const name = (vals.name ?? "").trim()
      if (!name) {
        setFormError("name", { type: "required", message: "Campaign name is required" })
        return
      }
      clearErrors("name")
      setCampaignBasics({
        name,
        clientId: vals.clientId,
        objective: vals.objective,
        audience: vals.targetAudience,
        offer: undefined,
        toneOverride: vals.toneOverride,
        constraints: undefined,
      })
    }
    // Step 1 → 2: merge mode, offer, constraints into campaign basics
    if (step === 1 && next > 1) {
      setCampaignBasics((prev) =>
        prev
          ? {
              ...prev,
              campaignMode: campaignMode || undefined,
              offer: offer || undefined,
              constraints: constraints || undefined,
            }
          : {
              name: "",
              campaignMode: campaignMode || undefined,
              offer: offer || undefined,
              constraints: constraints || undefined,
            }
      )
    }
    if (step === 2 && next > 2) {
      if (selectedJobTypes.length === 0) {
        setError("Select at least one job type before continuing.")
        return
      }
    }
    setError(null)
    setStep(next)
  }

  const handleSaveCurrentJobConfig = async () => {
    const ok = await trigger()
    if (!ok) return false
    const vals = getValues()
    setJobConfigs((prev) => ({ ...prev, [currentJobType]: vals }))
    return true
  }

  const handleNextJob = async () => {
    const saved = await handleSaveCurrentJobConfig()
    if (!saved) return
    const nextIndex = Math.min(configureJobIndex + 1, selectedJobTypes.length - 1)
    const nextJobType = selectedJobTypes[nextIndex]
    const existing = jobConfigs[nextJobType]
    reset(
      existing ?? ({
        name: campaignBasics?.name ?? "",
        clientId: campaignBasics?.clientId,
        objective: campaignBasics?.objective,
        targetAudience: campaignBasics?.audience,
        toneOverride: campaignBasics?.toneOverride,
        generateAssets: true,
        ...DEFAULT_VALUES[nextJobType],
        ...(nextJobType === "campaign" && campaignMode === "content_only" ? { budget: "N/A" } : {}),
      } as JobIntakeSchema)
    )
    setConfigureJobIndex(nextIndex)
  }

  const handlePrevJob = async () => {
    const saved = await handleSaveCurrentJobConfig()
    if (!saved) return
    const prevIndex = Math.max(configureJobIndex - 1, 0)
    const prevJobType = selectedJobTypes[prevIndex]
    const existing = jobConfigs[prevJobType]
    const base = existing ?? {
      name: campaignBasics?.name ?? "",
      clientId: campaignBasics?.clientId,
      objective: campaignBasics?.objective,
      targetAudience: campaignBasics?.audience,
      toneOverride: campaignBasics?.toneOverride,
      generateAssets: true,
      ...DEFAULT_VALUES[prevJobType],
    }
    const withBudget = prevJobType === "campaign" && campaignMode === "content_only"
      ? { ...base, budget: "N/A" }
      : base
    reset(withBudget as JobIntakeSchema)
    setConfigureJobIndex(prevIndex)
  }

  const handleConfirmPlan = async () => {
    setIsSubmitting(true)
    try {
      const basics = campaignBasics ?? {
        name: getValues().name ?? "",
        clientId: getValues().clientId,
        campaignMode,
        objective: getValues().objective,
        audience: getValues().targetAudience,
        offer,
        toneOverride: getValues().toneOverride,
        constraints,
      }
      const uploadedAssets =
        uploadedAssetFiles.length > 0
          ? await Promise.all(
              uploadedAssetFiles.map(async (asset) => {
                const dataUrl = await readFileAsDataUrl(asset.file)
                const description = asset.description?.trim() ?? ""
                const usage = asset.usage?.trim() ?? ""
                return {
                  name: asset.file.name,
                  dataUrl,
                  // Keep legacy context for compatibility; prefer usage, then description.
                  context: asset.context?.trim() || usage || description,
                  description: description || undefined,
                  usage: usage || undefined,
                  category: asset.category,
                  scope: asset.scope,
                }
              })
            )
          : undefined
      const plan: ExecutionPlanPayload = {
        campaign: {
          ...basics,
          assetsUsageNotes: assetsUsageNotes.trim() || undefined,
          uploadedAssets,
        },
        reusedAssets,
        jobs: selectedJobTypes.map((jobType) => ({
          jobType,
          config: (jobConfigs[jobType] ?? {}) as Record<string, unknown>,
        })),
      }
      onGenerated(plan)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-card-foreground">New Campaign Plan</h2>
        <p className="text-xs text-muted-foreground">
          Step {step + 1} of 6
        </p>
      </div>
      <div className="mb-4 flex items-center gap-2">
        {WIZARD_STEP_LABELS.map((label, idx) => (
          <div
            key={label}
            className={cn(
              "flex-1 h-1 rounded-full",
              idx <= step ? "bg-primary" : "bg-muted"
            )}
          />
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card p-6">
        {step === 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              goToStep(1)
            }}
            className="flex flex-col gap-5"
          >
            <SharedFields
              register={register}
              watch={watch}
              setValue={setValue}
              errors={formState.errors}
              clients={clients}
              campaignMode={campaignMode}
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button type="submit" className="gap-1.5">
                Next: Campaign mode
              </Button>
            </div>
          </form>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <p className="text-sm font-medium text-foreground mb-1">Campaign mode</p>
              <p className="text-xs text-muted-foreground">
                Choose whether this is content-only or a full launch plan. Add your main offer and any constraints.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Mode</label>
                <Select
                  value={campaignMode}
                  onValueChange={(v) => setCampaignMode(v)}
                >
                  <SelectTrigger className="bg-background border border-border rounded-md px-3 py-2 text-sm w-full">
                    <SelectValue placeholder="Select mode" />
                  </SelectTrigger>
                  <SelectContent>
                    {CAMPAIGN_MODES.map((mode) => (
                      <SelectItem key={mode.value} value={mode.value}>
                        {mode.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-foreground">Offer</label>
                <input
                  className="bg-background border border-border rounded-md px-3 py-2 text-sm"
                  placeholder="Describe your main offer"
                  value={offer}
                  onChange={(e) => setOffer(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">Constraints / guardrails</label>
              <textarea
                className="bg-background border border-border rounded-md px-3 py-2 text-sm min-h-16 resize-none"
                placeholder="Compliance rules, must / must-not statements, hard constraints..."
                value={constraints}
                onChange={(e) => setConstraints(e.target.value)}
              />
            </div>
            <div className="mt-4 flex justify-between">
              <Button type="button" variant="outline" onClick={() => goToStep(0)}>
                Back
              </Button>
              <Button type="button" onClick={() => goToStep(2)} className="gap-1.5">
                Next: Select jobs
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Select job types</p>
              <p className="text-xs text-muted-foreground">
                Choose one or more jobs this campaign should generate.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {JOB_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleToggleJobType(opt.value)}
                  className={cn(
                    "flex flex-col gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors",
                    selectedJobTypes.includes(opt.value)
                      ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                      : "border-border bg-background hover:bg-accent/50"
                  )}
                >
                  <span className="text-sm font-medium text-foreground">{opt.label}</span>
                  <span className="text-xs text-muted-foreground line-clamp-2">{opt.description}</span>
                </button>
              ))}
            </div>
            {error && (
              <div className="mt-2 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-xs text-destructive">
                {error}
              </div>
            )}
            <div className="mt-4 flex justify-between">
              <Button type="button" variant="outline" onClick={() => goToStep(1)}>
                Back
              </Button>
              <Button type="button" onClick={() => goToStep(3)} className="gap-1.5">
                Next: Assets
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <p className="text-sm font-medium text-foreground mb-1">Assets</p>
              <p className="text-xs text-muted-foreground">
                Reuse assets from the library and/or upload new files. Add a comment on how you’d like each asset used so the AI can apply it correctly.
              </p>
            </div>

            {/* How should these assets be used? (global note) */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">How should these assets be used?</label>
              <textarea
                value={assetsUsageNotes}
                onChange={(e) => setAssetsUsageNotes(e.target.value)}
                placeholder="e.g. Use brand colors only for hero images. Prefer existing product shots over AI-generated ones. Keep logo placement consistent across all formats."
                className="bg-background border border-border rounded-md px-3 py-2 text-sm min-h-20 resize-none w-full"
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Optional. Describe how the AI should use both library and uploaded assets in this campaign.
              </p>
            </div>

            {/* Reuse from library */}
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Reuse from library</p>
              {!clientId ? (
                <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-6 text-center">
                  <p className="text-sm text-muted-foreground">No client selected.</p>
                  <p className="text-xs text-muted-foreground mt-1">Go back to step 1 (Campaign Basics) and choose a client to see their asset library.</p>
                </div>
              ) : (
                <WizardAssetsSection
                  assets={assets}
                  reusedAssets={reusedAssets}
                  onChange={setReusedAssets}
                  clientName={selectedClient?.name}
                />
              )}
            </div>

            {/* Upload new assets */}
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Upload new assets</p>
              <p className="text-xs text-muted-foreground mb-3">
                Add logos, images, or reference files. You can add a comment per file for how the AI should use it.
              </p>
              <IntakeFileUpload
                files={uploadedAssetFiles}
                onFilesChange={setUploadedAssetFiles}
                accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.mp4,.mov,.svg,.doc,.docx"
              />
            </div>

            <div className="mt-4 flex justify-between">
              <Button type="button" variant="outline" onClick={() => goToStep(2)}>
                Back
              </Button>
              <Button type="button" onClick={async () => {
                const firstJob = selectedJobTypes[0]
                const existing = jobConfigs[firstJob]
                reset(
                  existing ?? ({
                    name: campaignBasics?.name ?? "",
                    clientId: campaignBasics?.clientId,
                    objective: campaignBasics?.objective,
                    targetAudience: campaignBasics?.audience,
                    toneOverride: campaignBasics?.toneOverride,
                    generateAssets: true,
                    ...DEFAULT_VALUES[firstJob],
                    ...(firstJob === "campaign" && campaignMode === "content_only" ? { budget: "N/A" } : {}),
                  } as JobIntakeSchema)
                )
                setConfigureJobIndex(0)
                goToStep(4)
              }} className="gap-1.5">
                Next: Configure jobs
              </Button>
            </div>
          </div>
        )}

        {step === 4 && (
          <form
            onSubmit={handleSubmit(() => handleNextJob())}
            className="flex flex-col gap-5"
          >
            <div>
              <p className="text-sm font-medium text-foreground mb-1">
                Configure jobs: {JOB_TYPE_OPTIONS.find((o) => o.value === currentJobType)?.label ?? currentJobType} ({configureJobIndex + 1} of {selectedJobTypes.length})
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                Configure each job’s specific settings. Campaign context from step 1 is shared across jobs.
              </p>
              {campaignBasics && (campaignMode || campaignBasics.objective || campaignBasics.offer) && (
                <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs">
                  <p className="font-medium text-foreground mb-1.5">Inherited from Campaign Basics</p>
                  <ul className="space-y-0.5 text-muted-foreground">
                    {campaignMode && (
                      <li><span className="text-foreground">Mode:</span> {campaignMode === "content_only" ? "Content only" : "Launch plan"}</li>
                    )}
                    {campaignBasics.objective && (
                      <li><span className="text-foreground">Goal / objective:</span> {campaignBasics.objective}</li>
                    )}
                    {campaignBasics.offer && (
                      <li><span className="text-foreground">Offer:</span> {campaignBasics.offer}</li>
                    )}
                    {campaignBasics.audience && (
                      <li><span className="text-foreground">Audience:</span> {campaignBasics.audience.slice(0, 60)}{campaignBasics.audience.length > 60 ? "…" : ""}</li>
                    )}
                  </ul>
                </div>
              )}
            </div>

            <JobSpecificFields
              jobType={currentJobType}
              register={register}
              watch={watch}
              setValue={setValue}
              errors={formState.errors}
              campaignMode={campaignMode}
              campaignBasics={campaignBasics}
            />

            {error && (
              <div className="mt-2 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2 text-xs text-destructive">
                {error}
              </div>
            )}

            <div className="mt-4 flex justify-between">
              <Button
                type="button"
                variant="outline"
                disabled={configureJobIndex === 0}
                onClick={handlePrevJob}
              >
                Previous job
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => goToStep(3)}>
                  Back
                </Button>
                {configureJobIndex < selectedJobTypes.length - 1 ? (
                  <Button type="button" onClick={handleNextJob} className="gap-1.5">
                    Next job
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={async () => {
                      const saved = await handleSaveCurrentJobConfig()
                      if (saved) goToStep(5)
                    }}
                    className="gap-1.5"
                  >
                    Review plan
                  </Button>
                )}
              </div>
            </div>
          </form>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-foreground mb-1">Review execution plan</p>
              <p className="text-xs text-muted-foreground">
                Confirm campaign context, jobs, reused assets, and which agent roles will run for each job.
              </p>
            </div>
            <ReviewPlanSection
              campaign={campaignBasics}
              clients={clients}
              selectedJobTypes={selectedJobTypes}
              jobConfigs={jobConfigs}
              reusedAssets={reusedAssets}
            />
            <div className="mt-4 flex justify-between">
              <Button type="button" variant="outline" onClick={() => goToStep(4)}>
                Back
              </Button>
              <Button type="button" onClick={handleConfirmPlan} disabled={isSubmitting} className="gap-1.5">
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving plan...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Confirm &amp; Save plan
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Renders job-specific fields based on the selected jobType. Avoids spaghetti conditionals in the main form. */
function JobSpecificFields({
  jobType,
  register,
  watch,
  setValue,
  errors,
  campaignMode,
  campaignBasics,
}: {
  jobType: JobType
  register: UseFormRegister<JobIntakeSchema>
  watch: UseFormWatch<JobIntakeSchema>
  setValue: UseFormSetValue<JobIntakeSchema>
  errors: Record<string, unknown>
  campaignMode?: string
  campaignBasics?: ExecutionCampaign | null
}) {
  switch (jobType) {
    case "campaign":
      return (
        <CampaignFields
          register={register as unknown as UseFormRegister<any>}
          watch={watch as unknown as UseFormWatch<any>}
          setValue={setValue as unknown as UseFormSetValue<any>}
          errors={errors as any}
          campaignMode={campaignMode}
        />
      )
    case "ad_creative_batch":
      return (
        <AdCreativeFields
          register={register as unknown as UseFormRegister<any>}
          watch={watch as unknown as UseFormWatch<any>}
          setValue={setValue as unknown as UseFormSetValue<any>}
          errors={errors as any}
        />
      )
    case "social_content_batch":
      return (
        <SocialContentFields
          register={register as unknown as UseFormRegister<any>}
          watch={watch as unknown as UseFormWatch<any>}
          setValue={setValue as unknown as UseFormSetValue<any>}
          errors={errors as any}
        />
      )
    case "email_sequence":
      return (
        <EmailSequenceFields
          register={register as unknown as UseFormRegister<any>}
          errors={errors as any}
        />
      )
    case "landing_page":
      return (
        <LandingPageFields
          register={register as unknown as UseFormRegister<any>}
          errors={errors as any}
        />
      )
    case "seo_article":
      return (
        <SeoArticleFields
          register={register as unknown as UseFormRegister<any>}
          errors={errors as any}
        />
      )
    default:
      return null
  }
}

function WizardAssetsSection({
  assets,
  reusedAssets,
  onChange,
  clientName,
}: {
  assets: Array<{ id: string; type: string; name: string }> | undefined
  reusedAssets: ReusedAssetsSelection
  onChange: (next: ReusedAssetsSelection) => void
  clientName?: string
}) {
  if (!assets || assets.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-6 text-center">
        <p className="text-sm text-muted-foreground">
          {clientName
            ? `No assets yet for ${clientName}. Save assets from campaigns to the library to reuse them here.`
            : "No assets found. Save assets from campaigns to the library (e.g. “Save to library” on a concept) to reuse them in future plans."}
        </p>
      </div>
    )
  }

  const toggle = (bucket: keyof ReusedAssetsSelection, id: string) => {
    const current = reusedAssets[bucket]
    const nextArr = current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    onChange({ ...reusedAssets, [bucket]: nextArr })
  }

  const byType = {
    copy: assets.filter((a) => a.type === "copy"),
    images: assets.filter((a) => a.type === "image"),
    motion: assets.filter((a) => a.type === "video" || a.type === "motion"),
    audio: assets.filter((a) => a.type === "audio"),
    concepts: assets.filter((a) => a.type === "concept"),
  } as const

  const renderGroup = (label: string, bucket: keyof ReusedAssetsSelection, list: typeof assets) => {
    if (!list || list.length === 0) return null
    return (
      <div className="space-y-2">
        <p className="text-xs font-medium text-foreground">{label}</p>
        <div className="space-y-1.5">
          {list.map((a) => (
            <label key={a.id} className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-xs cursor-pointer hover:bg-accent/50">
              <Checkbox
                checked={reusedAssets[bucket].includes(a.id)}
                onCheckedChange={() => toggle(bucket, a.id)}
              />
              <span className="truncate">{a.name}</span>
            </label>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {clientName && (
        <p className="text-xs font-medium text-foreground">Assets for {clientName}</p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {renderGroup("Copy", "copy", byType.copy)}
        {renderGroup("Images", "images", byType.images)}
        {renderGroup("Motion / video", "motion", byType.motion)}
        {renderGroup("Audio", "audio", byType.audio)}
        {renderGroup("Concepts / prompts", "concepts", byType.concepts)}
      </div>
    </div>
  )
}

function ReviewPlanSection({
  campaign,
  clients,
  selectedJobTypes,
  jobConfigs,
  reusedAssets,
}: {
  campaign: ExecutionCampaign | null
  clients: Array<{ id: string; name?: string }>
  selectedJobTypes: JobType[]
  jobConfigs: Partial<Record<JobType, JobIntakeSchema>>
  reusedAssets: ReusedAssetsSelection
}) {
  const clientName =
    campaign?.clientId != null
      ? clients.find((c) => c.id === campaign.clientId)?.name ?? campaign.clientId
      : undefined

  return (
    <div className="space-y-4 text-xs">
      <div>
        <p className="font-semibold text-foreground mb-1">Campaign context</p>
        {campaign ? (
          <ul className="space-y-0.5">
            <li><span className="font-medium">Name:</span> {campaign.name}</li>
            {campaign.clientId != null && campaign.clientId !== "" && (
              <li><span className="font-medium">Client:</span> {clientName ?? campaign.clientId}</li>
            )}
            {campaign.campaignMode && <li><span className="font-medium">Mode:</span> {campaign.campaignMode}</li>}
            {campaign.objective && <li><span className="font-medium">Objective:</span> {campaign.objective}</li>}
            {campaign.audience && <li><span className="font-medium">Audience:</span> {campaign.audience}</li>}
            {campaign.offer && <li><span className="font-medium">Offer:</span> {campaign.offer}</li>}
            {campaign.toneOverride && <li><span className="font-medium">Tone:</span> {campaign.toneOverride}</li>}
            {campaign.constraints && <li><span className="font-medium">Constraints:</span> {campaign.constraints}</li>}
          </ul>
        ) : (
          <p className="text-muted-foreground">No basics captured yet.</p>
        )}
      </div>

      <div>
        <p className="font-semibold text-foreground mb-1">Selected jobs</p>
        {selectedJobTypes.length === 0 ? (
          <p className="text-muted-foreground">No jobs selected.</p>
        ) : (
          <ul className="space-y-0.5">
            {selectedJobTypes.map((jt) => (
              <li key={jt}>
                <span className="font-medium">
                  {JOB_TYPE_OPTIONS.find((o) => o.value === jt)?.label ?? jt}
                </span>
                {jobConfigs[jt] && (
                  <span className="text-muted-foreground"> — configured</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <p className="font-semibold text-foreground mb-1">Reused assets</p>
        {(["copy", "images", "motion", "audio", "concepts"] as const).every(
          (bucket) => reusedAssets[bucket].length === 0
        ) && !campaign?.assetsUsageNotes && !(campaign?.uploadedAssets?.length) ? (
          <p className="text-muted-foreground">No assets selected. The AI will create everything from scratch.</p>
        ) : (
          <ul className="space-y-0.5">
            {campaign?.assetsUsageNotes && (
              <li><span className="font-medium">Usage notes:</span> {campaign.assetsUsageNotes}</li>
            )}
            {campaign?.uploadedAssets && campaign.uploadedAssets.length > 0 && (
              <li><span className="font-medium">Uploaded:</span> {campaign.uploadedAssets.length} file(s)</li>
            )}
            {reusedAssets.copy.length > 0 && (
              <li><span className="font-medium">Copy:</span> {reusedAssets.copy.length} selected</li>
            )}
            {reusedAssets.images.length > 0 && (
              <li><span className="font-medium">Images:</span> {reusedAssets.images.length} selected</li>
            )}
            {reusedAssets.motion.length > 0 && (
              <li><span className="font-medium">Motion / video:</span> {reusedAssets.motion.length} selected</li>
            )}
            {reusedAssets.audio.length > 0 && (
              <li><span className="font-medium">Audio:</span> {reusedAssets.audio.length} selected</li>
            )}
            {reusedAssets.concepts.length > 0 && (
              <li><span className="font-medium">Concepts / prompts:</span> {reusedAssets.concepts.length} selected</li>
            )}
          </ul>
        )}
      </div>

      <div>
        <p className="font-semibold text-foreground mb-1">Agent roles per job</p>
        <p className="text-muted-foreground mb-2">
          The following agents will run for each job when you execute this plan. No agents run during intake.
        </p>
        {selectedJobTypes.length === 0 ? (
          <p className="text-muted-foreground">No jobs selected.</p>
        ) : (
          <ul className="space-y-2">
            {(() => {
              const payload = {
                campaign: campaign ?? { name: "" },
                reusedAssets,
                jobs: selectedJobTypes.map((jt) => ({
                  jobType: jt,
                  config: (jobConfigs[jt] ?? {}) as Record<string, unknown>,
                })),
              }
              const plan = buildExecutionPlan(payload)
              return plan.jobs.map((job) => (
                <li key={job.jobType} className="rounded-md border border-border bg-muted/30 px-3 py-2">
                  <span className="font-medium text-foreground">
                    {JOB_TYPE_OPTIONS.find((o) => o.value === job.jobType)?.label ?? job.jobType}
                  </span>
                  <span className="text-muted-foreground ml-1">
                    — {job.roles.map((id) => AGENT_DISPLAY_NAMES[id] ?? id).join(", ")}
                  </span>
                </li>
              ))
            })()}
          </ul>
        )}
      </div>
    </div>
  )
}

