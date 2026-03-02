/**
 * Shared status → Tailwind class maps.
 * Used by CampaignsList, ClientsTable, and any other status-badged component.
 */

export const campaignStatusStyles: Record<string, string> = {
  active: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  draft: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  scheduled: "bg-sky-500/10 text-sky-600 border-sky-500/20",
  completed: "bg-muted text-muted-foreground border-border",
  paused: "bg-primary/10 text-primary border-primary/20",
}

export const clientStatusStyles: Record<string, string> = {
  active: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  paused: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  onboarding: "bg-primary/10 text-primary border-primary/20",
}
