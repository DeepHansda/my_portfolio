import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { ApiResponse, ApiTech } from "@portfolio/shared-types";
import { useQuery } from "@tanstack/react-query";
import { Edit2, Plus, Trash2, Wrench } from "lucide-react";
import * as React from "react";
import { DeleteDialog } from "../delete-dialog";
import { TechModal } from "./tech-modal";

export function Techs() {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedTech, setSelectedTech] = React.useState<ApiTech | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["techs"],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ApiTech[]>>("/api/techs");
      return res.data.data ?? [];
    },
  });

  const handleAdd = () => {
    setSelectedTech(null);
    setModalOpen(true);
  };

  const handleEdit = (tech: ApiTech) => {
    setSelectedTech(tech);
    setModalOpen(true);
  };

  const techs = data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Techs</h1>
          <p className="text-sm text-muted-foreground">
            Manage languages, frameworks, tools, and technologies.
          </p>
        </div>
        <Button className="gap-2" onClick={handleAdd}>
          <Plus className="size-4" />
          Add Tech
        </Button>
      </div>

      {isLoading && (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Loading techs...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load techs.
        </div>
      )}

      {!isLoading && !error && techs.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <Wrench className="size-10 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-base">No techs yet</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Add technologies to tag projects and experience skills.
          </p>
          <Button className="mt-4 gap-2" variant="outline" onClick={handleAdd}>
            <Plus className="size-4" />
            Add Tech
          </Button>
        </div>
      )}

      {!isLoading && !error && techs.length > 0 && (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {techs.map((tech) => (
            <div
              key={tech._id}
              className="flex items-center justify-between p-4 transition-colors hover:bg-muted/50"
            >
              <div>
                <p className="font-medium text-sm">{tech.name}</p>
                <p className="text-xs text-muted-foreground font-mono">
                  code: {tech.code}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => handleEdit(tech)}
                >
                  <Edit2 className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeletingId(tech._id)}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <TechModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        tech={selectedTech}
      />
      <DeleteDialog
        isOpen={!!deletingId}
        url={"/api/techs"}
        deleteId={deletingId}
        onClose={() => setDeletingId(null)}
        queryKey="techs"
      />
    </div>
  );
}
