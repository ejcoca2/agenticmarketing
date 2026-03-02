"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Upload,
  Sparkles,
  Target,
  Users,
  Palette,
  Megaphone,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import type { Client } from "@/lib/data"

const steps = [
  { id: 1, label: "Objective", icon: Target },
  { id: 2, label: "Audience", icon: Users },
  { id: 3, label: "Creative", icon: Palette },
  { id: 4, label: "Platforms & Budget", icon: Megaphone },
]

const platforms = [
  { id: "meta", label: "Meta (Facebook & Instagram)" },
  { id: "google", label: "Google Ads" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "tiktok", label: "TikTok" },
  { id: "twitter", label: "X (Twitter)" },
  { id: "email", label: "Email Marketing" },
]

const objectives = [
  { value: "brand-awareness", label: "Brand Awareness", description: "Increase visibility and reach" },
  { value: "lead-generation", label: "Lead Generation", description: "Capture qualified leads" },
  { value: "conversions", label: "Conversions & Sales", description: "Drive purchases and sign-ups" },
  { value: "engagement", label: "Engagement", description: "Boost interactions and shares" },
  { value: "retargeting", label: "Retargeting", description: "Re-engage previous visitors" },
  { value: "product-launch", label: "Product Launch", description: "Launch a new product or feature" },
]

interface NewProjectFormProps {
  client: Client
}

