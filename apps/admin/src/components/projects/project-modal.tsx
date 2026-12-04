import { api } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import type {
  ApiProject,
  ApiProjectImage,
  ApiProjectType,
  ApiResponse,
  ApiTech,
} from "@portfolio/shared-types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { ChevronDown, ImagePlus, Loader2, X } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MarkdownEditor } from "@/components/ui/markdown-editor";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const projectSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  type: z.string().trim().min(1, "Project category is required"),
  description: z.string().trim().min(1, "Description is required"),
  visit_link: z.string().trim().min(1, "Visit link is required"),
  git_link: z.string().trim().min(1, "Git link is required"),
  startingDate: z.string().min(1, "Starting date is required"),
  endingDate: z.string().min(1, "Ending date is required"),
  rating: z
    .number()
    .min(0, "Rating must be 0-10")
    .max(10, "Rating must be 0-10"),
  tech_list: z.array(z.string()),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;

interface ProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: ApiProject | null;
}

const formatDateForInput = (dateStr?: string | null) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
};

export function ProjectModal({
  open,
  onOpenChange,
  project,
}: ProjectModalProps) {
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [techSearch, setTechSearch] = React.useState("");
  const [retainedImages, setRetainedImages] = React.useState<ApiProjectImage[]>(
    [],
  );
  const [imageFiles, setImageFiles] = React.useState<File[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const isEditing = Boolean(project?._id);

  const { data: projectCategories = [], isLoading: isLoadingCategories } =
    useQuery({
      queryKey: ["project-categories"],
      queryFn: async () => {
        const res =
          await api.get<ApiResponse<ApiProjectType[]>>("/api/project-types");
        return res.data.data ?? [];
      },
    });

  const { data: techs = [], isLoading: isLoadingTechs } = useQuery({
    queryKey: ["techs"],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ApiTech[]>>("/api/techs");
      return res.data.data ?? [];
    },
  });

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      title: "",
      type: "",
      description: "",
      visit_link: "",
      git_link: "",
      startingDate: "",
      endingDate: "",
      rating: 0,
      tech_list: [],
    },
  });

  React.useEffect(() => {
    if (open) {
      if (project) {
        const typeId =
          typeof project.type === "object" && project.type
            ? project.type._id
            : typeof project.type === "string"
              ? project.type
              : "";
        form.reset({
          title: project.title || "",
          type: typeId,
          description: project.description || "",
          visit_link: project.visit_link || "",
          git_link: project.git_link || "",
          startingDate: formatDateForInput(project.duration?.startingDate),
          endingDate: formatDateForInput(project.duration?.endingDate),
          rating: project.rating ?? 0,
          tech_list: (project.tech_list || [])
            .map((t) => t._id)
            .filter(Boolean),
        });
        setRetainedImages(project.project_img || []);
      } else {
        form.reset({
          title: "",
          type: "",
          description: "",
          visit_link: "",
          git_link: "",
          startingDate: "",
          endingDate: "",
          rating: 0,
          tech_list: [],
        });
        setRetainedImages([]);
      }
      setImageFiles([]);
      setTechSearch("");
      setErrorMessage(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [open, project, form]);

  const mutation = useMutation({
    mutationFn: async (values: ProjectFormValues) => {
      const formData = new FormData();
      formData.append("title", values.title);
      formData.append("type", values.type);
      formData.append("description", values.description);
      formData.append("visit_link", values.visit_link);
      formData.append("git_link", values.git_link);
      formData.append("startingDate", values.startingDate);
      formData.append("endingDate", values.endingDate);
      formData.append("rating", String(values.rating));
      formData.append("tech_list", JSON.stringify(values.tech_list));

      if (isEditing) {
        formData.append(
          "retained_images",
          JSON.stringify(retainedImages.map((img) => img._id || img.img)),
        );
      }

      const maxNew = Math.max(0, 4 - retainedImages.length);
      for (const file of imageFiles.slice(0, maxNew)) {
        formData.append("img", file);
      }

      const url =
        isEditing && project?._id
          ? `/api/projects/${project._id}`
          : "/api/projects";
      const method = isEditing ? api.put : api.post;
      const res = await method<ApiResponse<ApiProject>>(url, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      if (project?._id) {
        queryClient.invalidateQueries({ queryKey: ["project", project._id] });
      }
      onOpenChange(false);
    },
    onError: (error) => {
      if (axios.isAxiosError(error)) {
        setErrorMessage(
          error.response?.data?.message ||
            (isEditing
              ? "Failed to update project."
              : "Failed to create project."),
        );
      } else {
        setErrorMessage("An unexpected error occurred. Please try again.");
      }
    },
  });

  const onSubmit = (values: ProjectFormValues) => {
    setErrorMessage(null);
    mutation.mutate(values);
  };

  const isPending = mutation.isPending;
  const maxNewFiles = Math.max(0, 4 - retainedImages.length);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[80vw] w-[80vw] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Project" : "Add Project"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update project details, screenshots, links, and tech stack."
              : "Create a new portfolio project with screenshots, links, and tech stack."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {errorMessage && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive">
                {errorMessage}
              </div>
            )}

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. Portfolio App"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select
                      disabled={isPending || isLoadingCategories}
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {projectCategories.map((cat) => (
                          <SelectItem key={cat._id} value={cat._id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="rating"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rating (0–10)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        max={10}
                        step={0.5}
                        disabled={isPending}
                        value={field.value}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="visit_link"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Live URL</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://example.com"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="git_link"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Repository URL</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://github.com/..."
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="startingDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input type="date" disabled={isPending} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="endingDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date</FormLabel>
                    <FormControl>
                      <Input type="date" disabled={isPending} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-2">
              <FormLabel>Project Images (max 4)</FormLabel>
              {retainedImages.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {retainedImages.map((imgObj, idx) => (
                    <div
                      key={imgObj._id || imgObj.img || idx}
                      className="relative aspect-video overflow-hidden rounded border border-border bg-muted"
                    >
                      <img
                        src={imgObj.img}
                        alt={`Existing ${idx + 1}`}
                        className="size-full object-cover"
                      />
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          setRetainedImages((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        className="absolute right-1 top-1 rounded-full bg-background/85 p-0.5 text-foreground shadow-xs hover:bg-destructive hover:text-destructive-foreground cursor-pointer"
                        aria-label="Remove existing image"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2">
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={isPending || maxNewFiles === 0}
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []).slice(
                      0,
                      maxNewFiles,
                    );
                    setImageFiles(files);
                  }}
                />
                {imageFiles.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setImageFiles([]);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                  >
                    <X className="size-4" />
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <ImagePlus className="size-3.5" />
                {maxNewFiles === 0
                  ? "4/4 images retained. Remove an existing image to upload a new one."
                  : imageFiles.length > 0
                    ? `${imageFiles.length} new image(s) selected (${retainedImages.length + imageFiles.length}/4 total)`
                    : `Optional screenshots (${retainedImages.length}/4 currently).`}
              </p>
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <MarkdownEditor
                      value={field.value}
                      onChange={field.onChange}
                      disabled={isPending}
                      placeholder="Describe the project, architecture, and key features in Markdown..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tech_list"
              render={({ field }) => {
                const selectedIds = field.value || [];
                const selectedTechs = techs.filter((t) =>
                  selectedIds.includes(t._id),
                );
                const filteredTechs = techs.filter((t) =>
                  t.name.toLowerCase().includes(techSearch.toLowerCase()),
                );

                const toggleTech = (id: string) => {
                  field.onChange(
                    selectedIds.includes(id)
                      ? selectedIds.filter((k) => k !== id)
                      : [...selectedIds, id],
                  );
                };

                return (
                  <FormItem>
                    <FormLabel>Tech Stack</FormLabel>
                    <FormControl>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            role="combobox"
                            disabled={isPending || isLoadingTechs}
                            className="w-full justify-between font-normal text-muted-foreground hover:text-foreground"
                          >
                            <span>
                              {isLoadingTechs
                                ? "Loading techs..."
                                : selectedIds.length === 0
                                  ? "Select techs..."
                                  : `${selectedIds.length} tech${selectedIds.length > 1 ? "s" : ""} selected`}
                            </span>
                            <ChevronDown className="size-4 opacity-50 shrink-0" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          className="w-(--radix-dropdown-menu-trigger-width) min-w-[280px] p-2 space-y-1"
                          align="start"
                        >
                          <div className="px-1 pb-1">
                            <Input
                              placeholder="Search techs..."
                              value={techSearch}
                              onChange={(e) => setTechSearch(e.target.value)}
                              className="h-8 text-xs"
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                            />
                          </div>
                          <div className="max-h-52 overflow-y-auto space-y-0.5">
                            {filteredTechs.length === 0 ? (
                              <p className="p-2 text-center text-xs text-muted-foreground">
                                {techs.length === 0
                                  ? "No techs available."
                                  : "No matching techs found."}
                              </p>
                            ) : (
                              filteredTechs.map((tech) => (
                                <DropdownMenuCheckboxItem
                                  key={tech._id}
                                  checked={selectedIds.includes(tech._id)}
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    toggleTech(tech._id);
                                  }}
                                  className="cursor-pointer text-xs"
                                >
                                  <span>{tech.name}</span>
                                  <span className="ml-auto text-[10px] text-muted-foreground font-mono">
                                    {tech.code}
                                  </span>
                                </DropdownMenuCheckboxItem>
                              ))
                            )}
                          </div>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </FormControl>

                    {selectedTechs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedTechs.map((tech) => (
                          <span
                            key={tech._id}
                            className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
                          >
                            {tech.name}
                            <button
                              type="button"
                              onClick={() => toggleTech(tech._id)}
                              disabled={isPending}
                              className="rounded-full hover:bg-secondary-foreground/20 p-0.5 transition-colors cursor-pointer"
                            >
                              <X className="size-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <FormDescription className="text-xs">
                      Select technologies used in this project.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    {isEditing ? "Saving..." : "Creating..."}
                  </>
                ) : isEditing ? (
                  "Save Changes"
                ) : (
                  "Create Project"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
