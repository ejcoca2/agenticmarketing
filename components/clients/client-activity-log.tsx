import {
  Megaphone,
  Image,
  Calendar,
  CreditCard,
  Sparkles,
} from "lucide-react"
import type { ActivityLogEntry } from "@/lib/data"

const typeConfig: Record<string, { icon: React.ElementType; color: string }> = {
  campaign: { icon: Megaphone, color: "bg-primary/10 text-primary" },
  asset: { icon: Image, color: "bg-amber-500/10 text-amber-600" },
  meeting: { icon: Calendar, color: "bg-sky-500/10 text-sky-600" },
  billing: { icon: CreditCard, color: "bg-emerald-500/10 text-emerald-600" },
  ai: { icon: Sparkles, color: "bg-primary/10 text-primary" },
}

interface ClientActivityLogProps {
  activities: ActivityLogEntry[]
}

export function ClientActivityLog({ activities }: ClientActivityLogProps) {
  if (activities.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card px-5 py-12 text-center">
        <p className="text-sm font-medium text-card-foreground">No activity yet</p>
        <p className="text-xs text-muted-foreground mt-1">Activity will appear here once campaigns start.</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-col divide-y divide-border">
        {activities.map((entry) => {
          const config = typeConfig[entry.type] || typeConfig.campaign
          const Icon = config.icon
          return (
            <div key={entry.id} className="flex items-start gap-3 px-5 py-3.5">
              <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${config.color}`}>
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-card-foreground">{entry.action}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{entry.description}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs text-muted-foreground">{entry.timestamp}</p>
                <p className="text-xs text-muted-foreground/70 mt-0.5">{entry.user}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
