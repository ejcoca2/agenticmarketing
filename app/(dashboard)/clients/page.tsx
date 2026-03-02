import { PageHeader } from "@/components/page-header"
import { ClientsTable } from "@/components/clients/clients-table"
import { AddClientDialog } from "@/components/clients/add-client-dialog"

export default function ClientsPage() {
  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8">
      <PageHeader
        title="Clients"
        description="Manage your agency clients and their campaigns"
      >
        <AddClientDialog />
      </PageHeader>
      <ClientsTable />
    </div>
  )
}