export function NewProjectForm({ client }: NewProjectFormProps) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [selectedObjective, setSelectedObjective] = useState("")
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [isGenerated, setIsGenerated] = useState(false)

  function togglePlatform(id: string) {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    )
  }

  function handleGenerate() {
    setIsGenerating(true)
    setTimeout(() => {
      setIsGenerating(false)
      setIsGenerated(true)
    }, 2500)
  }

  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-muted-foreground"
          onClick={() => router.push(`/clients/${client.id}`)}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {client.name}
        </Button>
      </div>

      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          New Campaign for {client.name}
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Walk through each step and our AI agents will generate a full campaign.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2">
        {steps.map((step, index) => {
          const Icon = step.icon
          return (
            <div key={step.id} className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (step.id <= currentStep) setCurrentStep(step.id)
                }}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  currentStep === step.id
                    ? "bg-primary text-primary-foreground"
                    : currentStep > step.id
                      ? "bg-emerald-500/10 text-emerald-600 cursor-pointer"
                      : "bg-muted text-muted-foreground cursor-default"
                )}
              >
                {currentStep > step.id ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Icon className="h-3 w-3" />
                )}
                <span className="hidden sm:inline">{step.label}</span>
              </button>
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    "h-px w-6",
                    currentStep > step.id ? "bg-emerald-500/40" : "bg-border"
                  )}
                />
              )}
            </div>
          )
        })}
      </div>

      {/* Step Content */}
      <div className="mx-auto w-full max-w-2xl">
        {/* Step 1: Objective */}
        {currentStep === 1 && (
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold text-card-foreground">
              What is the campaign objective?
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Select the primary goal for this campaign.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {objectives.map((obj) => (
                <button
                  key={obj.value}
                  onClick={() => setSelectedObjective(obj.value)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border px-4 py-3.5 text-left transition-all",
                    selectedObjective === obj.value
                      ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                      : "border-border bg-background hover:border-primary/30"
                  )}
                >
                  <span className="text-sm font-medium text-card-foreground">{obj.label}</span>
                  <span className="text-xs text-muted-foreground mt-0.5">{obj.description}</span>
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <Label className="text-sm">Campaign Name</Label>
              <Input placeholder="e.g. Q2 Brand Awareness Blitz" className="bg-background" />
            </div>
            <div className="mt-5 flex justify-end">
              <Button
                onClick={() => setCurrentStep(2)}
                disabled={!selectedObjective}
                className="gap-1.5"
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Audience */}
        {currentStep === 2 && (
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold text-card-foreground">
              Define the target audience
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Help our AI agents understand who to reach.
            </p>
            <div className="mt-5 flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label className="text-sm">Audience Description</Label>
                <Textarea
                  placeholder="Describe your ideal customer: demographics, interests, pain points..."
                  className="bg-background min-h-24 resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label className="text-sm">Age Range</Label>
                  <Select>
                    <SelectTrigger className="bg-background w-full">
                      <SelectValue placeholder="Select range" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="18-24">18 - 24</SelectItem>
                      <SelectItem value="25-34">25 - 34</SelectItem>
                      <SelectItem value="35-44">35 - 44</SelectItem>
                      <SelectItem value="45-54">45 - 54</SelectItem>
                      <SelectItem value="55+">55+</SelectItem>
                      <SelectItem value="all">All Ages</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label className="text-sm">Geography</Label>
                  <Select>
                    <SelectTrigger className="bg-background w-full">
                      <SelectValue placeholder="Select region" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="us">United States</SelectItem>
                      <SelectItem value="na">North America</SelectItem>
                      <SelectItem value="eu">Europe</SelectItem>
                      <SelectItem value="apac">Asia Pacific</SelectItem>
                      <SelectItem value="global">Global</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label className="text-sm">Key Interests / Segments</Label>
                <Input
                  placeholder="e.g. fitness enthusiasts, remote workers, early adopters"
                  className="bg-background"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep(1)} className="gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
              <Button onClick={() => setCurrentStep(3)} className="gap-1.5">
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Creative */}
        {currentStep === 3 && (
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold text-card-foreground">
              Creative direction
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Guide the AI on tone, messaging, and brand assets.
            </p>
            <div className="mt-5 flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label className="text-sm">Tone of Voice</Label>
                  <Select>
                    <SelectTrigger className="bg-background w-full">
                      <SelectValue placeholder="Select tone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="casual">Casual & Friendly</SelectItem>
                      <SelectItem value="bold">Bold & Disruptive</SelectItem>
                      <SelectItem value="luxury">Luxury & Premium</SelectItem>
                      <SelectItem value="playful">Playful & Fun</SelectItem>
                      <SelectItem value="empathetic">Empathetic & Warm</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label className="text-sm">Content Format</Label>
                  <Select>
                    <SelectTrigger className="bg-background w-full">
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="static">Static Images</SelectItem>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="carousel">Carousel</SelectItem>
                      <SelectItem value="stories">Stories/Reels</SelectItem>
                      <SelectItem value="mixed">Mixed Formats</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label className="text-sm">Key Message / Offer</Label>
                <Textarea
                  placeholder="What is the core message? e.g. 30% off first purchase, free trial, limited release..."
                  className="bg-background min-h-20 resize-none"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label className="text-sm">Upload Brand Assets</Label>
                <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-border bg-background px-6 py-8 transition-colors hover:border-primary/40 hover:bg-accent/30 cursor-pointer">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Upload className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-card-foreground">
                        Drop files here or click to upload
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Logos, guidelines, images (PNG, JPG, PDF)
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep(2)} className="gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
              <Button onClick={() => setCurrentStep(4)} className="gap-1.5">
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Platforms & Budget */}
        {currentStep === 4 && !isGenerated && (
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold text-card-foreground">
              Platforms & budget
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Select where to run and how much to invest.
            </p>
            <div className="mt-5 flex flex-col gap-5">
              <div className="flex flex-col gap-3">
                <Label className="text-sm">Select Platforms</Label>
                <div className="grid grid-cols-2 gap-2.5">
                  {platforms.map((platform) => (
                    <label
                      key={platform.id}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm cursor-pointer transition-colors",
                        selectedPlatforms.includes(platform.id)
                          ? "border-primary bg-primary/5"
                          : "border-border bg-background hover:bg-accent/50"
                      )}
                    >
                      <Checkbox
                        checked={selectedPlatforms.includes(platform.id)}
                        onCheckedChange={() => togglePlatform(platform.id)}
                      />
                      <span className="text-card-foreground">{platform.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label className="text-sm">Total Budget</Label>
                  <Input placeholder="e.g. $10,000" className="bg-background" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label className="text-sm">Duration</Label>
                  <Select>
                    <SelectTrigger className="bg-background w-full">
                      <SelectValue placeholder="Select duration" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1w">1 Week</SelectItem>
                      <SelectItem value="2w">2 Weeks</SelectItem>
                      <SelectItem value="1m">1 Month</SelectItem>
                      <SelectItem value="3m">3 Months</SelectItem>
                      <SelectItem value="6m">6 Months</SelectItem>
                      <SelectItem value="ongoing">Ongoing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label className="text-sm">Additional Notes</Label>
                <Textarea
                  placeholder="Any special requirements, exclusions, or notes for the AI..."
                  className="bg-background min-h-20 resize-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-between">
              <Button variant="outline" onClick={() => setCurrentStep(3)} className="gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={isGenerating || selectedPlatforms.length === 0}
                className="gap-1.5"
              >
                {isGenerating ? (
                  <>
                    Generating...
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-foreground/60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-foreground" />
                    </span>
                  </>
                ) : (
                  <>
                    Generate with AI
                    <Sparkles className="h-3.5 w-3.5" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Success State */}
        {isGenerated && (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10">
              <Check className="h-7 w-7 text-emerald-600" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-card-foreground">Campaign Generated</h2>
            <p className="mt-1.5 text-sm text-muted-foreground max-w-sm mx-auto">
              Our AI agents have created a full campaign strategy, ad copy, and visual concepts for {client.name}.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {["Strategy Planner", "Ad Copywriter", "Visual Designer", "Audience Analyst"].map(
                (agent) => (
                  <span
                    key={agent}
                    className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                  >
                    <Sparkles className="h-3 w-3" />
                    {agent}
                  </span>
                )
              )}
            </div>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Button variant="outline" onClick={() => router.push(`/clients/${client.id}`)}>
                Back to Client
              </Button>
              <Button onClick={() => router.push("/campaigns/new")}>Open AI Workspace</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
