"use client"

import { useRouter } from "next/navigation"
import { MoreHorizontal, Search } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { clientStatusStyles } from "@/lib/styles"

export function ClientsTable() {
  const [search, setSearch] = useState("")
  const router = useRouter()
  const { data: clients = [], isLoading } = trpc.clients.getAll.useQuery()

  const filtered = clients.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.industry.toLowerCase().includes(search.toLowerCase())
  )

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card">
        <div className="h-14 border-b border-border" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-14 animate-pulse border-b border-border last:border-0 bg-muted/30" />
        ))}
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center gap-3 border-b border-border px-5 py-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-8 text-sm bg-background"
          />
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="text-xs font-medium text-muted-foreground">Client</TableHead>
            <TableHead className="text-xs font-medium text-muted-foreground">Industry</TableHead>
            <TableHead className="text-xs font-medium text-muted-foreground text-center">Active Campaigns</TableHead>
            <TableHead className="text-xs font-medium text-muted-foreground">Last Activity</TableHead>
            <TableHead className="text-xs font-medium text-muted-foreground">Status</TableHead>
            <TableHead className="text-xs font-medium text-muted-foreground w-10"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((client) => (
            <TableRow
              key={client.id}
              className="group cursor-pointer"
              onClick={() => router.push(`/clients/${client.id}`)}
            >
              <TableCell>
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                    {client.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
                  </div>
                  <span className="text-sm font-medium text-card-foreground group-hover:text-primary transition-colors">{client.name}</span>
                </div>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{client.industry}</TableCell>
              <TableCell className="text-sm text-card-foreground text-center">{client.activeCampaigns}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{client.lastActivity}</TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={`text-xs capitalize ${clientStatusStyles[client.status]}`}
                >
                  {client.status}
                </Badge>
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Open menu</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => router.push(`/clients/${client.id}`)}>View Details</DropdownMenuItem>
                    <DropdownMenuItem>Edit Client</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push(`/clients/${client.id}/new-project`)}>New Campaign</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
