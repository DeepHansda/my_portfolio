import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { ApiProjectType, ApiResponse } from "@portfolio/shared-types";
import { useQuery } from "@tanstack/react-query";
import { Edit2, Plus, Tag, Trash2 } from "lucide-react";
import * as React from "react";
import { DeleteDialog } from "../delete-dialog";
import { ProjectCategoryModal } from "./project-category-modal";

export function ProjectCategories() {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedCategory, setSelectedCategory] =
    React.useState<ApiProjectType | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["project-categories"],
    queryFn: async () => {
      const res =
        await api.get<ApiResponse<ApiProjectType[]>>("/api/project-types");
      return res.data.data ?? [];
    },
  });

  const handleAdd = () => {
    setSelectedCategory(null);
    setModalOpen(true);
  };

  const handleEdit = (category: ApiProjectType) => {
    setSelectedCategory(category);
    setModalOpen(true);
  };

  const projectCategories = data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Project Categories
          </h1>
          <p className="text-sm text-muted-foreground">
            Categorize projects (e.g. Full Stack, Frontend, Mobile).
          </p>
        </div>
        <Button className="gap-2" onClick={handleAdd}>
          <Plus className="size-4" />
          Add Category
        </Button>
      </div>

      {isLoading && (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Loading project categories...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load project categories.
        </div>
      )}

      {!isLoading && !error && projectCategories.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <Tag className="size-10 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-base">No project categories yet</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Add project categories to help organize and filter portfolio works.
          </p>
          <Button className="mt-4 gap-2" variant="outline" onClick={handleAdd}>
            <Plus className="size-4" />
            Add Category
          </Button>
        </div>
      )}

      {!isLoading && !error && projectCategories.length > 0 && (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {projectCategories.map((category) => (
            <div
              key={category._id}
              className="flex items-center justify-between p-4 transition-colors hover:bg-muted/50"
            >
              <div>
                <p className="font-medium text-sm">{category.name}</p>
                <p className="text-xs text-muted-foreground font-mono">
                  key: {category.key}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => handleEdit(category)}
                >
                  <Edit2 className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeletingId(category._id)}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProjectCategoryModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        projectCategory={selectedCategory}
      />
      <DeleteDialog
        isOpen={!!deletingId}
        url={"/api/project-types"}
        deleteId={deletingId}
        onClose={() => setDeletingId(null)}
        queryKey="project-categories"
      />
    </div>
  );
}
