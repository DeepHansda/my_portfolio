import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ImagePlus, Loader2, X } from "lucide-react";
import axios from "axios";
import type {
  ApiProject,
  ApiProjectType,
  ApiResponse,
  ApiTool,
} from "@portfolio/shared-types";
import { api } from "@/lib/api";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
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
  platform: z.enum(["youtube", "instagram"], {
    message: "Platform is required",
  }),
  video_id: z.string().trim().min(1, "Video ID is required"),
  thumbnailUrl: z.string().trim().optional(),
  startingDate: z.string().min(1, "Starting date is required"),
  endingDate: z.string().min(1, "Ending date is required"),
  rating: z
    .number()
    .min(0, "Rating must be between 0 and 5")
    .max(5, "Rating must be between 0 and 5"),
  showcase_work: z.boolean(),
  description: z.string().trim().min(1, "Description is required"),
  tech_list: z.array(z.string()),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;

interface ProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: ApiProject | null;
}

const formatDateForInput = (dateStr?: string) => {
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
  const [toolSearch, setToolSearch] = React.useState("");
  const [thumbnailFile, setThumbnailFile] = React.useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = React.useState<string | null>(
    null,
  );
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const isEditing = Boolean(project?._id);

  const { data: projectCategories = [], isLoading: isLoadingCategories } = useQuery({
    queryKey: ["project-categories"],
    queryFn: async () => {
      const res =
        await api.get<ApiResponse<ApiProjectType[]>>("/api/project-types");
      return res.data.data ?? [];
    },
  });

  const { data: tools = [], isLoading: isLoadingTools } = useQuery({
    queryKey: ["tools"],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ApiTool[]>>("/api/tools");
      return res.data.data ?? [];
    },
  });

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      title: "",
      type: "",
      platform: "youtube",
      video_id: "",
      thumbnailUrl: "",
      startingDate: "",
      endingDate: "",
      rating: 0,
      showcase_work: false,
      description: "",
      tech_list: [],
    },
  });

  React.useEffect(() => {
    return () => {
      if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    };
  }, [filePreviewUrl]);

  React.useEffect(() => {
    if (open) {
      if (project) {
        const typeId =
          typeof project.type === "object" && project.type
            ? project.type._id
            : typeof project.type === "string"
              ? project.type
              : "";
        const initialTechIds = (project.tech_list || [])
          .map((t) => t._id)
          .filter((id): id is string => Boolean(id));

        form.reset({
          title: project.title || "",
          type: typeId,
          platform: project.platform || "youtube",
          video_id: project.video_id || "",
          thumbnailUrl: project.thumbnail?.img || "",
          startingDate: formatDateForInput(project.duration?.startingDate),
          endingDate: formatDateForInput(project.duration?.endingDate),
          rating: project.rating ?? 0,
          showcase_work: Boolean(project.showcase_work),
          description: project.description || "",
          tech_list: initialTechIds,
        });
      } else {
        form.reset({
          title: "",
          type: "",
          platform: "youtube",
          video_id: "",
          thumbnailUrl: "",
          startingDate: "",
          endingDate: "",
          rating: 0,
          showcase_work: false,
          description: "",
          tech_list: [],
        });
      }
      setThumbnailFile(null);
      setFilePreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      setErrorMessage(null);
      setToolSearch("");
      mutation.reset();
    }
  }, [open, project, form]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setThumbnailFile(file);
    setFilePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  };

  const clearThumbnail = () => {
    setThumbnailFile(null);
    setFilePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    form.setValue("thumbnailUrl", "");
  };

  const mutation = useMutation({
    mutationFn: async (values: ProjectFormValues) => {
      const formData = new FormData();
      formData.append("title", values.title);
      formData.append("type", values.type);
      formData.append("platform", values.platform);
      formData.append("video_id", values.video_id);
      formData.append("startingDate", values.startingDate);
      formData.append("endingDate", values.endingDate);
      formData.append("rating", String(values.rating));
      formData.append("showcase_work", String(values.showcase_work));
      formData.append("description", values.description);
      formData.append("tech_list", JSON.stringify(values.tech_list));

      if (thumbnailFile) {
        formData.append("thumbnail", thumbnailFile);
      } else {
        formData.append("thumbnail", values.thumbnailUrl?.trim() || "");
      }

      // Override default application/json so browser sets multipart boundary
      const config = { headers: { "Content-Type": undefined } };

      if (isEditing && project?._id) {
        const res = await api.put<ApiResponse<ApiProject>>(
          `/api/projects/${project._id}`,
          formData,
          config,
        );
        return res.data;
      }

      const res = await api.post<ApiResponse<ApiProject>>(
        "/api/projects",
        formData,
        config,
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onOpenChange(false);
      form.reset();
    },
    onError: (error) => {
      if (axios.isAxiosError(error)) {
        const msg =
          error.response?.data?.message ||
          (isEditing
            ? "Failed to update project."
            : "Failed to create project.");
        setErrorMessage(msg);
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
  const watchedThumbnailUrl = form.watch("thumbnailUrl");
  const previewSrc = filePreviewUrl || watchedThumbnailUrl?.trim() || "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Project" : "Add Project"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update details, video ID, or thumbnail for this portfolio project."
              : "Add a new video project to showcase on your portfolio."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {errorMessage && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Project Title</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Midnight in Paris"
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
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Project Category</FormLabel>
                    <Select
                      disabled={isPending || isLoadingCategories}
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={
                              isLoadingCategories
                                ? "Loading categories..."
                                : "Select project category"
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {projectCategories.map((c) => (
                          <SelectItem key={c._id} value={c._id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="platform"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Platform</FormLabel>
                    <Select
                      disabled={isPending}
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select platform" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="youtube">YouTube</SelectItem>
                        <SelectItem value="instagram">Instagram</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="video_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Video ID</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. dQw4w9WgXcQ or C4nPWbPkjkI"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-2 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <FormLabel className="text-sm">Thumbnail (Optional)</FormLabel>
                {previewSrc && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearThumbnail}
                    disabled={isPending}
                    className="h-6 px-2 text-xs text-muted-foreground hover:text-destructive"
                  >
                    <X className="mr-1 size-3" />
                    Clear
                  </Button>
                )}
              </div>

              {previewSrc && (
                <div className="overflow-hidden rounded-md border border-border bg-muted/20">
                  <img
                    src={previewSrc}
                    alt="Thumbnail preview"
                    className="h-36 w-full object-cover"
                  />
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <ImagePlus className="size-3.5" />
                    Upload Image (JPEG, PNG, WebP)
                  </label>
                  <Input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={isPending}
                    onChange={handleFileChange}
                    className="cursor-pointer text-xs"
                  />
                </div>

                <FormField
                  control={form.control}
                  name="thumbnailUrl"
                  render={({ field }) => (
                    <FormItem className="space-y-1">
                      <FormLabel className="text-xs text-muted-foreground font-normal">
                        Or Thumbnail Image URL
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://..."
                          disabled={isPending || Boolean(thumbnailFile)}
                          className="text-xs"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <p className="text-[11px] text-muted-foreground">
                Leave empty for YouTube to auto-use hqdefault.jpg, or for
                Instagram to use a styled placeholder card.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="startingDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Starting Date</FormLabel>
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
                    <FormLabel>Ending Date</FormLabel>
                    <FormControl>
                      <Input type="date" disabled={isPending} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="rating"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rating (0–5)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        max={5}
                        step={0.5}
                        disabled={isPending}
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value === "" ? 0 : Number(e.target.value),
                          )
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe the edit, direction, color grade, and deliverables..."
                      className="min-h-[90px]"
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
              name="tech_list"
              render={({ field }) => {
                const selectedIds = field.value || [];
                const selectedTools = tools.filter((t) =>
                  selectedIds.includes(t._id),
                );
                const filteredTools = tools.filter((t) =>
                  t.name.toLowerCase().includes(toolSearch.toLowerCase()),
                );

                const toggleTool = (toolId: string) => {
                  if (selectedIds.includes(toolId)) {
                    field.onChange(selectedIds.filter((id) => id !== toolId));
                  } else {
                    field.onChange([...selectedIds, toolId]);
                  }
                };

                const removeTool = (toolId: string) => {
                  field.onChange(selectedIds.filter((id) => id !== toolId));
                };

                return (
                  <FormItem>
                    <FormLabel>Tools Used</FormLabel>
                    <FormControl>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            role="combobox"
                            disabled={isPending || isLoadingTools}
                            className="w-full justify-between font-normal text-muted-foreground hover:text-foreground"
                          >
                            <span>
                              {isLoadingTools
                                ? "Loading tools..."
                                : selectedIds.length === 0
                                  ? "Select tools..."
                                  : `${selectedIds.length} tool${selectedIds.length > 1 ? "s" : ""} selected`}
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
                              placeholder="Search tools..."
                              value={toolSearch}
                              onChange={(e) => setToolSearch(e.target.value)}
                              className="h-8 text-xs"
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                            />
                          </div>
                          <div className="max-h-52 overflow-y-auto space-y-0.5">
                            {filteredTools.length === 0 ? (
                              <p className="p-2 text-center text-xs text-muted-foreground">
                                {tools.length === 0
                                  ? "No tools available."
                                  : "No matching tools found."}
                              </p>
                            ) : (
                              filteredTools.map((tool) => {
                                const isChecked = selectedIds.includes(
                                  tool._id,
                                );
                                return (
                                  <DropdownMenuCheckboxItem
                                    key={tool._id}
                                    checked={isChecked}
                                    onSelect={(e) => {
                                      e.preventDefault();
                                      toggleTool(tool._id);
                                    }}
                                    className="cursor-pointer text-xs"
                                  >
                                    <span>{tool.name}</span>
                                    <span className="ml-auto text-[10px] text-muted-foreground font-mono">
                                      {tool.key}
                                    </span>
                                  </DropdownMenuCheckboxItem>
                                );
                              })
                            )}
                          </div>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </FormControl>

                    {selectedTools.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedTools.map((tool) => (
                          <span
                            key={tool._id}
                            className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
                          >
                            {tool.name}
                            <button
                              type="button"
                              onClick={() => removeTool(tool._id)}
                              disabled={isPending}
                              className="rounded-full hover:bg-secondary-foreground/20 p-0.5 transition-colors cursor-pointer"
                            >
                              <X className="size-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            <FormField
              control={form.control}
              name="showcase_work"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border border-border p-3.5">
                  <FormControl>
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={field.onChange}
                      disabled={isPending}
                      className="size-4 mt-0.5 rounded border-input text-primary focus:ring-primary cursor-pointer"
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="cursor-pointer">
                      Showcase on Home Page
                    </FormLabel>
                    <FormDescription className="text-xs">
                      Feature this project in the selected work section on the
                      home page.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />

            <DialogFooter className="pt-2 gap-2">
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
                  "Add Project"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
