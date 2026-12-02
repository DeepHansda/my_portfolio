import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { ApiTool, ApiResponse } from "@portfolio/shared-types";
import { useQuery } from "@tanstack/react-query";
import { Edit2, Plus, Trash2, Wrench } from "lucide-react";
import * as React from "react";
import { DeleteDialog } from "../delete-dialog";
import { ToolModal } from "./tool-modal";

export function Tools() {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedTool, setSelectedTool] = React.useState<ApiTool | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["tools"],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ApiTool[]>>("/api/tools");
      return res.data.data ?? [];
    },
  });

  const handleAdd = () => {
    setSelectedTool(null);
    setModalOpen(true);
  };

  const handleEdit = (tool: ApiTool) => {
    setSelectedTool(tool);
    setModalOpen(true);
  };

  const tools = data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tools</h1>
          <p className="text-sm text-muted-foreground">
            Manage tools, languages, frameworks, and technologies.
          </p>
        </div>
        <Button className="gap-2" onClick={handleAdd}>
          <Plus className="size-4" />
          Add Tool
        </Button>
      </div>

      {isLoading && (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Loading tools...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load tools.
        </div>
      )}

      {!isLoading && !error && tools.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <Wrench className="size-10 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-base">No tools yet</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Add tools and technologies to tag projects and experiences.
          </p>
          <Button className="mt-4 gap-2" variant="outline" onClick={handleAdd}>
            <Plus className="size-4" />
            Add Tool
          </Button>
        </div>
      )}

      {!isLoading && !error && tools.length > 0 && (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {tools.map((tool) => (
            <div
              key={tool._id}
              className="flex items-center justify-between p-4 transition-colors hover:bg-muted/50"
            >
              <div>
                <p className="font-medium text-sm">{tool.name}</p>
                <p className="text-xs text-muted-foreground font-mono">
                  key: {tool.key}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => handleEdit(tool)}
                >
                  <Edit2 className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeletingId(tool._id)}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ToolModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        tool={selectedTool}
      />
      <DeleteDialog
        isOpen={!!deletingId}
        url={"/api/tools"}
        deleteId={deletingId}
        onClose={() => setDeletingId(null)}
        queryKey="tools"
      />
    </div>
  );
}
