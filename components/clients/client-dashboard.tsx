"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ClientOverview } from "@/components/clients/client-overview"
import { ClientCampaigns } from "@/components/clients/client-campaigns"
import { ClientStaff } from "@/components/clients/client-staff"
import { ClientActivityLog } from "@/components/clients/client-activity-log"
import type { Client, ClientCampaign, ClientStaffMember, ActivityLogEntry } from "@/lib/data"

interface ClientDashboardProps {
  client: Client
  campaigns: ClientCampaign[]
  staff: ClientStaffMember[]
  activities: ActivityLogEntry[]
}

export function ClientDashboard({
  client,
  campaigns,
  staff,
  activities,
}: ClientDashboardProps) {
  const router = useRouter()

  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-muted-foreground"
            onClick={() => router.push("/clients")}
          >
            <ArrowLeft className="h-4 w-4" />
            Clients
          </Button>
          <div className="h-4 w-px bg-border" />
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            {client.name}
          </h1>
        </div>
        <Button
          size="sm"
          className="gap-1.5"
          onClick={() => router.push(`/clients/${client.id}/new-project`)}
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </Button>
      </div>

      {/* Overview */}
      <ClientOverview client={client} campaigns={campaigns} />

      {/* Tabbed content */}
      <Tabs defaultValue="campaigns" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="campaigns" className="text-xs">
            Campaigns ({campaigns.length})
          </TabsTrigger>
          <TabsTrigger value="team" className="text-xs">
            Team ({staff.length})
          </TabsTrigger>
          <TabsTrigger value="activity" className="text-xs">
            Activity ({activities.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="campaigns" className="mt-0">
          <ClientCampaigns campaigns={campaigns} />
        </TabsContent>

        <TabsContent value="team" className="mt-0">
          <ClientStaff staff={staff} />
        </TabsContent>

        <TabsContent value="activity" className="mt-0">
          <ClientActivityLog activities={activities} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
