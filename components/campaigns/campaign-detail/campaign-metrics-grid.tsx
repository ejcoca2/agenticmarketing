import { TrendingUp } from "lucide-react"
import type { CampaignMetrics } from "@/lib/data"

interface MetricCardProps {
  label: string
  value: string
  sub?: string
}

function MetricCard({ label, value, sub }: MetricCardProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
  )
}

interface CampaignMetricsGridProps {
  metrics: CampaignMetrics
}

export function CampaignMetricsGrid({ metrics }: CampaignMetricsGridProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        <MetricCard label="Impressions" value={metrics.impressions} />
        <MetricCard label="Clicks"      value={metrics.clicks} />
        <MetricCard label="CTR"         value={metrics.ctr} />
        <MetricCard label="Conversions" value={metrics.conversions} />
        <MetricCard label="CPA"         value={metrics.cpa} />
        <MetricCard label="Spend"       value={metrics.spend} />
        <MetricCard label="ROAS"        value={metrics.roas} sub="return on ad spend" />
      </div>

      {metrics.channels.length > 0 && (
        <div className="rounded-xl border border-border bg-card">
          <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-card-foreground">Channel Breakdown</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-5 py-2.5 text-left text-xs font-medium text-muted-foreground">Channel</th>
                  <th className="px-5 py-2.5 text-right text-xs font-medium text-muted-foreground">Spend</th>
                  <th className="px-5 py-2.5 text-right text-xs font-medium text-muted-foreground">Impressions</th>
                  <th className="px-5 py-2.5 text-right text-xs font-medium text-muted-foreground">Clicks</th>
                  <th className="px-5 py-2.5 text-right text-xs font-medium text-muted-foreground">CTR</th>
                  <th className="px-5 py-2.5 text-right text-xs font-medium text-muted-foreground">Conversions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {metrics.channels.map((ch) => (
                  <tr key={ch.channel} className="hover:bg-accent/40 transition-colors">
                    <td className="px-5 py-3 font-medium text-foreground">{ch.channel}</td>
                    <td className="px-5 py-3 text-right text-muted-foreground">{ch.spend}</td>
                    <td className="px-5 py-3 text-right text-muted-foreground">{ch.impressions}</td>
                    <td className="px-5 py-3 text-right text-muted-foreground">{ch.clicks}</td>
                    <td className="px-5 py-3 text-right text-muted-foreground">{ch.ctr}</td>
                    <td className="px-5 py-3 text-right text-muted-foreground">{ch.conversions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
