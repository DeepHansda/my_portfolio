import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import type { ApiResponse, ApiResume } from '@portfolio/shared-types'
import { Plus, FileText, ExternalLink, Eye, Edit2, Trash2 } from 'lucide-react'
import { PdfPreview } from '@/components/pdf-preview'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { DeleteDialog } from '@/components/delete-dialog'
import { ResumeModal } from './resume-modal'
import { api } from '@/lib/api'

export function Resume() {
  const [modalOpen, setModalOpen] = React.useState(false)
  const [selectedResume, setSelectedResume] = React.useState<ApiResume | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['resumes'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ApiResume[]>>('/api/resumes/all')
      return res.data.data ?? []
    },
  })

  const handleAdd = () => {
    setSelectedResume(null)
    setModalOpen(true)
  }

  const handleEdit = (item: ApiResume) => {
    setSelectedResume(item)
    setModalOpen(true)
  }

  const resumes = data ?? []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Resume Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage and update public resume documents and links.
          </p>
        </div>
        <Button className="gap-2" onClick={handleAdd}>
          <Plus className="size-4" />
          Add Resume
        </Button>
      </div>

      {isLoading && (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Loading resume information...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load resume data.
        </div>
      )}

      {!isLoading && !error && resumes.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <FileText className="size-10 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-base">No resume uploaded</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Provide a resume link to make your CV available for download.
          </p>
        </div>
      )}

      {!isLoading && !error && resumes.length > 0 && (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {resumes.map((item) => (
            <div
              key={item._id}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">Resume Link</p>
                    {item.isActive && (
                      <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate max-w-md font-mono mt-0.5">
                    {item.resume}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => setPreviewUrl(item.resume)}
                >
                  <Eye className="size-3.5" />
                  Preview
                </Button>
                <a
                  href={item.resume}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <ExternalLink className="size-3.5" />
                  Open Link
                </a>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => handleEdit(item)}
                >
                  <Edit2 className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeletingId(item._id)}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ResumeModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        resume={selectedResume}
      />

      <DeleteDialog
        isOpen={Boolean(deletingId)}
        url="/api/resumes"
        deleteId={deletingId}
        queryKey="resumes"
        onClose={() => setDeletingId(null)}
      />

      <Dialog open={Boolean(previewUrl)} onOpenChange={(open) => !open && setPreviewUrl(null)}>
        <DialogContent className="max-w-4xl w-[95vw] h-[85vh] flex flex-col p-6">
          <DialogHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <DialogTitle>Resume Preview</DialogTitle>
              <DialogDescription>
                Previewing PDF document.
              </DialogDescription>
            </div>
            {previewUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium mr-6"
              >
                Open in new tab <ExternalLink className="size-3.5" />
              </a>
            )}
          </DialogHeader>
          <div className="flex-1 w-full min-h-0 rounded-md overflow-hidden border border-border bg-muted/20">
            {previewUrl && <PdfPreview url={previewUrl} className="h-full" />}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
