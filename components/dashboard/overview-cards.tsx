"use client"

import { Users, Megaphone, DollarSign, Bot, TrendingUp, TrendingDown } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { trpc } from "@/lib/trpc/client"

const iconMap: Record<string, LucideIcon> = {
  users:      Users,
  megaphone:  Megaphone,
  dollarSign: DollarSign,
  bot:        Bot,
}

export function OverviewCards() {
  const { data: stats = [], isLoading } = trpc.dashboard.getOverviewStats.useQuery()

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-xl border border-border bg-card" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = iconMap[stat.iconKey] ?? Bot
        return (
          <div
            key={stat.title}
            className="group relative overflow-hidden rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md"
          >
            <div className="absolute top-0 right-0 h-24 w-24 -translate-y-4 translate-x-4 rounded-full bg-primary/5 transition-transform group-hover:scale-110" />
            <div className="relative flex items-start justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground">{stat.title}</span>
                <span className="text-2xl font-semibold tracking-tight text-card-foreground">{stat.value}</span>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                <Icon className="h-4 w-4 text-primary" />
              </div>
            </div>
            <div className="relative mt-3 flex items-center gap-1.5">
              {stat.trend === "up" ? (
                <TrendingUp className="h-3 w-3 text-emerald-600" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500" />
              )}
              <span
                className={cn(
                  "text-xs font-medium",
                  stat.trend === "up" ? "text-emerald-600" : "text-red-500"
                )}
              >
                {stat.change}
              </span>
              <span className="text-xs text-muted-foreground">{stat.description}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
