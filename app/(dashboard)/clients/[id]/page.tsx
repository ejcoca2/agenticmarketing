import { notFound } from "next/navigation"
import { serverTrpc } from "@/lib/trpc/server"
import { ClientDashboard } from "@/components/clients/client-dashboard"

interface ClientDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function ClientDetailPage({ params }: ClientDetailPageProps) {
  const { id } = await params

  const [client, campaigns, staff, activities] = await Promise.all([
    serverTrpc.clients.getById({ id }),
    serverTrpc.clients.getCampaigns({ clientId: id }),
    serverTrpc.clients.getStaff({ clientId: id }),
    serverTrpc.clients.getActivity({ clientId: id }),
  ])

  if (!client) {
    notFound()
  }

  return (
    <ClientDashboard
      client={client}
      campaigns={campaigns}
      staff={staff}
      activities={activities}
    />
  )
}
