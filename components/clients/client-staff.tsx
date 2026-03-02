import { Mail } from "lucide-react"
import type { ClientStaffMember } from "@/lib/data"

interface ClientStaffProps {
  staff: ClientStaffMember[]
}

export function ClientStaff({ staff }: ClientStaffProps) {
  if (staff.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card px-5 py-12 text-center">
        <p className="text-sm font-medium text-card-foreground">No team members</p>
        <p className="text-xs text-muted-foreground mt-1">Add contacts from this client.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {staff.map((member) => (
        <div
          key={member.id}
          className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-primary/20"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {member.avatar}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-card-foreground">{member.name}</p>
            <p className="text-xs text-muted-foreground">{member.role}</p>
          </div>
          <a
            href={`mailto:${member.email}`}
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            aria-label={`Email ${member.name}`}
          >
            <Mail className="h-3.5 w-3.5" />
          </a>
        </div>
      ))}
    </div>
  )
}
