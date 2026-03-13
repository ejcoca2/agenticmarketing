"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { PLATFORMS } from "@/lib/jobs/config"
import { PAID_PLATFORMS, ORGANIC_PLATFORMS, AD_FORMATS } from "@/lib/campaign/campaign-intake-schemas"
import type { CampaignMode } from "@/lib/campaign/campaign-intake-types"
import type {
  CampaignJobType,
  CampaignStrategyJobConfig,
  AdCreativeBatchJobConfig,
  SocialContentBatchJobConfig,
  EmailSequenceJobConfig,
  LandingPageJobConfig,
} from "@/lib/campaign/campaign-intake-types"

type JobConfig =
  | CampaignStrategyJobConfig
  | AdCreativeBatchJobConfig
  | SocialContentBatchJobConfig
  | EmailSequenceJobConfig
  | LandingPageJobConfig

interface JobConfigPanelProps {
  jobType: CampaignJobType
  campaignMode: CampaignMode
  config: JobConfig
  onChange: (config: JobConfig) => void
  errors?: Record<string, string>
}

export function JobConfigPanel({ jobType, campaignMode, config, onChange, errors = {} }: JobConfigPanelProps) {
  const update = (partial: Partial<JobConfig>) => onChange({ ...config, ...partial })
  const isLaunchPlan = campaignMode === "launch_plan"

  if (jobType === "campaign_strategy") {
    const c = config as CampaignStrategyJobConfig
    const channels = c.channels ?? []
    const toggle = (ch: string) => {
      const next = channels.includes(ch) ? channels.filter((x) => x !== ch) : [...channels, ch]
      update({ channels: next })
    }
    return (
      <div className="flex flex-col gap-4">
        <Label className="text-sm font-medium">Channels</Label>
        <div className="grid grid-cols-2 gap-2">
          {PLATFORMS.map((p) => (
            <label key={p.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm cursor-pointer hover:bg-accent/50">
              <Checkbox checked={channels.includes(p.channel)} onCheckedChange={() => toggle(p.channel)} />
              <span>{p.channel}</span>
            </label>
          ))}
        </div>
        {errors.channels && <p className="text-xs text-destructive">{errors.channels}</p>}
        {isLaunchPlan && (
          <>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Budget (optional)</Label>
              <Input
                value={c.budget ?? ""}
                onChange={(e) => update({ budget: e.target.value })}
                placeholder="e.g. $5,000"
                className="bg-background"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">KPIs (optional)</Label>
              <Input
                value={c.kpis ?? ""}
                onChange={(e) => update({ kpis: e.target.value })}
                placeholder="e.g. CPA &lt; $50, ROAS &gt; 3x"
                className="bg-background"
              />
            </div>
          </>
        )}
      </div>
    )
  }

  if (jobType === "ad_creative_batch") {
    const c = config as AdCreativeBatchJobConfig
    const platforms = c.paidPlatforms ?? []
    const formatsList = c.formats ?? []
    const togglePlatform = (p: string) => {
      const next = platforms.includes(p) ? platforms.filter((x) => x !== p) : [...platforms, p]
      update({ paidPlatforms: next })
    }
    const toggleFormat = (f: string) => {
      const next = formatsList.includes(f) ? formatsList.filter((x) => x !== f) : [...formatsList, f]
      update({ formats: next })
    }
    return (
      <div className="flex flex-col gap-4">
        <Label className="text-sm font-medium">Paid platforms</Label>
        <div className="grid grid-cols-2 gap-2">
          {PAID_PLATFORMS.map((p) => (
            <label key={p.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm cursor-pointer hover:bg-accent/50">
              <Checkbox checked={platforms.includes(p.channel)} onCheckedChange={() => togglePlatform(p.channel)} />
              <span>{p.channel}</span>
            </label>
          ))}
        </div>
        {errors.paidPlatforms && <p className="text-xs text-destructive">{errors.paidPlatforms}</p>}
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Number of concepts</Label>
          <Input
            type="number"
            min={1}
            max={20}
            value={c.numConcepts}
            onChange={(e) => update({ numConcepts: parseInt(e.target.value, 10) || 1 })}
            className="bg-background"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Formats</Label>
          <div className="flex flex-wrap gap-2">
            {AD_FORMATS.map((f) => (
              <label key={f.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm cursor-pointer hover:bg-accent/50">
                <Checkbox checked={formatsList.includes(f.id)} onCheckedChange={() => toggleFormat(f.id)} />
                <span>{f.label}</span>
              </label>
            ))}
          </div>
          {errors.formats && <p className="text-xs text-destructive">{errors.formats}</p>}
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
          <Label className="text-sm">Generate visual assets</Label>
          <Switch checked={c.generateAssets} onCheckedChange={(v) => update({ generateAssets: v })} />
        </div>
        {c.generateAssets && (
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Visual asset guidelines (optional)</Label>
            <Textarea
              value={c.assetGuidelines ?? ""}
              onChange={(e) => update({ assetGuidelines: e.target.value })}
              placeholder="Desired style, mood, do's and don'ts, or outcome for AI-generated images..."
              className="bg-background min-h-16 resize-none"
            />
          </div>
        )}
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
          <Label className="text-sm">Include motion / video</Label>
          <Switch checked={c.includeMotion} onCheckedChange={(v) => update({ includeMotion: v })} />
        </div>
        {c.includeMotion && (
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Motion / video guidelines (optional)</Label>
            <Textarea
              value={c.motionGuidelines ?? ""}
              onChange={(e) => update({ motionGuidelines: e.target.value })}
              placeholder="Pace, style, desired outcome, or constraints for AI-generated video..."
              className="bg-background min-h-16 resize-none"
            />
          </div>
        )}
        {isLaunchPlan && (
          <>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Funnel stage (optional)</Label>
              <Input
                value={c.funnelStage ?? ""}
                onChange={(e) => update({ funnelStage: e.target.value })}
                placeholder="e.g. Awareness, Consideration"
                className="bg-background"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Targeting notes (optional)</Label>
              <Textarea
                value={c.targetingNotes ?? ""}
                onChange={(e) => update({ targetingNotes: e.target.value })}
                placeholder="Audience, interests, exclusions..."
                className="bg-background min-h-16 resize-none"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Placements (optional)</Label>
              <Input
                value={c.placements ?? ""}
                onChange={(e) => update({ placements: e.target.value })}
                placeholder="Feed, Stories, etc."
                className="bg-background"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Destination URL (optional)</Label>
              <Input
                value={c.destinationUrl ?? ""}
                onChange={(e) => update({ destinationUrl: e.target.value })}
                placeholder="https://..."
                className="bg-background"
              />
            </div>
          </>
        )}
      </div>
    )
  }

  if (jobType === "social_content_batch") {
    const c = config as SocialContentBatchJobConfig
    const platforms = c.organicPlatforms ?? []
    const toggle = (p: string) => {
      const next = platforms.includes(p) ? platforms.filter((x) => x !== p) : [...platforms, p]
      update({ organicPlatforms: next })
    }
    return (
      <div className="flex flex-col gap-4">
        <Label className="text-sm font-medium">Organic platforms</Label>
        <div className="grid grid-cols-2 gap-2">
          {ORGANIC_PLATFORMS.map((p) => (
            <label key={p.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm cursor-pointer hover:bg-accent/50">
              <Checkbox checked={platforms.includes(p.channel)} onCheckedChange={() => toggle(p.channel)} />
              <span>{p.channel}</span>
            </label>
          ))}
        </div>
        {errors.organicPlatforms && <p className="text-xs text-destructive">{errors.organicPlatforms}</p>}
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Number of posts</Label>
          <Input
            type="number"
            min={1}
            max={30}
            value={c.numPosts}
            onChange={(e) => update({ numPosts: parseInt(e.target.value, 10) || 1 })}
            className="bg-background"
          />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
          <Label className="text-sm">Include carousels</Label>
          <Switch checked={c.includeCarousels} onCheckedChange={(v) => update({ includeCarousels: v })} />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
          <Label className="text-sm">Include Reels / short video</Label>
          <Switch checked={c.includeReels} onCheckedChange={(v) => update({ includeReels: v })} />
        </div>
        {c.includeReels && (
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Reels / video guidelines (optional)</Label>
            <Textarea
              value={c.motionGuidelines ?? ""}
              onChange={(e) => update({ motionGuidelines: e.target.value })}
              placeholder="Pace, style, or desired outcome for short-form video..."
              className="bg-background min-h-16 resize-none"
            />
          </div>
        )}
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
          <Label className="text-sm">Generate visual assets</Label>
          <Switch checked={c.generateAssets} onCheckedChange={(v) => update({ generateAssets: v })} />
        </div>
        {c.generateAssets && (
          <div className="flex flex-col gap-2">
            <Label className="text-sm">Visual asset guidelines (optional)</Label>
            <Textarea
              value={c.assetGuidelines ?? ""}
              onChange={(e) => update({ assetGuidelines: e.target.value })}
              placeholder="Desired style, mood, or outcome for AI-generated images..."
              className="bg-background min-h-16 resize-none"
            />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Themes (optional)</Label>
          <Textarea
            value={c.themes ?? ""}
            onChange={(e) => update({ themes: e.target.value })}
            placeholder="Content themes or pillars..."
            className="bg-background min-h-16 resize-none"
          />
        </div>
        {isLaunchPlan && (
          <>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Cadence (optional)</Label>
              <Input
                value={c.cadence ?? ""}
                onChange={(e) => update({ cadence: e.target.value })}
                placeholder="e.g. 3x/week"
                className="bg-background"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Offer tie-in (optional)</Label>
              <Textarea
                value={c.offerTieIn ?? ""}
                onChange={(e) => update({ offerTieIn: e.target.value })}
                placeholder="How content ties to offer..."
                className="bg-background min-h-16 resize-none"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
              <Label className="text-sm">Repurposing</Label>
              <Switch checked={c.repurposingToggle ?? false} onCheckedChange={(v) => update({ repurposingToggle: v })} />
            </div>
          </>
        )}
      </div>
    )
  }

  if (jobType === "email_sequence") {
    const c = config as EmailSequenceJobConfig
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Goal</Label>
          <Textarea
            value={c.goal}
            onChange={(e) => update({ goal: e.target.value })}
            placeholder="e.g. Onboard new trial users, Re-engage churned subscribers..."
            className="bg-background min-h-16 resize-none"
          />
          {errors.goal && <p className="text-xs text-destructive">{errors.goal}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Sequence length (emails)</Label>
          <Input
            type="number"
            min={1}
            max={20}
            value={c.sequenceLength}
            onChange={(e) => update({ sequenceLength: parseInt(e.target.value, 10) || 1 })}
            className="bg-background"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Primary CTA</Label>
          <Input
            value={c.primaryCTA}
            onChange={(e) => update({ primaryCTA: e.target.value })}
            placeholder="e.g. Book a demo, Start free trial"
            className="bg-background"
          />
          {errors.primaryCTA && <p className="text-xs text-destructive">{errors.primaryCTA}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Segment (optional)</Label>
          <Input
            value={c.segment ?? ""}
            onChange={(e) => update({ segment: e.target.value })}
            placeholder="e.g. Trial users, Churned"
            className="bg-background"
          />
        </div>
        {isLaunchPlan && (
          <>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Schedule preferences (optional)</Label>
              <Textarea
                value={c.schedulePrefs ?? ""}
                onChange={(e) => update({ schedulePrefs: e.target.value })}
                placeholder="Send frequency, best days..."
                className="bg-background min-h-16 resize-none"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Segmentation rules (optional)</Label>
              <Textarea
                value={c.segmentationRules ?? ""}
                onChange={(e) => update({ segmentationRules: e.target.value })}
                placeholder="Rules for who gets which sequence..."
                className="bg-background min-h-16 resize-none"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">ESP target (optional)</Label>
              <Input
                value={c.espTarget ?? ""}
                onChange={(e) => update({ espTarget: e.target.value })}
                placeholder="e.g. Mailchimp, Klaviyo"
                className="bg-background"
              />
            </div>
          </>
        )}
      </div>
    )
  }

  if (jobType === "landing_page") {
    const c = config as LandingPageJobConfig
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Page goal</Label>
          <Textarea
            value={c.pageGoal}
            onChange={(e) => update({ pageGoal: e.target.value })}
            placeholder="e.g. Drive demo signups, Capture waitlist emails..."
            className="bg-background min-h-16 resize-none"
          />
          {errors.pageGoal && <p className="text-xs text-destructive">{errors.pageGoal}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Offer</Label>
          <Textarea
            value={c.offer}
            onChange={(e) => update({ offer: e.target.value })}
            placeholder="Core offer on this page..."
            className="bg-background min-h-16 resize-none"
          />
          {errors.offer && <p className="text-xs text-destructive">{errors.offer}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-sm">Proof points (optional)</Label>
          <Textarea
            value={c.proofPoints ?? ""}
            onChange={(e) => update({ proofPoints: e.target.value })}
            placeholder="Testimonials, stats, guarantees..."
            className="bg-background min-h-16 resize-none"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-sm">FAQs (optional)</Label>
          <Textarea
            value={c.faqs ?? ""}
            onChange={(e) => update({ faqs: e.target.value })}
            placeholder="Common questions to address..."
            className="bg-background min-h-16 resize-none"
          />
        </div>
        {isLaunchPlan && (
          <>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Conversion event name (optional)</Label>
              <Input
                value={c.conversionEventName ?? ""}
                onChange={(e) => update({ conversionEventName: e.target.value })}
                placeholder="e.g. form_submit"
                className="bg-background"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Form fields (optional)</Label>
              <Textarea
                value={c.formFields ?? ""}
                onChange={(e) => update({ formFields: e.target.value })}
                placeholder="Fields to collect..."
                className="bg-background min-h-16 resize-none"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-sm">Tracking notes (optional)</Label>
              <Textarea
                value={c.trackingNotes ?? ""}
                onChange={(e) => update({ trackingNotes: e.target.value })}
                placeholder="UTM, events..."
                className="bg-background min-h-16 resize-none"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
              <Label className="text-sm">A/B test plan</Label>
              <Switch checked={c.abTestPlanToggle ?? false} onCheckedChange={(v) => update({ abTestPlanToggle: v })} />
            </div>
          </>
        )}
      </div>
    )
  }

  return null
}

/** Default config per job type for initial state. Pass campaignOffer to inherit from Step 1. */
export function getDefaultJobConfig(jobType: CampaignJobType, campaignOffer?: string): JobConfig {
  const offer = campaignOffer ?? ""
  switch (jobType) {
    case "campaign_strategy":
      return { channels: [], budget: "", kpis: "" }
    case "ad_creative_batch":
      return {
        paidPlatforms: [],
        numConcepts: 5,
        formats: ["static"],
        generateAssets: true,
        includeMotion: false,
        funnelStage: "",
        targetingNotes: "",
        placements: "",
        destinationUrl: "",
      }
    case "social_content_batch":
      return {
        organicPlatforms: [],
        numPosts: 5,
        includeCarousels: false,
        includeReels: false,
        generateAssets: true,
        themes: "",
        cadence: "",
        offerTieIn: offer,
        repurposingToggle: false,
      }
    case "email_sequence":
      return {
        goal: "",
        sequenceLength: 3,
        primaryCTA: "",
        segment: "",
        schedulePrefs: "",
        segmentationRules: "",
        espTarget: "",
      }
    case "landing_page":
      return {
        pageGoal: "",
        offer,
        proofPoints: "",
        faqs: "",
        conversionEventName: "",
        formFields: "",
        trackingNotes: "",
        abTestPlanToggle: false,
      }
    default:
      return {} as JobConfig
  }
}
