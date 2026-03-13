"use client"

import { useRef, useState } from "react"
import { Upload, X, FileText, Image, Film, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"

export type AssetCategory = "uploaded" | "reference" | "generated" | "branding" | "logo"

export type AssetScope = "campaign" | "account"

export interface AssetWithContext {
  file: File
  /** What the asset contains (subject, scene, style, etc.). */
  description: string
  /** How this asset should be used in the campaign or specific creatives. */
  usage: string
  /** Legacy single-field context; kept for compatibility. */
  context: string
  /** Category for library / reuse. */
  category: AssetCategory
  /** Whether this asset is specific to this campaign or reusable at account level. */
  scope: AssetScope
}

interface IntakeFileUploadProps {
  files: AssetWithContext[]
  onFilesChange: (files: AssetWithContext[]) => void
  accept?: string
}

const FILE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  image: Image,
  video: Film,
  default: FileText,
}

function getFileCategory(file: File): string {
  if (file.type.startsWith("image/")) return "image"
  if (file.type.startsWith("video/")) return "video"
  return "default"
}

export function IntakeFileUpload({
  files,
  onFilesChange,
  accept = ".png,.jpg,.jpeg,.gif,.webp,.pdf,.mp4,.mov,.svg",
}: IntakeFileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [pendingDescription, setPendingDescription] = useState("")
  const [pendingUsage, setPendingUsage] = useState("")
  const [pendingCategory, setPendingCategory] = useState<AssetCategory>("uploaded")
  const [pendingScope, setPendingScope] = useState<AssetScope>("campaign")
  const [editIndex, setEditIndex] = useState<number | null>(null)
  const [editDescription, setEditDescription] = useState("")
  const [editUsage, setEditUsage] = useState("")
  const [editCategory, setEditCategory] = useState<AssetCategory>("uploaded")
  const [editScope, setEditScope] = useState<AssetScope>("campaign")

  const handleSelect = (selected: FileList | null) => {
    if (!selected?.length) return
    const first = selected[0]
    setPendingFile(first)
    setPendingDescription("")
    setPendingUsage("")
    setPendingCategory("uploaded")
    setPendingScope("campaign")
    if (fileInputRef.current) fileInputRef.current.value = ""
    if (selected.length > 1) {
      const remaining = Array.from(selected).slice(1).map((f) => ({
        file: f,
        description: "",
        usage: "",
        context: "",
        category: "uploaded" as AssetCategory,
        scope: "campaign" as AssetScope,
      }))
      onFilesChange([...files, ...remaining])
    }
  }

  const handleConfirmAdd = () => {
    if (!pendingFile) return
    const description = pendingDescription.trim()
    const usage = pendingUsage.trim()
    onFilesChange([
      ...files,
      {
        file: pendingFile,
        description,
        usage,
        context: usage || description,
        category: pendingCategory,
        scope: pendingScope,
      },
    ])
    setPendingFile(null)
    setPendingDescription("")
    setPendingUsage("")
  }

  const handleRemove = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index))
  }

  const handleEditOpen = (index: number) => {
    setEditIndex(index)
    const asset = files[index]
    setEditDescription(asset.description ?? "")
    setEditUsage(asset.usage ?? asset.context ?? "")
    setEditCategory(asset.category ?? "uploaded")
    setEditScope(asset.scope ?? "campaign")
  }

  const handleEditSave = () => {
    if (editIndex === null) return
    const description = editDescription.trim()
    const usage = editUsage.trim()
    const updated = files.map((f, i) =>
      i === editIndex
        ? {
            ...f,
            description,
            usage,
            context: f.context || usage || description,
            category: editCategory,
            scope: editScope,
          }
        : f
    )
    onFilesChange(updated)
    setEditIndex(null)
    setEditDescription("")
    setEditUsage("")
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    handleSelect(e.dataTransfer.files)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={accept}
        className="hidden"
        onChange={(e) => handleSelect(e.target.files)}
      />
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
        className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-background px-6 py-8 transition-colors hover:border-primary/40 hover:bg-accent/30 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Upload className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-card-foreground">
              Drop files here or click to upload
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Logos, brand guidelines, images, videos (PNG, JPG, PDF, MP4)
            </p>
          </div>
        </div>
      </div>

      {files.length > 0 && (
        <div className="flex flex-col gap-2 mt-2">
          {files.map((asset, i) => {
            const Icon = FILE_ICONS[getFileCategory(asset.file)] ?? FileText
            return (
              <div
                key={i}
                className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2"
              >
                <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{asset.file.name}</p>
                  {asset.description && (
                    <p className="text-[11px] text-muted-foreground truncate">
                      {asset.description}
                    </p>
                  )}
                  {asset.usage ? (
                    <p className="text-[11px] text-muted-foreground truncate">
                      Use: {asset.usage}
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground/50 italic">
                      No usage notes added
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                  onClick={() => handleEditOpen(i)}
                  title="Edit context"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                  onClick={() => handleRemove(i)}
                  title="Remove"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )
          })}
        </div>
      )}

      {/* New asset context modal */}
      <Dialog
        open={!!pendingFile}
        onOpenChange={(open) => {
          if (!open) {
            setPendingFile(null)
            setPendingDescription("")
            setPendingUsage("")
            setPendingCategory("uploaded")
            setPendingScope("campaign")
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add details for asset</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
              {pendingFile && (() => {
                const Icon = FILE_ICONS[getFileCategory(pendingFile)] ?? FileText
                return <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
              })()}
              <span className="text-sm font-medium text-foreground truncate">{pendingFile?.name}</span>
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">What does this asset show?</Label>
                <Textarea
                  value={pendingDescription}
                  onChange={(e) => setPendingDescription(e.target.value)}
                  placeholder='e.g. "Lifestyle photo: 30‑something couple on a couch, warm natural light, muted blue and beige."'
                  className="min-h-20 resize-none text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">How should AI use this asset?</Label>
                <Textarea
                  value={pendingUsage}
                  onChange={(e) => setPendingUsage(e.target.value)}
                  placeholder='e.g. "Primary hero image for Meta ads" or "Brand logo — overlay on all visuals"'
                  className="min-h-20 resize-none text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Describe where this should appear (e.g. Meta ads, landing page hero) and any constraints.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Category</Label>
                  <select
                    className="bg-background border border-border rounded-md px-2 py-1.5 text-xs"
                    value={pendingCategory}
                    onChange={(e) => setPendingCategory(e.target.value as AssetCategory)}
                  >
                    <option value="uploaded">Uploaded asset</option>
                    <option value="reference">Reference image</option>
                    <option value="generated">Generated image/video</option>
                    <option value="branding">Branding image</option>
                    <option value="logo">Logo</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Scope</Label>
                  <select
                    className="bg-background border border-border rounded-md px-2 py-1.5 text-xs"
                    value={pendingScope}
                    onChange={(e) => setPendingScope(e.target.value as AssetScope)}
                  >
                    <option value="campaign">This campaign only</option>
                    <option value="account">Reusable for this account</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPendingFile(null)
                setPendingDescription("")
                setPendingUsage("")
                setPendingCategory("uploaded")
                setPendingScope("campaign")
              }}
            >
              Skip
            </Button>
            <Button size="sm" onClick={handleConfirmAdd}>
              Add Asset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit context modal */}
      <Dialog
        open={editIndex !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditIndex(null)
            setEditDescription("")
            setEditUsage("")
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit asset context</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            {editIndex !== null && files[editIndex] && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
                {(() => {
                  const Icon = FILE_ICONS[getFileCategory(files[editIndex].file)] ?? FileText
                  return <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                })()}
                <span className="text-sm font-medium text-foreground truncate">
                  {files[editIndex].file.name}
                </span>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">What does this asset show?</Label>
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="min-h-20 resize-none text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">How should AI use this asset?</Label>
              <Textarea
                value={editUsage}
                onChange={(e) => setEditUsage(e.target.value)}
                className="min-h-20 resize-none text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Category</Label>
                <select
                  className="bg-background border border-border rounded-md px-2 py-1.5 text-xs"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as AssetCategory)}
                >
                  <option value="uploaded">Uploaded asset</option>
                  <option value="reference">Reference image</option>
                  <option value="generated">Generated image/video</option>
                  <option value="branding">Branding image</option>
                  <option value="logo">Logo</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Scope</Label>
                <select
                  className="bg-background border border-border rounded-md px-2 py-1.5 text-xs"
                  value={editScope}
                  onChange={(e) => setEditScope(e.target.value as AssetScope)}
                >
                  <option value="campaign">This campaign only</option>
                  <option value="account">Reusable for this account</option>
                </select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button size="sm" onClick={handleEditSave}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
