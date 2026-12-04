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
} from "@portfolio/shared-types";
import { useQuery } from "@tanstack/react-query";
import { Layers, Plus, X } from "lucide-react";
import * as React from "react";
import { ProjectCard } from "./project-card";
import { ProjectModal } from "./project-modal";

export function Projects() {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedProject, setSelectedProject] =
    React.useState<ApiProject | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");

  const handleAdd = () => {
    setSelectedProject(null);
    setModalOpen(true);
  };

  const handleEdit = (project: ApiProject) => {
    setSelectedProject(project);
    setModalOpen(true);
  };

  const { data: categories = [] } = useQuery({
    queryKey: ["project-categories"],
    queryFn: async () => {
      const res =
        await api.get<ApiResponse<ApiProjectType[]>>("/api/project-types");
      return res.data.data ?? [];
    },
  });

  const { data: projects = [], isLoading, error } = useQuery({
    queryKey: ["projects", { type: categoryFilter }],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (categoryFilter !== "all") params.type = categoryFilter;

      const res = await api.get<ApiResponse<ApiProject[]>>("/api/projects", {
        params,
      });
      return res.data.data ?? [];
    },
  });

  const hasActiveFilters = categoryFilter !== "all";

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
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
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

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs text-muted-foreground"
            onClick={() => setCategoryFilter("all")}
          >
            <X className="size-3.5" />
            Clear filter
          </Button>
        )}
      </div>

      {isLoading && (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Loading projects...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load projects.
        </div>
      )}

      {!isLoading && !error && projects.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <Layers className="size-10 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-base">
            {hasActiveFilters ? "No matching projects" : "No projects yet"}
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            {hasActiveFilters
              ? "Try clearing the category filter to view all projects."
              : "Add your first portfolio project to showcase your work."}
          </p>
          {hasActiveFilters ? (
            <Button
              className="mt-4 gap-2"
              variant="outline"
              onClick={() => setCategoryFilter("all")}
            >
              <X className="size-4" />
              Clear filter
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project._id}
              project={project}
              onEdit={handleEdit}
              onDelete={setDeletingId}
            />
          ))}
        </div>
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
    </div>
  );
}
