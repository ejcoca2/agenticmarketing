"use client"

import { useState } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { TrendingUp, Eye, MousePointerClick, DollarSign, Building2, ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts"
import { clients } from "@/lib/data"

const allPerformanceData = [
  { month: "Sep", impressions: 1200000, clicks: 45000, conversions: 3200 },
  { month: "Oct", impressions: 1450000, clicks: 52000, conversions: 3800 },
  { month: "Nov", impressions: 1380000, clicks: 48000, conversions: 3500 },
  { month: "Dec", impressions: 1620000, clicks: 58000, conversions: 4200 },
  { month: "Jan", impressions: 1890000, clicks: 67000, conversions: 4800 },
  { month: "Feb", impressions: 2100000, clicks: 74000, conversions: 5200 },
]

const clientPerformanceData: Record<string, typeof allPerformanceData> = {
  "1": [
    { month: "Sep", impressions: 280000, clicks: 10500, conversions: 740 },
    { month: "Oct", impressions: 340000, clicks: 12200, conversions: 890 },
    { month: "Nov", impressions: 310000, clicks: 11000, conversions: 810 },
    { month: "Dec", impressions: 380000, clicks: 13600, conversions: 980 },
    { month: "Jan", impressions: 450000, clicks: 15800, conversions: 1120 },
    { month: "Feb", impressions: 520000, clicks: 18400, conversions: 1240 },
  ],
  "2": [
    { month: "Sep", impressions: 140000, clicks: 5200, conversions: 380 },
    { month: "Oct", impressions: 180000, clicks: 6500, conversions: 470 },
    { month: "Nov", impressions: 220000, clicks: 7800, conversions: 560 },
    { month: "Dec", impressions: 260000, clicks: 9300, conversions: 670 },
    { month: "Jan", impressions: 310000, clicks: 10800, conversions: 780 },
    { month: "Feb", impressions: 360000, clicks: 12600, conversions: 890 },
  ],
  "3": [
    { month: "Sep", impressions: 320000, clicks: 12000, conversions: 860 },
    { month: "Oct", impressions: 380000, clicks: 13600, conversions: 980 },
    { month: "Nov", impressions: 350000, clicks: 12400, conversions: 900 },
    { month: "Dec", impressions: 420000, clicks: 15000, conversions: 1080 },
    { month: "Jan", impressions: 480000, clicks: 17100, conversions: 1220 },
    { month: "Feb", impressions: 540000, clicks: 19200, conversions: 1380 },
  ],
  "7": [
    { month: "Sep", impressions: 460000, clicks: 17200, conversions: 1220 },
    { month: "Oct", impressions: 550000, clicks: 19700, conversions: 1460 },
    { month: "Nov", impressions: 500000, clicks: 17800, conversions: 1230 },
    { month: "Dec", impressions: 560000, clicks: 19400, conversions: 1460 },
    { month: "Jan", impressions: 650000, clicks: 23300, conversions: 1680 },
    { month: "Feb", impressions: 680000, clicks: 24100, conversions: 1730 },
  ],
}

const allClientBreakdown = [
  { name: "NovaTech", spend: 24000, conversions: 1240, campaigns: 4, id: "1" },
  { name: "Bloom", spend: 12000, conversions: 890, campaigns: 3, id: "2" },
  { name: "UrbanEdge", spend: 18000, conversions: 1680, campaigns: 2, id: "3" },
  { name: "Pinnacle", spend: 8000, conversions: 420, campaigns: 1, id: "4" },
  { name: "GreenLeaf", spend: 10000, conversions: 720, campaigns: 2, id: "5" },
  { name: "Cascade", spend: 32000, conversions: 1730, campaigns: 5, id: "7" },
  { name: "Solaris", spend: 14000, conversions: 287, campaigns: 1, id: "8" },
]

const allMetrics = {
  impressions: { value: "9.64M", change: "+18.2%" },
  clicks: { value: "344K", change: "+22.5%" },
  ctr: { value: "3.57%", change: "+0.8%" },
  spend: { value: "$118K", change: "+14.3%" },
}

const clientMetrics: Record<string, typeof allMetrics> = {
  "1": {
    impressions: { value: "2.28M", change: "+15.6%" },
    clicks: { value: "81.5K", change: "+16.5%" },
    ctr: { value: "3.58%", change: "+0.6%" },
    spend: { value: "$24K", change: "+20.0%" },
  },
  "2": {
    impressions: { value: "1.47M", change: "+29.1%" },
    clicks: { value: "52.2K", change: "+30.4%" },
    ctr: { value: "3.55%", change: "+0.3%" },
    spend: { value: "$12K", change: "+0.0%" },
  },
  "3": {
    impressions: { value: "2.49M", change: "+12.5%" },
    clicks: { value: "89.3K", change: "+13.8%" },
    ctr: { value: "3.59%", change: "+0.4%" },
    spend: { value: "$18K", change: "+12.5%" },
  },
  "7": {
    impressions: { value: "3.40M", change: "+4.6%" },
    clicks: { value: "121.5K", change: "+3.4%" },
    ctr: { value: "3.57%", change: "-0.4%" },
    spend: { value: "$32K", change: "+6.7%" },
  },
}

export default function AnalyticsPage() {
  const [selectedClient, setSelectedClient] = useState<string>("all")

  const isFiltered = selectedClient !== "all"
  const metrics = isFiltered && clientMetrics[selectedClient] ? clientMetrics[selectedClient] : allMetrics
  const chartData = isFiltered && clientPerformanceData[selectedClient] ? clientPerformanceData[selectedClient] : allPerformanceData
  const selectedClientObj = isFiltered ? clients.find(c => c.id === selectedClient) : null

  const metricCards = [
    { title: "Total Impressions", value: metrics.impressions.value, change: metrics.impressions.change, icon: Eye },
    { title: "Total Clicks", value: metrics.clicks.value, change: metrics.clicks.change, icon: MousePointerClick },
    { title: "Avg. CTR", value: metrics.ctr.value, change: metrics.ctr.change, icon: TrendingUp },
    { title: isFiltered ? "Monthly Budget" : "Platform Revenue", value: metrics.spend.value, change: metrics.spend.change, icon: DollarSign },
  ]

  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8">
      <PageHeader
        title="Analytics"
        description={isFiltered ? `Performance for ${selectedClientObj?.name}` : "Platform-wide performance across all clients"}
      >
        <Select value={selectedClient} onValueChange={setSelectedClient}>
          <SelectTrigger className="w-52 h-9 text-sm">
            <div className="flex items-center gap-2">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
              <SelectValue placeholder="All clients" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients (Platform)</SelectItem>
            {clients.filter(c => c.status !== "onboarding").map((client) => (
              <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PageHeader>

      {isFiltered && selectedClientObj && (
        <div className="flex items-center gap-2 -mt-2">
          <Badge variant="outline" className="text-xs bg-primary/5 text-primary border-primary/20">
            Filtered: {selectedClientObj.name}
          </Badge>
          <button
            onClick={() => setSelectedClient("all")}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear filter
          </button>
          <span className="text-muted-foreground">|</span>
          <Link
            href={`/clients/${selectedClient}`}
            className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Go to client dashboard
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metricCards.map((metric) => (
          <div key={metric.title} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">{metric.title}</span>
              <metric.icon className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-card-foreground">{metric.value}</p>
            <p className={`mt-1 text-xs font-medium ${metric.change.startsWith("+") ? "text-emerald-600" : "text-red-500"}`}>
              {metric.change} from last period
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold text-card-foreground mb-4">
            {isFiltered ? `${selectedClientObj?.name} - Impressions` : "Total Impressions Over Time"}
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="impressionsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.55 0.18 255)" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="oklch(0.55 0.18 255)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.915 0.01 250)" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="oklch(0.50 0.02 255)" />
              <YAxis tick={{ fontSize: 12 }} stroke="oklch(0.50 0.02 255)" tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "oklch(1 0 0)",
                  border: "1px solid oklch(0.915 0.01 250)",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="impressions"
                stroke="oklch(0.55 0.18 255)"
                fill="url(#impressionsFill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {!isFiltered ? (
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-card-foreground mb-4">Client Performance Breakdown</h3>
            <div className="flex flex-col gap-2">
              {allClientBreakdown.sort((a, b) => b.spend - a.spend).map((client) => {
                const maxSpend = Math.max(...allClientBreakdown.map(c => c.spend))
                return (
                  <button
                    key={client.id}
                    onClick={() => setSelectedClient(client.id)}
                    className="group flex items-center gap-3 rounded-lg border border-border bg-background p-3 text-left transition-all hover:border-primary/30 hover:shadow-sm"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-medium text-card-foreground group-hover:text-primary transition-colors">{client.name}</span>
                        <span className="text-sm font-semibold text-card-foreground">${(client.spend / 1000).toFixed(0)}K</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary/60 transition-all"
                          style={{ width: `${(client.spend / maxSpend) * 100}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-xs text-muted-foreground">{client.campaigns} campaigns</span>
                        <span className="text-xs text-muted-foreground">{client.conversions.toLocaleString()} conversions</span>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-card-foreground mb-4">
              {selectedClientObj?.name} - Conversions
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.915 0.01 250)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="oklch(0.50 0.02 255)" />
                <YAxis tick={{ fontSize: 12 }} stroke="oklch(0.50 0.02 255)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "oklch(1 0 0)",
                    border: "1px solid oklch(0.915 0.01 250)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="conversions" fill="oklch(0.55 0.18 255)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
