"use client"

import { useState, useEffect } from "react"
import { trpc } from "@/lib/trpc/client"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Plus, Image as ImageIcon, FileText, Video, Download, Globe, Building2, FileStack, LayoutGrid, List, Play, User, X, Replace, Trash2, Upload, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { clients, campaigns } from "@/lib/data"

import type { Asset } from "@/lib/db/queries"
import { assets as fallbackAssets } from "@/lib/data"

type AssetWithCampaign = Asset & { campaign?: string }

const typeIcons: Record<string, typeof ImageIcon> = {
  image: ImageIcon,
  video: Video,
  document: FileText,
}

const typeCardColors: Record<string, string> = {
  image: "border-l-4 border-l-primary bg-primary/5",
  video: "border-l-4 border-l-amber-500 bg-amber-500/5",
  document: "border-l-4 border-l-emerald-500 bg-emerald-500/5",
}

const typeBadgeColors: Record<string, string> = {
  image: "bg-primary/10 text-primary border-primary/20",
  video: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  document: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
}

export default function AssetsPage() {
  const { data: fetchedAssets = fallbackAssets } = trpc.assets.getAll.useQuery(undefined, {
    placeholderData: fallbackAssets,
    staleTime: 30_000,
  })
  const [assetList, setAssetList] = useState<AssetWithCampaign[]>(() => fallbackAssets as AssetWithCampaign[])

  useEffect(() => {
    if (fetchedAssets.length > 0) {
      setAssetList(fetchedAssets as AssetWithCampaign[])
    }
  }, [fetchedAssets])
  const [scope, setScope] = useState<string>("all")
  const [clientFilter, setClientFilter] = useState<string>("all")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null)
  const [assignCampaignId, setAssignCampaignId] = useState<string>("")
  const [replaceContext, setReplaceContext] = useState<{
    campaignId: string | "all" | "remove"
    campaignName?: string
    originalCampaignId?: string
  } | null>(null)
  const [replaceWithAssetId, setReplaceWithAssetId] = useState<string>("")
  const [replaceSource, setReplaceSource] = useState<"existing" | "upload">("existing")
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)
  const [showReplaceConfirm, setShowReplaceConfirm] = useState(false)

  const selectedAsset = selectedAssetId
    ? (assetList.find((a) => a.id === selectedAssetId) ?? null)
    : null

  const filtered = assetList.filter((asset) => {
    if (scope === "common" && asset.scope !== "common") return false
    if (scope === "client" && asset.scope !== "client") return false
    if (clientFilter !== "all" && asset.scope === "client" && asset.clientId !== clientFilter) return false
    if (clientFilter !== "all" && asset.scope === "common") return false
    return true
  })

  const commonCount = assetList.filter(a => a.scope === "common").length
  const clientSpecificCount = assetList.filter(a => a.scope === "client").length

  const getCampaignStatus = (campaignId: string) =>
    campaigns.find((c) => c.id === campaignId)?.status ?? "draft"

  const replacementCandidates = selectedAsset
    ? assetList.filter((a) => a.id !== selectedAsset.id && a.type === selectedAsset.type)
    : []

  const teamClientIds = selectedAsset
    ? selectedAsset.clientId
      ? [selectedAsset.clientId]
      : replaceContext?.campaignId === "all"
        ? [...new Set(selectedAsset.campaignsUsedOn.map((c) => campaigns.find((x) => x.id === c.campaignId)?.clientId).filter(Boolean) as string[])]
        : replaceContext?.campaignId && replaceContext.campaignId !== "all"
          ? [campaigns.find((c) => c.id === replaceContext.campaignId)?.clientId].filter(Boolean) as string[]
          : []
    : []

  const teamAssets = replacementCandidates.filter(
    (a) => a.scope === "client" && a.clientId && teamClientIds.includes(a.clientId)
  )
  const orgAssets = replacementCandidates.filter((a) => a.scope === "common")

  const applyReplace = () => {
    if (!selectedAsset) return
    if (replaceContext?.campaignId === "remove") {
      setAssetList((prev) => prev.filter((a) => a.id !== selectedAsset.id))
      setSelectedAssetId(null)
      setReplaceContext(null)
      setShowRemoveConfirm(false)
      return
    }
    if (replaceSource === "existing" && replaceWithAssetId) {
      const replacement = assetList.find((a) => a.id === replaceWithAssetId)
      if (!replacement) return
      if (replaceContext?.campaignId === "all") {
        const campaignIds = selectedAsset.campaignsUsedOn.map((c) => c.campaignId)
        setAssetList((prev) =>
          prev.map((a) => {
            if (a.id === selectedAsset.id) {
              return { ...a, campaignsUsedOn: [] }
            }
            if (a.id === replacement.id) {
              const existing = new Set(a.campaignsUsedOn.map((u) => u.campaignId))
              const toAdd = selectedAsset.campaignsUsedOn.filter((c) => !existing.has(c.campaignId))
              return { ...a, campaignsUsedOn: [...a.campaignsUsedOn, ...toAdd] }
            }
            return a
          })
        )
      } else if (replaceContext?.campaignId) {
        const cId = replaceContext.campaignId
        setAssetList((prev) =>
          prev.map((a) => {
            if (a.id === selectedAsset.id) {
              return { ...a, campaignsUsedOn: a.campaignsUsedOn.filter((u) => u.campaignId !== cId) }
            }
            if (a.id === replacement.id && !a.campaignsUsedOn.some((u) => u.campaignId === cId)) {
              const camp = campaigns.find((c) => c.id === cId)
              return camp
                ? { ...a, campaignsUsedOn: [...a.campaignsUsedOn, { campaignId: camp.id, campaignName: camp.name }] }
                : a
            }
            return a
          })
        )
      }
      setReplaceContext(null)
      setReplaceWithAssetId("")
    } else if (replaceSource === "upload" && uploadedFile) {
      const newId = `uploaded-${Date.now()}`
      const targetClientId =
        selectedAsset.clientId ??
        (replaceContext?.campaignId && replaceContext.campaignId !== "all"
          ? campaigns.find((c) => c.id === replaceContext.campaignId)?.clientId
          : replaceContext?.campaignId === "all" && selectedAsset.campaignsUsedOn.length > 0
            ? campaigns.find((c) => c.id === selectedAsset.campaignsUsedOn[0].campaignId)?.clientId
            : undefined)
      const targetClient = targetClientId ? clients.find((c) => c.id === targetClientId) : undefined
      const newAsset: AssetWithCampaign = {
        id: newId,
        name: uploadedFile.name.replace(/\.[^/.]+$/, ""),
        type: selectedAsset.type,
        scope: targetClientId ? "client" : "common",
        client: targetClient?.name,
        clientId: targetClientId,
        created: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        size: "—",
        thumbnailUrl: null,
        createdBy: selectedAsset.createdBy,
        campaignsUsedOn: [],
      }
      if (selectedAsset.type === "image") {
        const url = URL.createObjectURL(uploadedFile)
        newAsset.thumbnailUrl = url
      }
      setAssetList((prev) => {
        const next = [...prev, newAsset]
        if (replaceContext?.campaignId === "all") {
          return next.map((a) => {
            if (a.id === selectedAsset.id) return { ...a, campaignsUsedOn: [] }
            if (a.id === newId) {
              return { ...newAsset, campaignsUsedOn: [...selectedAsset.campaignsUsedOn] }
            }
            return a
          })
        }
        if (replaceContext?.campaignId && replaceContext.campaignId !== "all") {
          const cId = replaceContext.campaignId
          const camp = campaigns.find((c) => c.id === cId)
          return next.map((a) => {
            if (a.id === selectedAsset.id) {
              return { ...a, campaignsUsedOn: a.campaignsUsedOn.filter((u) => u.campaignId !== cId) }
            }
            if (a.id === newId && camp) {
              return { ...newAsset, campaignsUsedOn: [{ campaignId: camp.id, campaignName: camp.name }] }
            }
            return a
          })
        }
        return next
      })
      setReplaceContext(null)
      setReplaceWithAssetId("")
      setUploadedFile(null)
      setSelectedAssetId(newId)
    }
  }

  const handleRemoveFromLibrary = () => {
    setReplaceContext({ campaignId: "remove" })
    setShowRemoveConfirm(true)
  }

  const campaignsAffectedByReplace =
    selectedAsset && replaceContext && replaceContext.campaignId !== "remove"
      ? replaceContext.campaignId === "all"
        ? selectedAsset.campaignsUsedOn
        : (() => {
            const camp = campaigns.find((c) => c.id === replaceContext.campaignId)
            return camp ? [{ campaignId: camp.id, campaignName: camp.name }] : []
          })()
      : []

  const hasActiveCampaignInReplace = campaignsAffectedByReplace.some(
    (c) => getCampaignStatus(c.campaignId) === "active"
  )

  const handleApplyReplaceClick = () => {
    if (hasActiveCampaignInReplace) {
      setShowReplaceConfirm(true)
    } else {
      applyReplace()
    }
  }

  const handleConfirmReplace = () => {
    applyReplace()
    setShowReplaceConfirm(false)
  }

  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8">
      <PageHeader
        title="Asset Library"
        description="Common templates and client-specific campaign assets"
      >
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border bg-card p-0.5">
            <button
              onClick={() => setViewMode("grid")}
              className={`rounded-md p-1.5 transition-colors ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              title="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`rounded-md p-1.5 transition-colors ${viewMode === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              title="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <Button size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" />
            Generate Assets
          </Button>
        </div>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
          <button
            onClick={() => { setScope("all"); setClientFilter("all") }}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${scope === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            All
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${scope === "all" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{assetList.length}</span>
          </button>
          <button
            onClick={() => { setScope("common"); setClientFilter("all") }}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${scope === "common" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Globe className="h-3 w-3" />
            Common Library
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${scope === "common" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{commonCount}</span>
          </button>
          <button
            onClick={() => { setScope("client"); setClientFilter("all") }}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${scope === "client" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Building2 className="h-3 w-3" />
            Client-Specific
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${scope === "client" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{clientSpecificCount}</span>
          </button>
        </div>

        {scope !== "common" && (
          <Select value={clientFilter} onValueChange={setClientFilter}>
            <SelectTrigger className="w-48 h-8 text-xs">
              <SelectValue placeholder="Filter by client" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Clients</SelectItem>
              {clients.filter(c => c.status !== "onboarding").map((client) => (
                <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {scope === "common" && (
        <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
          <FileStack className="h-4 w-4 text-primary shrink-0" />
          <p className="text-xs text-card-foreground">
            Common Library assets are available to all clients. Use these as starting templates for client-specific campaigns.
          </p>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
          <FileStack className="h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">No assets found</p>
          <p className="text-xs text-muted-foreground/70 mt-1">Try adjusting your filters</p>
        </div>
      ) : viewMode === "list" ? (
        <div className="rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Preview</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Campaigns</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((asset) => {
                const IconComponent = typeIcons[asset.type]
                const cardColors = typeCardColors[asset.type]
                const badgeColors = typeBadgeColors[asset.type]
                const hasThumbnail = asset.thumbnailUrl && (asset.type === "image" || asset.type === "video")
                const ownerLabel = asset.scope === "common" ? "Public" : asset.client ?? "—"
                const campaignsLabel = asset.campaignsUsedOn.length > 0
                  ? asset.campaignsUsedOn.map((c) => c.campaignName).join(", ")
                  : "—"

                return (
                  <TableRow
                    key={asset.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedAssetId(asset.id)}
                  >
                    <TableCell className="p-2">
                      <div
                        className={`relative flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md ${hasThumbnail ? "" : cardColors}`}
                      >
                        {hasThumbnail ? (
                          <>
                            <img
                              src={asset.thumbnailUrl!}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                            {asset.type === "video" && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                <Play className="h-4 w-4 text-white fill-white" />
                              </div>
                            )}
                          </>
                        ) : (
                          <IconComponent className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium max-w-[200px] truncate" title={asset.name}>
                      {asset.name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[10px] capitalize ${badgeColors}`}>
                        {asset.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{asset.size}</TableCell>
                    <TableCell className="text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3 w-3 shrink-0" />
                        {asset.createdBy}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {asset.scope === "common" ? (
                        <span className="inline-flex items-center gap-1">
                          <Globe className="h-3 w-3 shrink-0" />
                          Public
                        </span>
                      ) : (
                        ownerLabel
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[180px] truncate" title={campaignsLabel}>
                      {campaignsLabel}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          // Download handler
                        }}
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span className="sr-only">Download asset</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((asset) => {
            const IconComponent = typeIcons[asset.type]
            const cardColors = typeCardColors[asset.type]
            const badgeColors = typeBadgeColors[asset.type]
            const hasThumbnail = asset.thumbnailUrl && (asset.type === "image" || asset.type === "video")

            const thumbnailSection = (
              <div
                className={`relative flex shrink-0 items-center justify-center overflow-hidden h-28 ${hasThumbnail ? "" : cardColors}`}
              >
                {hasThumbnail ? (
                  <>
                    <img
                      src={asset.thumbnailUrl!}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                    {asset.type === "video" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <Play className="h-6 w-6 text-white fill-white" />
                      </div>
                    )}
                  </>
                ) : (
                  <IconComponent className="text-muted-foreground h-8 w-8" />
                )}
              </div>
            )

            const ownerLabel = asset.scope === "common" ? "Public" : asset.client ?? "—"
            const contentSection = (
              <div className="flex min-w-0 flex-1 flex-col gap-2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-card-foreground leading-snug truncate">{asset.name}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 shrink-0 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="sr-only">Download asset</span>
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className={`text-[10px] capitalize ${badgeColors}`}>{asset.type}</Badge>
                  <span className="text-[10px] text-muted-foreground">{asset.size}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-[10px] text-muted-foreground flex items-center gap-1 truncate" title={`Created by ${asset.createdBy}`}>
                    <User className="h-2.5 w-2.5 shrink-0" />
                    {asset.createdBy}
                  </p>
                  <p className="text-[10px] text-muted-foreground/80 truncate" title={asset.scope === "common" ? "Public asset" : asset.client}>
                    {asset.scope === "common" ? (
                      <span className="flex items-center gap-1">
                        <Globe className="h-2.5 w-2.5 shrink-0" />
                        Public
                      </span>
                    ) : (
                      ownerLabel
                    )}
                  </p>
                </div>
              </div>
            )

            return (
              <div
                key={asset.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedAssetId(asset.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    setSelectedAssetId(asset.id)
                  }
                }}
                className={`group flex w-full flex-col text-left rounded-xl border border-border bg-card overflow-hidden transition-all hover:shadow-md hover:border-primary/20 cursor-pointer ${cardColors}`}
              >
                {thumbnailSection}
                {contentSection}
              </div>
            )
          })}
        </div>
      )}

      <Dialog
        open={!!selectedAsset}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedAssetId(null)
            setReplaceContext(null)
            setReplaceWithAssetId("")
            setUploadedFile(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-lg" onPointerDownOutside={(e) => e.stopPropagation()}>
          {selectedAsset && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {selectedAsset.name}
                  <Badge variant="outline" className={`text-xs capitalize font-normal ${typeBadgeColors[selectedAsset.type]}`}>
                    {selectedAsset.type}
                  </Badge>
                </DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto">
                <div className="flex gap-4">
                  {selectedAsset.thumbnailUrl && (selectedAsset.type === "image" || selectedAsset.type === "video") ? (
                    <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-lg border border-border">
                      <img src={selectedAsset.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                      {selectedAsset.type === "video" && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <Play className="h-5 w-5 text-white fill-white" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className={`flex h-24 w-32 shrink-0 items-center justify-center rounded-lg ${typeCardColors[selectedAsset.type]}`}>
                      {(() => {
                        const Icon = typeIcons[selectedAsset.type]
                        return <Icon className="h-8 w-8 text-muted-foreground" />
                      })()}
                    </div>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                    <p className="text-muted-foreground">
                      <span className="font-medium text-foreground">Created by:</span> {selectedAsset.createdBy}
                    </p>
                    <p className="text-muted-foreground">
                      <span className="font-medium text-foreground">Owner:</span>{" "}
                      {selectedAsset.scope === "common" ? "Public" : selectedAsset.client}
                    </p>
                    <p className="text-muted-foreground">
                      <span className="font-medium text-foreground">Size:</span> {selectedAsset.size}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium mb-2">Used in campaigns</h4>
                  {selectedAsset.campaignsUsedOn.length > 0 ? (
                    <ul className="space-y-1.5">
                      {selectedAsset.campaignsUsedOn.map((c) => {
                        const isActive = getCampaignStatus(c.campaignId) === "active"
                        return (
                          <li
                            key={c.campaignId}
                            className={`text-sm flex items-center justify-between gap-2 rounded-md px-2 py-1.5 ${
                              isActive ? "bg-emerald-500/10 border border-emerald-500/30" : "bg-muted/50"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-medium truncate">{c.campaignName}</span>
                              {isActive && (
                                <Badge variant="outline" className="text-[10px] shrink-0 bg-emerald-500/10 text-emerald-700 border-emerald-500/30">
                                  Active
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-1.5 text-xs gap-1"
                                onClick={() => {
                                  setReplaceContext({
                                    campaignId: c.campaignId,
                                    campaignName: c.campaignName,
                                    originalCampaignId: c.campaignId,
                                  })
                                  setReplaceSource("existing")
                                  setReplaceWithAssetId("")
                                  setUploadedFile(null)
                                }}
                              >
                                <Replace className="h-3 w-3" />
                                Replace
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                                onClick={() => {
                                  setAssetList((prev) =>
                                    prev.map((a) =>
                                      a.id === selectedAsset.id
                                        ? { ...a, campaignsUsedOn: a.campaignsUsedOn.filter((u) => u.campaignId !== c.campaignId) }
                                        : a
                                    )
                                  )
                                }}
                              >
                                <X className="h-3 w-3" />
                                <span className="sr-only">Remove from campaign</span>
                              </Button>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">Not used in any campaign yet.</p>
                  )}
                </div>

                {replaceContext && replaceContext.campaignId !== "remove" && (
                  <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-3">
                    <h4 className="text-sm font-medium">
                      Replace in {replaceContext.campaignId === "all" ? "all campaigns" : replaceContext.campaignName}
                    </h4>
                    {replaceContext.originalCampaignId && (
                      <RadioGroup
                        value={replaceContext.campaignId}
                        onValueChange={(v) =>
                          setReplaceContext((prev) =>
                            prev ? { ...prev, campaignId: v as "all" | string } : null
                          )
                        }
                        className="flex flex-col gap-2"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value={replaceContext.originalCampaignId} id="replace-this" />
                          <Label htmlFor="replace-this" className="text-sm font-normal cursor-pointer">
                            This campaign only
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="all" id="replace-all" />
                          <Label htmlFor="replace-all" className="text-sm font-normal cursor-pointer">
                            All campaigns where this asset is used
                          </Label>
                        </div>
                      </RadioGroup>
                    )}
                    <div className="space-y-3">
                      <p className="text-xs font-medium text-muted-foreground">
                        Choose from similar {selectedAsset.type}s or upload a new file
                      </p>
                      <div className="max-h-48 overflow-y-auto space-y-3 rounded-md border border-border p-2">
                        {teamAssets.length > 0 && (
                          <div>
                            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5 mb-1.5">
                              <Users className="h-3 w-3" />
                              My team
                            </p>
                            <div className="grid grid-cols-4 gap-1.5">
                              {teamAssets.map((a) => {
                                const Icon = typeIcons[a.type]
                                const hasThumb = a.thumbnailUrl && (a.type === "image" || a.type === "video")
                                const isSelected = replaceSource === "existing" && replaceWithAssetId === a.id
                                return (
                                  <button
                                    key={a.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault()
                                      e.stopPropagation()
                                      setReplaceSource("existing")
                                      setReplaceWithAssetId(a.id)
                                      setUploadedFile(null)
                                    }}
                                    className={`rounded-md border p-1.5 text-left transition-colors ${
                                      isSelected ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-border hover:bg-muted/50"
                                    }`}
                                  >
                                    <div className="aspect-square rounded overflow-hidden bg-muted/50 mb-1">
                                      {hasThumb ? (
                                        <img src={a.thumbnailUrl!} alt="" className="h-full w-full object-cover" />
                                      ) : (
                                        <div className="h-full w-full flex items-center justify-center">
                                          <Icon className="h-5 w-5 text-muted-foreground" />
                                        </div>
                                      )}
                                    </div>
                                    <p className="text-[10px] truncate font-medium">{a.name}</p>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )}
                        {orgAssets.length > 0 && (
                          <div>
                            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5 mb-1.5">
                              <Globe className="h-3 w-3" />
                              Public & organization
                            </p>
                            <div className="grid grid-cols-4 gap-1.5">
                              {orgAssets.map((a) => {
                                const Icon = typeIcons[a.type]
                                const hasThumb = a.thumbnailUrl && (a.type === "image" || a.type === "video")
                                const isSelected = replaceSource === "existing" && replaceWithAssetId === a.id
                                return (
                                  <button
                                    key={a.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault()
                                      e.stopPropagation()
                                      setReplaceSource("existing")
                                      setReplaceWithAssetId(a.id)
                                      setUploadedFile(null)
                                    }}
                                    className={`rounded-md border p-1.5 text-left transition-colors ${
                                      isSelected ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-border hover:bg-muted/50"
                                    }`}
                                  >
                                    <div className="aspect-square rounded overflow-hidden bg-muted/50 mb-1">
                                      {hasThumb ? (
                                        <img src={a.thumbnailUrl!} alt="" className="h-full w-full object-cover" />
                                      ) : (
                                        <div className="h-full w-full flex items-center justify-center">
                                          <Icon className="h-5 w-5 text-muted-foreground" />
                                        </div>
                                      )}
                                    </div>
                                    <p className="text-[10px] truncate font-medium">{a.name}</p>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )}
                        {teamAssets.length === 0 && orgAssets.length === 0 && (
                          <p className="text-xs text-muted-foreground py-4 text-center">
                            No similar {selectedAsset.type}s in your library
                          </p>
                        )}
                        <div className="pt-2 border-t border-border">
                          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5 mb-1.5">
                            <Upload className="h-3 w-3" />
                            Upload new
                          </p>
                          <div
                            className={`rounded-md border p-3 transition-colors ${
                              replaceSource === "upload" ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"
                            }`}
                          >
                            <label className="flex flex-col items-center gap-2 cursor-pointer">
                              <input
                                type="file"
                                accept={selectedAsset.type === "image" ? "image/*" : selectedAsset.type === "video" ? "video/*" : ".pdf,.doc,.docx"}
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0]
                                  if (file) {
                                    setReplaceSource("upload")
                                    setReplaceWithAssetId("")
                                    setUploadedFile(file)
                                  }
                                }}
                              />
                              <Upload className="h-6 w-6 text-muted-foreground" />
                              <span className="text-xs text-center">
                                {uploadedFile ? (
                                  <span className="font-medium text-foreground truncate max-w-full block">{uploadedFile.name}</span>
                                ) : (
                                  <>Upload a file — it will become a new asset in your team&apos;s library</>
                                )}
                              </span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        disabled={
                          (replaceSource === "existing" && !replaceWithAssetId) ||
                          (replaceSource === "upload" && !uploadedFile)
                        }
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleApplyReplaceClick()
                        }}
                      >
                        Apply replace
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setReplaceContext(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}

                {!replaceContext && selectedAsset.campaignsUsedOn.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-fit text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => {
                      setReplaceContext({ campaignId: "all" })
                      setReplaceSource("existing")
                      setReplaceWithAssetId("")
                      setUploadedFile(null)
                    }}
                  >
                    <Replace className="h-3.5 w-3.5 mr-1.5" />
                    Replace in all campaigns
                  </Button>
                )}

                <div>
                  <h4 className="text-sm font-medium mb-2">Assign to campaign</h4>
                  <div className="flex gap-2">
                    <Select value={assignCampaignId} onValueChange={setAssignCampaignId}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select campaign" />
                      </SelectTrigger>
                      <SelectContent>
                        {campaigns
                          .filter((c) => {
                            if (selectedAsset.campaignsUsedOn.some((u) => u.campaignId === c.id)) return false
                            return selectedAsset.scope === "common" ? true : c.clientId === selectedAsset.clientId
                          })
                          .map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name} ({c.client})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      disabled={!assignCampaignId}
                      onClick={() => {
                        if (assignCampaignId && selectedAsset) {
                          const campaign = campaigns.find((c) => c.id === assignCampaignId)
                          if (campaign && !selectedAsset.campaignsUsedOn.some((u) => u.campaignId === assignCampaignId)) {
                            setAssetList((prev) =>
                              prev.map((a) =>
                                a.id === selectedAsset.id
                                  ? { ...a, campaignsUsedOn: [...a.campaignsUsedOn, { campaignId: campaign.id, campaignName: campaign.name }] }
                                  : a
                              )
                            )
                            setAssignCampaignId("")
                          }
                        }
                      }}
                    >
                      Assign
                    </Button>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedAssetId(null)}>
                  Close
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={handleRemoveFromLibrary}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                  Remove from library
                </Button>
                <Button size="sm">
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  Download
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={showRemoveConfirm} onOpenChange={setShowRemoveConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove asset from library?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove &quot;{selectedAsset?.name}&quot; from the asset library and from all campaigns where it is used. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={applyReplace}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showReplaceConfirm} onOpenChange={setShowReplaceConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace asset in active campaign?</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to replace this asset in {campaignsAffectedByReplace.filter((c) => getCampaignStatus(c.campaignId) === "active").map((c) => c.campaignName).join(", ")}. These campaigns are currently active. Are you sure you want to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmReplace}>
              Yes, replace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
