import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { ApiExperience, ApiResponse } from "@portfolio/shared-types";
import { MarkdownRenderer } from "@portfolio/ui";
import { useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness, Edit2, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { ExperienceModal } from "./experience-modal";

function CompanyLogo({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40">
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          className="size-full object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <BriefcaseBusiness className="size-6 text-muted-foreground" />
      )}
    </div>
  );
}

export function Experiences() {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedExperience, setSelectedExperience] =
    React.useState<ApiExperience | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["experiences"],
    queryFn: async () => {
      const res =
        await api.get<ApiResponse<ApiExperience[]>>("/api/experiences");
      return res.data.data ?? [];
    },
  });

  const handleAdd = () => {
    setSelectedExperience(null);
    setModalOpen(true);
  };

  const handleEdit = (exp: ApiExperience) => {
    setSelectedExperience(exp);
    setModalOpen(true);
  };

  const experiences = data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Work Experiences
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage career history, roles, and skills.
          </p>
        </div>
        <Button className="gap-2" onClick={handleAdd}>
          <Plus className="size-4" />
          Add Experience
        </Button>
      </div>

      {isLoading && (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Loading experiences...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load experiences.
        </div>
      )}

      {!isLoading && !error && experiences.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <BriefcaseBusiness className="size-10 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-base">No experiences added</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Add employment history and freelance engagements to display on the
            portfolio.
          </p>
          <Button className="mt-4 gap-2" variant="outline" onClick={handleAdd}>
            <Plus className="size-4" />
            Add Experience
          </Button>
        </div>
      )}

      {!isLoading && !error && experiences.length > 0 && (
        <div className="space-y-4">
          {experiences.map((exp) => (
            <div
              key={exp._id}
              className="rounded-lg border border-border bg-card p-5 text-card-foreground shadow-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <CompanyLogo src={exp.companyLogo} alt={exp.companyName} />
                    <h2 className="font-semibold text-base">{exp.title}</h2>
                    <div className="rounded-md bg-secondary px-2">
                      <h3 className="font-semibold text-base">
                        {exp.position}
                      </h3>
                    </div>
                  </div>
                  <div className="rounded-md bg-secondary px-2 w-fit mt-4">
                    <p className="text-sm text-muted-foreground">
                      {exp.companyName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {(exp.duration?.joiningDate || exp.duration?.leavingDate) && (
                    <span className="text-xs text-muted-foreground">
                      {exp.duration?.joiningDate
                        ? new Date(exp.duration.joiningDate).toLocaleDateString(
                            undefined,
                            { year: "numeric", month: "short" },
                          )
                        : "Start"}
                      {" — "}
                      {exp.duration?.leavingDate
                        ? new Date(exp.duration.leavingDate).toLocaleDateString(
                            undefined,
                            { year: "numeric", month: "short" },
                          )
                        : "Present"}
                    </span>
                  )}
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => handleEdit(exp)}
                    >
                      <Edit2 className="size-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeletingId(exp._id)}
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
              {exp.des && (
                <MarkdownRenderer
                  content={exp.des}
                  className="mt-3 text-muted-foreground line-clamp-3 [&_strong]:text-foreground [&_a]:text-primary [&_code]:bg-muted"
                />
              )}
              {exp.skills && exp.skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {exp.skills.map((skill) => (
                    <span
                      key={skill._id}
                      className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
                    >
                      {skill.name || skill.code}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ExperienceModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        experience={selectedExperience}
      />
      <DeleteDialog
        isOpen={!!deletingId}
        url="/api/experiences"
        deleteId={deletingId}
        onClose={() => setDeletingId(null)}
        queryKey="experiences"
      />
    </div>
  );
}
