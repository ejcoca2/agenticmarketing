"use client"

import Link from "next/link"
import { MoreHorizontal, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { trpc } from "@/lib/trpc/client"
import { campaignStatusStyles } from "@/lib/styles"

const STATUSES_WITH_DATES = ["scheduled", "active", "completed", "paused"] as const

function formatScheduleRange(schedule: { startDate: string; endDate: string }): string {
  const start = new Date(schedule.startDate)
  const end = new Date(schedule.endDate)
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }
  return `${start.toLocaleDateString("en-US", opts)} – ${end.toLocaleDateString("en-US", opts)}`
}

export function CampaignsList() {
  const { data: campaigns = [], isLoading } = trpc.campaigns.getAll.useQuery()

  if (isLoading) {
    return (
      <div className="grid gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl border border-border bg-card" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-3">
      {campaigns.map((campaign) => (
        <Link
          key={campaign.id}
          href={`/campaigns/${campaign.id}`}
          className="group flex items-center gap-4 rounded-xl border border-border bg-card px-5 py-4 transition-all hover:shadow-sm hover:border-primary/20"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-card-foreground group-hover:text-primary transition-colors">
                {campaign.name}
              </span>
              <Badge
                variant="outline"
                className={`text-xs capitalize ${campaignStatusStyles[campaign.status]}`}
              >
                {campaign.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {campaign.client} &middot; {campaign.platforms.join(", ")} &middot; {campaign.budget}
            </p>
          </div>
          <div className="flex flex-col items-end gap-0.5 shrink-0 text-xs text-muted-foreground">
            <span title="Created">Created {campaign.created}</span>
            {STATUSES_WITH_DATES.includes(campaign.status as (typeof STATUSES_WITH_DATES)[number]) &&
              campaign.schedule?.startDate &&
              campaign.schedule?.endDate && (
                <span title="Campaign dates">{formatScheduleRange(campaign.schedule)}</span>
              )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Campaign options</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Open Workspace</DropdownMenuItem>
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
              <DropdownMenuItem>Archive</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Link>
      ))}
    </div>
  )
}
