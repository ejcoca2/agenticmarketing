"use client"

import { useState } from "react"
import { Eye, Image, Mail, Globe, Linkedin, Search } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { Campaign } from "@/lib/data"

export interface CampaignPreviewData {
  copy?: Record<string, unknown>
  creatives?: Record<string, unknown>
  intake?: Record<string, unknown>
  platforms: string[]
}

const PLATFORM_TO_COPY_KEY: Record<string, string> = {
  Meta: "meta_ads",
  "Google Ads": "google_search_ads",
  LinkedIn: "linkedin_ads",
  "Email Marketing": "email",
  TikTok: "meta_ads",
  "X (Twitter)": "x_ads",
  General: "meta_ads",
}

const PLATFORM_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Meta: Globe,
  "Google Ads": Search,
  LinkedIn: Linkedin,
  "Email Marketing": Mail,
  TikTok: Globe,
  "X (Twitter)": Globe,
}

interface AdVariant {
  headline?: string
  body?: string
  cta?: string
}

interface CampaignPlatformPreviewProps {
  campaign?: Campaign
  /** Use when previewing unsaved draft (e.g. in creation flow) */
  draft?: CampaignPreviewData
}

export function CampaignPlatformPreview({ campaign, draft: draftData }: CampaignPlatformPreviewProps) {
  const [openConcept, setOpenConcept] = useState<{ name?: string; description?: string; image_prompt?: string; image_url?: string } | null>(null)
  const platforms = campaign?.platforms ?? draftData?.platforms ?? []
  const copy = ((campaign?.copy ?? draftData?.copy) ?? {}) as Record<string, AdVariant[]>
  const creatives = ((campaign?.creatives ?? draftData?.creatives) ?? {}) as Record<string, unknown>
  const intake = (campaign?.intake ?? draftData?.intake) ?? {}
  const visualConcepts = (creatives.visual_concepts ?? []) as Array<{
    name?: string
    description?: string
    image_prompt?: string
    image_url?: string
  }>
  const brandKit = (intake as Record<string, unknown>).brandKit as { primaryColors?: string[]; fonts?: string[] } | undefined

  if (platforms.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">No platforms set for this campaign. Platform previews will appear here after generation.</p>
      </div>
    )
  }

  const hasAnyContent = Object.keys(copy).length > 0 || visualConcepts.length > 0
  if (!hasAnyContent) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 mb-2">
          <Eye className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-card-foreground">Platform Previews</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Generate with AI to produce ad copy and visual concepts. Previews will show per platform once content is generated.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Eye className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-card-foreground">Platform Previews</h3>
      </div>
      <p className="text-xs text-muted-foreground">
        See exactly what will be posted on each platform — copy, visuals, and brand styling.
      </p>
      <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
        {platforms.map((platform) => {
          const copyKey = PLATFORM_TO_COPY_KEY[platform] ?? platform.toLowerCase().replace(/\s/g, "_")
          let variants = (copy[copyKey] ?? []) as AdVariant[]
          if (variants.length === 0 && Object.keys(copy).length > 0) {
            const firstKeyWithContent = (Object.keys(copy) as string[]).find(
              (k) => Array.isArray(copy[k]) && (copy[k] as AdVariant[]).length > 0
            )
            if (firstKeyWithContent) variants = copy[firstKeyWithContent] as AdVariant[]
          }
          const Icon = PLATFORM_ICONS[platform] ?? Globe

          return (
            <div
              key={platform}
              className="rounded-xl border border-border bg-card overflow-hidden"
            >
              <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-2">
                <Icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-card-foreground">{platform}</span>
              </div>
              <div className="p-4 space-y-4">
                {/* Copy preview */}
                {variants.length > 0 ? (
                  <div className="space-y-3">
                    {variants.map((v, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-border bg-background p-3 text-sm"
                      >
                        {v.headline && (
                          <p className="font-semibold text-foreground">{v.headline}</p>
                        )}
                        {v.body && (
                          <p className="mt-1 text-muted-foreground whitespace-pre-wrap">{v.body}</p>
                        )}
                        {v.cta && (
                          <p className="mt-2 text-xs font-medium text-primary">{v.cta}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">No copy generated for this platform yet.</p>
                )}

                {/* Visual concepts */}
                {visualConcepts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Visual concepts</p>
                    <div className="flex flex-wrap gap-2">
                      {visualConcepts.map((vc, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setOpenConcept(vc)}
                          className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-2.5 py-1.5 text-left hover:bg-muted/50 transition-colors cursor-pointer overflow-hidden max-w-[180px]"
                        >
                          {vc.image_url ? (
                            <img
                              src={vc.image_url}
                              alt={vc.name ?? ""}
                              className="h-8 w-8 rounded object-cover shrink-0"
                            />
                          ) : (
                            <Image className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          )}
                          <span className="text-xs text-foreground truncate">{vc.name ?? `Concept ${i + 1}`}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Brand styling */}
                {(brandKit?.primaryColors?.length || brandKit?.fonts?.length) && (
                  <div className="space-y-2 pt-2 border-t border-border">
                    <p className="text-xs font-medium text-muted-foreground">Brand styling</p>
                    <div className="flex flex-wrap gap-2">
                      {brandKit.primaryColors?.map((c, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-1.5"
                          title={c}
                        >
                          <div
                            className="h-5 w-5 rounded border border-border"
                            style={{ backgroundColor: c }}
                          />
                          <span className="text-xs text-muted-foreground">{c}</span>
                        </div>
                      ))}
                      {brandKit.fonts?.map((f, i) => (
                        <span
                          key={i}
                          className="rounded bg-muted px-2 py-0.5 text-xs text-foreground"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <Dialog open={!!openConcept} onOpenChange={(open) => !open && setOpenConcept(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{openConcept?.name ?? "Visual concept"}</DialogTitle>
          </DialogHeader>
          {openConcept && (
            <div className="space-y-3 text-sm">
              {openConcept.image_url && (
                <div className="rounded-lg overflow-hidden border border-border bg-muted/30">
                  <img
                    src={openConcept.image_url}
                    alt={openConcept.name ?? "Concept"}
                    className="w-full max-h-72 object-contain"
                  />
                </div>
              )}
              {openConcept.description && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Description</p>
                  <p className="text-foreground whitespace-pre-wrap">{openConcept.description}</p>
                </div>
              )}
              {openConcept.image_prompt && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Image prompt</p>
                  <pre className="text-foreground whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-xs max-h-48 overflow-y-auto">
                    {openConcept.image_prompt}
                  </pre>
                </div>
              )}
              {!openConcept.description && !openConcept.image_prompt && !openConcept.image_url && (
                <p className="text-muted-foreground">No details for this concept.</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
