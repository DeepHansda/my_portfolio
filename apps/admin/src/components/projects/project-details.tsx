import * as React from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Code2,
  Edit2,
  ExternalLink,
  ImageIcon,
  Star,
  Trash2,
} from "lucide-react";
import type { ApiProject, ApiResponse } from "@portfolio/shared-types";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { MarkdownRenderer } from "@portfolio/ui";
import { DeleteDialog } from "@/components/delete-dialog";
import { ProjectModal } from "./project-modal";

interface ProjectDetailsProps {
  projectId: string;
}

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export function ProjectDetails({ projectId }: ProjectDetailsProps) {
  const navigate = useNavigate();
  const [activeImageIdx, setActiveImageIdx] = React.useState(0);
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const { data: project, isLoading, error } = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ApiProject>>(
        `/api/projects/${projectId}`,
      );
      return res.data.data;
    },
  });

  React.useEffect(() => {
    setActiveImageIdx(0);
  }, [projectId]);

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border p-10 text-center text-sm text-muted-foreground">
        Loading project details...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild className="gap-1.5">
          <Link to="/projects">
            <ArrowLeft className="size-4" />
            Back to Projects
          </Link>
        </Button>
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-6 text-sm text-destructive">
          Failed to load project details.
        </div>
      </div>
    );
  }

  const images = project.project_img ?? [];
  const activeImage = images[activeImageIdx]?.img;
  const typeName =
    typeof project.type === "object" && project.type
      ? project.type.name
      : typeof project.type === "string"
        ? project.type
        : null;

  const prevImage = () =>
    setActiveImageIdx((i) => (i - 1 + images.length) % images.length);
  const nextImage = () =>
    setActiveImageIdx((i) => (i + 1) % images.length);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild className="gap-1.5">
          <Link to="/projects">
            <ArrowLeft className="size-4" />
            Back to Projects
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {project.visit_link && (
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <a href={project.visit_link} target="_blank" rel="noreferrer">
                <ExternalLink className="size-3.5" />
                Live Site
              </a>
            </Button>
          )}
          {project.git_link && (
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <a href={project.git_link} target="_blank" rel="noreferrer">
                <Code2 className="size-3.5" />
                Repository
              </a>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setEditOpen(true)}
          >
            <Edit2 className="size-3.5" />
            Edit
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className="gap-1.5"
            onClick={() => setDeleting(true)}
          >
            <Trash2 className="size-3.5" />
            Delete
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight">{project.title}</h1>
          {typeName && (
            <span className="rounded bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
              {typeName}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-xs font-medium">
            <Star className="size-3 fill-current" />
            {project.rating ?? 0}/10
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Calendar className="size-3.5" />
            {formatDate(project.duration?.startingDate)} —{" "}
            {formatDate(project.duration?.endingDate)}
          </span>
          <span className="font-mono">ID: {project._id}</span>
        </div>
      </div>

      {/* Image Gallery */}
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        {activeImage ? (
          <div className="relative overflow-hidden rounded-md border border-border bg-muted/30">
            <img
              src={activeImage}
              alt={`${project.title} screenshot ${activeImageIdx + 1}`}
              className="max-h-[480px] w-full object-contain"
            />
            {images.length > 1 && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-8 rounded-full opacity-85 hover:opacity-100"
                  onClick={prevImage}
                  aria-label="Previous image"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="absolute right-3 top-1/2 -translate-y-1/2 size-8 rounded-full opacity-85 hover:opacity-100"
                  onClick={nextImage}
                  aria-label="Next image"
                >
                  <ChevronRight className="size-4" />
                </Button>
                <span className="absolute bottom-3 right-3 rounded-full bg-background/85 px-2.5 py-0.5 text-xs font-medium">
                  {activeImageIdx + 1} / {images.length}
                </span>
              </>
            )}
          </div>
        ) : (
          <div className="flex h-56 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted/30 text-muted-foreground">
            <ImageIcon className="size-8" />
            <span className="text-xs uppercase tracking-wider">
              No project images uploaded
            </span>
          </div>
        )}

        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {images.map((item, idx) => (
              <button
                key={item._id || idx}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded border-2 transition-all cursor-pointer ${
                  idx === activeImageIdx
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border opacity-70 hover:opacity-100"
                }`}
              >
                <img
                  src={item.img}
                  alt={`Thumbnail ${idx + 1}`}
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tech Stack */}
      {project.tech_list && project.tech_list.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4 space-y-2">
          <h2 className="text-sm font-semibold">Tech Stack</h2>
          <div className="flex flex-wrap gap-1.5">
            {project.tech_list.map((item) => (
              <span
                key={item._id}
                className="rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
              >
                {item.name || item.code}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Description (HTML) */}
      <div className="rounded-lg border border-border bg-card p-5 space-y-2">
        <h2 className="text-sm font-semibold">Description</h2>
        {project.description ? (
          <MarkdownRenderer
            content={project.description}
            className="text-muted-foreground [&_strong]:text-foreground [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground [&_a]:text-primary [&_code]:bg-muted [&_pre]:bg-muted"
          />
        ) : (
          <p className="text-sm text-muted-foreground">No description provided.</p>
        )}
      </div>

      <ProjectModal
        open={editOpen}
        onOpenChange={setEditOpen}
        project={project}
      />

      <DeleteDialog
        isOpen={deleting}
        url="/api/projects"
        deleteId={project._id}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate({ to: "/projects" })}
        queryKey="projects"
      />
    </div>
  );
}
