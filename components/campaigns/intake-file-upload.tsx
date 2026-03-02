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

export interface AssetWithContext {
  file: File
  context: string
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
  const [pendingContext, setPendingContext] = useState("")
  const [editIndex, setEditIndex] = useState<number | null>(null)
  const [editContext, setEditContext] = useState("")

  const handleSelect = (selected: FileList | null) => {
    if (!selected?.length) return
    const first = selected[0]
    setPendingFile(first)
    setPendingContext("")
    if (fileInputRef.current) fileInputRef.current.value = ""
    if (selected.length > 1) {
      const remaining = Array.from(selected).slice(1).map((f) => ({ file: f, context: "" }))
      onFilesChange([...files, ...remaining])
    }
  }

  const handleConfirmAdd = () => {
    if (!pendingFile) return
    onFilesChange([...files, { file: pendingFile, context: pendingContext.trim() }])
    setPendingFile(null)
    setPendingContext("")
  }

  const handleRemove = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index))
  }

  const handleEditOpen = (index: number) => {
    setEditIndex(index)
    setEditContext(files[index].context)
  }

  const handleEditSave = () => {
    if (editIndex === null) return
    const updated = files.map((f, i) =>
      i === editIndex ? { ...f, context: editContext.trim() } : f
    )
    onFilesChange(updated)
    setEditIndex(null)
    setEditContext("")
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
                  {asset.context ? (
                    <p className="text-xs text-muted-foreground truncate">{asset.context}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground/50 italic">No context added</p>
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
      <Dialog open={!!pendingFile} onOpenChange={(open) => { if (!open) { setPendingFile(null); setPendingContext("") } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add context for asset</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
              {pendingFile && (() => {
                const Icon = FILE_ICONS[getFileCategory(pendingFile)] ?? FileText
                return <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
              })()}
              <span className="text-sm font-medium text-foreground truncate">{pendingFile?.name}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">How should AI use this asset?</Label>
              <Textarea
                value={pendingContext}
                onChange={(e) => setPendingContext(e.target.value)}
                placeholder='e.g. "Use as the primary hero image for Meta ads" or "This is our brand logo — overlay on all visuals"'
                className="min-h-24 resize-none text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Describe the asset type, where it should appear, and any constraints.
              </p>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => { setPendingFile(null); setPendingContext("") }}>
              Skip
            </Button>
            <Button size="sm" onClick={handleConfirmAdd}>
              Add Asset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit context modal */}
      <Dialog open={editIndex !== null} onOpenChange={(open) => { if (!open) { setEditIndex(null); setEditContext("") } }}>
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
                <span className="text-sm font-medium text-foreground truncate">{files[editIndex].file.name}</span>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">How should AI use this asset?</Label>
              <Textarea
                value={editContext}
                onChange={(e) => setEditContext(e.target.value)}
                placeholder='e.g. "Use as the primary hero image for Meta ads"'
                className="min-h-24 resize-none text-sm"
              />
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
