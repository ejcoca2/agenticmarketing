"use client"

import {
  Globe,
  Mail,
  DollarSign,
  CalendarDays,
  Megaphone,
  TrendingUp,
  BarChart3,
  Sparkles,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { Client, ClientCampaign } from "@/lib/data"
import { clientStatusStyles } from "@/lib/styles"

interface ClientOverviewProps {
  client: Client
  campaigns: ClientCampaign[]
}

export function ClientOverview({ client, campaigns }: ClientOverviewProps) {
  const activeCampaigns = campaigns.filter((c) => c.status === "active")
  const completedCampaigns = campaigns.filter((c) => c.status === "completed")
  const totalBudget = campaigns.reduce((sum, c) => {
    const num = parseInt(c.budget.replace(/[$,]/g, ""), 10)
    return sum + (isNaN(num) ? 0 : num)
  }, 0)
  const uniqueAgents = [...new Set(campaigns.flatMap((c) => c.aiAgents))]

  const stats = [
    {
      label: "Active Campaigns",
      value: activeCampaigns.length,
      icon: Megaphone,
      color: "text-primary bg-primary/10",
    },
    {
      label: "Completed",
      value: completedCampaigns.length,
      icon: TrendingUp,
      color: "text-emerald-600 bg-emerald-500/10",
    },
    {
      label: "Total Budget",
      value: `$${totalBudget.toLocaleString()}`,
      icon: BarChart3,
      color: "text-amber-600 bg-amber-500/10",
    },
    {
      label: "AI Agents Used",
      value: uniqueAgents.length,
      icon: Sparkles,
      color: "text-primary bg-primary/10",
    },
  ]

  return (
    <div className="flex flex-col gap-5">
      {/* Client Info Card */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
            {client.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold text-card-foreground">{client.name}</h2>
              <Badge variant="outline" className={`text-xs capitalize ${clientStatusStyles[client.status]}`}>
                {client.status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">{client.industry}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Globe className="h-3.5 w-3.5 shrink-0" />
            <a href={client.website} className="hover:text-primary transition-colors truncate">{client.website.replace("https://", "")}</a>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{client.contactEmail}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <DollarSign className="h-3.5 w-3.5 shrink-0" />
            <span>{client.monthlyBudget}/mo</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
            <span>Since {client.joinedDate}</span>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border bg-card px-4 py-3.5">
            <div className="flex items-center gap-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${stat.color}`}>
                <stat.icon className="h-3.5 w-3.5" />
              </div>
            </div>
            <p className="mt-2 text-xl font-semibold text-card-foreground tracking-tight">{stat.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
