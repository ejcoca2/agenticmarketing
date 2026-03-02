import Link from "next/link"
import type { LucideIcon } from "lucide-react"

export interface StatCardProps {
  label: string
  value: string
  icon: LucideIcon
  href: string
  iconClass: string
  bgClass: string
}

export function StatCard({ label, value, icon: Icon, href, iconClass, bgClass }: StatCardProps) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:shadow-black/20 hover:border-border/60"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <div className={bgClass}>
          <Icon className={iconClass} />
        </div>
      </div>
      <span className="text-3xl font-bold tracking-tight text-foreground">{value}</span>
    </Link>
  )
}
