"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Plus, FolderOpen, Users, BarChart3, Sparkles, FileStack } from "lucide-react"
import { trpc } from "@/lib/trpc/client"

const platformActions = [
  {
    label: "Onboard Client",
    description: "Start a new client relationship",
    href: "/clients",
    icon: Users,
    accent: "bg-primary/10 text-primary",
  },
  {
    label: "New Campaign",
    description: "Launch a campaign for any client",
    href: "/campaigns/new",
    icon: Plus,
    accent: "bg-emerald-500/10 text-emerald-600",
  },
  {
    label: "Common Library",
    description: "Templates & assets for all clients",
    href: "/assets?scope=common",
    icon: FileStack,
    accent: "bg-amber-500/10 text-amber-600",
  },
  {
    label: "Platform Analytics",
    description: "Cross-client performance overview",
    href: "/analytics",
    icon: BarChart3,
    accent: "bg-sky-500/10 text-sky-600",
  },
]

export function QuickActions() {
  const router = useRouter()
  const { data: recentClients = [] } = trpc.dashboard.getRecentClients.useQuery()

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h3 className="text-sm font-semibold text-card-foreground">Platform Actions</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Manage Modern Marketing operations</p>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          {platformActions.map((action) => (
            <Link
              key={action.label}
              href={action.href}
              className="group flex flex-col gap-2 rounded-lg border border-border bg-background p-3.5 transition-all hover:border-primary/30 hover:shadow-sm"
            >
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${action.accent}`}>
                <action.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-card-foreground">{action.label}</p>
                <p className="text-xs text-muted-foreground">{action.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-card-foreground">Jump to Client</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">Recently active clients</p>
        </div>
        <div className="flex flex-col divide-y divide-border">
          {recentClients.map((client) => (
            <div
              key={client.id}
              role="button"
              tabIndex={0}
              onClick={() => router.push(`/clients/${client.id}`)}
              onKeyDown={(e) => e.key === "Enter" && router.push(`/clients/${client.id}`)}
              className="flex cursor-pointer items-center gap-3 px-5 py-3 transition-colors hover:bg-accent/50"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                {client.initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-card-foreground truncate">{client.name}</p>
              </div>
              <Link
                href={`/clients/${client.id}/new-project`}
                onClick={(e) => e.stopPropagation()}
                className="flex h-7 items-center gap-1 rounded-md bg-primary/10 px-2 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
              >
                <FolderOpen className="h-3 w-3" />
                New Project
              </Link>
            </div>
          ))}
        </div>
        <div className="border-t border-border px-5 py-3">
          <Link href="/clients" className="text-xs font-medium text-primary hover:underline">
            View all clients
          </Link>
        </div>
      </div>
    </div>
  )
}
