"use client"

import { useState } from "react"
import { Plus, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { trpc } from "@/lib/trpc/client"

const industries = [
  { value: "SaaS", label: "SaaS" },
  { value: "E-commerce", label: "E-commerce" },
  { value: "Healthcare", label: "Healthcare" },
  { value: "Fintech", label: "Fintech" },
  { value: "Retail", label: "Retail" },
  { value: "Marketing", label: "Marketing" },
  { value: "Technology", label: "Technology" },
  { value: "Other", label: "Other" },
]

export function AddClientDialog() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [industry, setIndustry] = useState("")
  const [contactEmail, setContactEmail] = useState("")
  const [website, setWebsite] = useState("")

  const utils = trpc.useUtils()
  const createMutation = trpc.clients.create.useMutation({
    onSuccess: () => {
      utils.clients.getAll.invalidate()
      setOpen(false)
      setName("")
      setIndustry("")
      setContactEmail("")
      setWebsite("")
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !industry) return
    createMutation.mutate({
      name: name.trim(),
      industry,
      contactEmail: contactEmail.trim() || undefined,
      website: website.trim() || undefined,
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add Client
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add New Client</DialogTitle>
            <DialogDescription>
              Add a new client to start creating AI-powered campaigns.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name" className="text-sm">Client Name</Label>
              <Input
                id="name"
                placeholder="e.g. Acme Corporation"
                className="bg-background"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="industry" className="text-sm">Industry</Label>
              <Select value={industry} onValueChange={setIndustry} required>
                <SelectTrigger className="bg-background w-full">
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent>
                  {industries.map((i) => (
                    <SelectItem key={i.value} value={i.value}>{i.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="contact" className="text-sm">Primary Contact Email</Label>
              <Input
                id="contact"
                type="email"
                placeholder="contact@example.com"
                className="bg-background"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="website" className="text-sm">Website</Label>
              <Input
                id="website"
                type="url"
                placeholder="https://example.com"
                className="bg-background"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            {createMutation.isError && (
              <p className="text-sm text-destructive">{createMutation.error.message}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Add Client"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
