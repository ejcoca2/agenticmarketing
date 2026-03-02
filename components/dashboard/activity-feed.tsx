"use client"

import Link from "next/link"
import { Sparkles, CheckCircle2, FileText, Send, Zap, UserPlus, CreditCard } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { trpc } from "@/lib/trpc/client"

const typeIcons: Record<string, LucideIcon> = {
  generated:  Sparkles,
  approved:   CheckCircle2,
  created:    FileText,
  published:  Send,
  optimized:  Zap,
  onboarding: UserPlus,
  billing:    CreditCard,
}

const typeColors: Record<string, string> = {
  generated:  "bg-primary/10 text-primary",
  approved:   "bg-emerald-500/10 text-emerald-600",
  created:    "bg-amber-500/10 text-amber-600",
  published:  "bg-sky-500/10 text-sky-600",
  optimized:  "bg-primary/10 text-primary",
  onboarding: "bg-violet-500/10 text-violet-600",
  billing:    "bg-emerald-500/10 text-emerald-600",
}

export function ActivityFeed() {
  const { data: activities = [], isLoading } = trpc.dashboard.getActivityFeed.useQuery()

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-card-foreground">Platform Activity</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Live feed across all clients and campaigns</p>
        </div>
        <Badge variant="secondary" className="text-xs">Live</Badge>
      </div>

      {isLoading ? (
        <div className="divide-y divide-border">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse bg-muted/30" />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-border">
          {activities.map((activity) => {
            const Icon = typeIcons[activity.type] ?? Sparkles
            return (
              <Link
                key={activity.id}
                href={`/clients/${activity.clientId}`}
                className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-accent/50"
              >
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${typeColors[activity.type]}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-card-foreground">{activity.title}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs font-medium text-primary">{activity.client}</span>
                    {activity.campaign && (
                      <>
                        <span className="text-xs text-muted-foreground">&middot;</span>
                        <span className="text-xs text-muted-foreground">{activity.campaign}</span>
                      </>
                    )}
                  </div>
                  {activity.agent && (
                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                      <Sparkles className="h-2.5 w-2.5" />
                      {activity.agent} Agent
                    </span>
                  )}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{activity.time}</span>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
