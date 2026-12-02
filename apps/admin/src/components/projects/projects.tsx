import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api";
import type {
  ApiProject,
  ApiProjectType,
  ApiResponse,
  ProjectsResponse,
} from "@portfolio/shared-types";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Layers, Plus, X } from "lucide-react";
import * as React from "react";
import { ProjectCard } from "./project-card";
import { ProjectModal } from "./project-modal";
import { ProjectPreviewModal } from "./project-preview-modal";

const PAGE_SIZE = 9;

export function Projects() {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedProject, setSelectedProject] =
    React.useState<ApiProject | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [previewProject, setPreviewProject] = React.useState<ApiProject | null>(
    null,
  );
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [platformFilter, setPlatformFilter] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);

  const { data: categories = [] } = useQuery({
    queryKey: ["project-categories"],
    queryFn: async () => {
      const res =
        await api.get<ApiResponse<ApiProjectType[]>>("/api/project-types");
      return res.data.data ?? [];
    },
  });

  const { data, isLoading, error } = useQuery({
    queryKey: [
      "projects",
      {
        page,
        limit: PAGE_SIZE,
        type: categoryFilter,
        platform: platformFilter,
      },
    ],
    queryFn: async () => {
      const params: Record<string, string | number> = {
        page,
        limit: PAGE_SIZE,
      };
      if (categoryFilter !== "all") params.type = categoryFilter;
      if (platformFilter !== "all") params.platform = platformFilter;

      const res = await api.get<ApiResponse<ProjectsResponse>>(
        "/api/projects",
        { params },
      );
      return res.data.data;
    },
    placeholderData: keepPreviousData,
  });

  const handleAdd = () => {
    setSelectedProject(null);
    setModalOpen(true);
  };

  const handleEdit = (project: ApiProject) => {
    setSelectedProject(project);
    setModalOpen(true);
  };

  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value);
    setPage(1);
  };

  const handlePlatformChange = (value: string) => {
    setPlatformFilter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setCategoryFilter("all");
    setPlatformFilter("all");
    setPage(1);
  };

  const hasActiveFilters = categoryFilter !== "all" || platformFilter !== "all";
  const projects = data?.projects ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-sm text-muted-foreground">
            Manage showcase portfolio projects and case studies.
          </p>
        </div>
        <Button className="gap-2" onClick={handleAdd}>
          <Plus className="size-4" />
          Add Project
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={categoryFilter} onValueChange={handleCategoryChange}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat._id} value={cat._id}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={platformFilter} onValueChange={handlePlatformChange}>
          <SelectTrigger className="w-[170px]">
            <SelectValue placeholder="All Platforms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Platforms</SelectItem>
            <SelectItem value="youtube">YouTube</SelectItem>
            <SelectItem value="instagram">Instagram</SelectItem>
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-muted-foreground"
            onClick={clearFilters}
          >
            <X className="size-3.5" />
            Clear filters
          </Button>
        )}

        {pagination && (
          <span className="ml-auto text-xs text-muted-foreground">
            {pagination.total} {pagination.total === 1 ? "project" : "projects"}
          </span>
        )}
      </div>

      {isLoading && (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Loading projects...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load projects. Please try again.
        </div>
      )}

      {!isLoading && !error && projects.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <Layers className="size-10 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-base">No projects found</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            {hasActiveFilters
              ? "No projects match the selected filters."
              : "You have not added any projects yet. Click the button above to add your first project."}
          </p>
          {hasActiveFilters ? (
            <Button
              className="mt-4 gap-2"
              variant="outline"
              onClick={clearFilters}
            >
              <X className="size-4" />
              Clear filters
            </Button>
          ) : (
            <Button
              className="mt-4 gap-2"
              variant="outline"
              onClick={handleAdd}
            >
              <Plus className="size-4" />
              Add Project
            </Button>
          )}
        </div>
      )}

      {!isLoading && !error && projects.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard
                key={project._id}
                project={project}
                onPreview={setPreviewProject}
                onEdit={handleEdit}
                onDelete={setDeletingId}
              />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Button>
                {Array.from(
                  { length: pagination.totalPages },
                  (_, idx) => idx + 1,
                ).map((pageNum) => (
                  <Button
                    key={pageNum}
                    variant={
                      pageNum === pagination.page ? "default" : "outline"
                    }
                    size="sm"
                    className="w-8 px-0"
                    onClick={() => setPage(pageNum)}
                  >
                    {pageNum}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1"
                  disabled={page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <ProjectModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        project={selectedProject}
      />

      <DeleteDialog
        isOpen={!!deletingId}
        url="/api/projects"
        deleteId={deletingId}
        onClose={() => setDeletingId(null)}
        queryKey="projects"
      />

      <ProjectPreviewModal
        project={previewProject}
        onClose={() => setPreviewProject(null)}
      />
    </div>
  );
}
