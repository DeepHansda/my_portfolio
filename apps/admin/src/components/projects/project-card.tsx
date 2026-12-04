import type { ApiProject } from '@portfolio/shared-types'
import { MarkdownRenderer } from '@portfolio/ui'
import { Link } from '@tanstack/react-router'
import { Calendar, Code2, Edit2, ExternalLink, Eye, ImageIcon, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ProjectCardProps {
  project: ApiProject
  onEdit: (project: ApiProject) => void
  onDelete: (id: string) => void
}

const formatDate = (dateStr?: string | null) => {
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
  onEdit,
  onDelete,
}: ProjectCardProps) {
  const typeName =
    typeof project.type === 'object' && project.type
      ? project.type.name
      : typeof project.type === 'string'
        ? project.type
        : null

  const coverImage = project.project_img?.[0]?.img

  return (
    <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 text-card-foreground shadow-xs transition-shadow hover:shadow-sm">
      <div className="space-y-3">
        <Link to="/projects/$projectId" params={{ projectId: project._id }} className="block">
          {coverImage ? (
            <img
              src={coverImage}
              alt={project.title}
              className="h-40 w-full rounded-md object-cover transition-opacity hover:opacity-90"
            />
          ) : (
            <div className="flex h-40 w-full flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-border bg-muted/40 text-muted-foreground">
              <ImageIcon className="size-6" />
              <span className="text-xs uppercase tracking-wider">No image</span>
            </div>
          )}
        </Link>

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to="/projects/$projectId"
              params={{ projectId: project._id }}
              className="font-semibold text-base line-clamp-1 hover:underline"
            >
              {project.title}
            </Link>
            {typeName && (
              <span className="mt-0.5 inline-block rounded bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
                {typeName}
              </span>
            )}
          </div>
          <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-[11px] font-medium">
            {project.rating ?? 0}/10
          </span>
        </div>

        {project.description && (
          <MarkdownRenderer
            content={project.description}
            className="line-clamp-2 text-xs text-muted-foreground"
          />
        )}

        {project.tech_list && project.tech_list.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {project.tech_list.map((item) => (
              <span
                key={item._id}
                className="rounded-md bg-secondary px-1.5 py-0.5 text-[11px] text-secondary-foreground"
              >
                {item.name || item.code}
              </span>
            ))}
          </div>
        )}

        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-md border border-border/60 bg-muted/20 p-2.5 text-[11px]">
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
            <dt className="text-muted-foreground">Images</dt>
            <dd className="font-medium">{project.project_img?.length ?? 0}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Created</dt>
            <dd>{formatDate(project.createdAt)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex items-center justify-between gap-1 border-t border-border pt-3">
        <div className="flex items-center gap-1">
          {project.visit_link && (
            <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs">
              <a href={project.visit_link} target="_blank" rel="noreferrer">
                <ExternalLink className="size-3.5" />
              </a>
            </Button>
          )}
          {project.git_link && (
            <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs">
              <a href={project.git_link} target="_blank" rel="noreferrer">
                <Code2 className="size-3.5" />
              </a>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
            <Link to="/projects/$projectId" params={{ projectId: project._id }}>
              <Eye className="size-3.5" />
              Details
            </Link>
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
    </div>
  )
}
