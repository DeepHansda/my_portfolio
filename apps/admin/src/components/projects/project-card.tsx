import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ApiProject, ApiResponse } from '@portfolio/shared-types'
import { Calendar, Edit2, Eye, Film, Loader2, Star, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

interface ProjectCardProps {
  project: ApiProject
  onPreview: (project: ApiProject) => void
  onEdit: (project: ApiProject) => void
  onDelete: (id: string) => void
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function ProjectCard({
  project,
  onPreview,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  const queryClient = useQueryClient()

  const toggleShowcase = useMutation({
    mutationFn: async (nextValue: boolean) => {
      const res = await api.put<ApiResponse<ApiProject>>(
        `/api/projects/${project._id}`,
        { showcase_work: nextValue }
      )
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
  })

  const typeName =
    typeof project.type === 'object' && project.type
      ? project.type.name
      : typeof project.type === 'string'
        ? project.type
        : null

  const isShowcased = Boolean(project.showcase_work)

  return (
    <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 text-card-foreground shadow-xs transition-shadow hover:shadow-sm">
      <div className="space-y-3">
        {project.thumbnail?.img ? (
          <img
            src={project.thumbnail.img}
            alt={project.title}
            className="h-40 w-full rounded-md object-cover"
          />
        ) : (
          <div className="flex h-40 w-full flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-border bg-muted/40 text-muted-foreground">
            <Film className="size-6" />
            <span className="text-xs uppercase tracking-wider">
              {project.platform ?? 'Video'}
            </span>
          </div>
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-base line-clamp-1">
              {project.title}
            </h3>
            {typeName && (
              <span className="mt-0.5 inline-block rounded bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                {typeName}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={toggleShowcase.isPending}
            onClick={() => toggleShowcase.mutate(!isShowcased)}
            title={
              isShowcased
                ? 'Remove from home showcase'
                : 'Add to home showcase'
            }
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
              isShowcased
                ? 'border-primary/30 bg-primary/15 text-primary hover:bg-primary/25'
                : 'border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {toggleShowcase.isPending ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Star
                className={`size-3 ${isShowcased ? 'fill-current' : ''}`}
              />
            )}
            {isShowcased ? 'Showcased' : 'Showcase'}
          </button>
        </div>

        {project.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {project.description}
          </p>
        )}

        {project.tech_list && project.tech_list.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {project.tech_list.map((tool) => (
              <span
                key={tool._id}
                className="rounded-md bg-secondary px-1.5 py-0.5 text-[11px] text-secondary-foreground"
              >
                {tool.name}
              </span>
            ))}
          </div>
        )}

        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-md border border-border/60 bg-muted/20 p-2.5 text-[11px]">
          <div>
            <dt className="text-muted-foreground">Platform</dt>
            <dd className="font-medium capitalize">
              {project.platform ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Video ID</dt>
            <dd className="truncate font-mono" title={project.video_id}>
              {project.video_id ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Rating</dt>
            <dd className="font-medium">{project.rating ?? 0}/5</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Thumbnail ID</dt>
            <dd
              className="truncate font-mono"
              title={project.thumbnail?.public_id || 'None'}
            >
              {project.thumbnail?.public_id || '—'}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="flex items-center gap-1 text-muted-foreground">
              <Calendar className="size-3" />
              Duration
            </dt>
            <dd className="font-medium">
              {formatDate(project.duration?.startingDate)} —{' '}
              {formatDate(project.duration?.endingDate)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Created</dt>
            <dd>{formatDate(project.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Updated</dt>
            <dd>{formatDate(project.updatedAt)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted-foreground">Project ID</dt>
            <dd className="truncate font-mono text-[10px]" title={project._id}>
              {project._id}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex items-center justify-end gap-1 border-t border-border pt-3">
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs"
          disabled={!project.video_id || !project.platform}
          onClick={() => onPreview(project)}
        >
          <Eye className="size-3.5" />
          Preview
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => onEdit(project)}
        >
          <Edit2 className="size-3.5" />
          Edit
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => onDelete(project._id)}
        >
          <Trash2 className="size-3.5" />
          Delete
        </Button>
      </div>
    </div>
  )
}
