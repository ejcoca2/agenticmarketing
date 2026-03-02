import { notFound } from "next/navigation"
import { serverTrpc } from "@/lib/trpc/server"
import { CampaignCreationFlow } from "@/components/campaigns/campaign-creation-flow"

interface NewProjectPageProps {
  params: Promise<{ id: string }>
}

export default async function NewProjectPage({ params }: NewProjectPageProps) {
  const { id } = await params
  const client = await serverTrpc.clients.getById({ id })

  if (!client) {
    notFound()
  }

  return (
    <CampaignCreationFlow
      initialClientId={client.id}
      initialBrandName={client.name}
      initialIndustry={client.industry}
      backHref={`/clients/${client.id}`}
      backLabel={`Back to ${client.name}`}
    />
  )
}
