import type { ApiProject } from "@portfolio/shared-types";
import { VideoEmbed } from "@/components/video-embed";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ProjectPreviewModalProps {
  project: ApiProject | null;
  onClose: () => void;
}

/**
 * Modal for previewing an embedded YouTube or Instagram project video.
 */
export function ProjectPreviewModal({
  project,
  onClose,
}: ProjectPreviewModalProps) {
  const category =
    project && typeof project.type === "object" && project.type
      ? project.type.name
      : "";
  const aspectRatio = /shorts?|reels?/i.test(category)
    ? ("9/16" as const)
    : undefined;

  return (
    <Dialog open={Boolean(project)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl w-[95vw] p-6">
        <DialogHeader>
          <DialogTitle>{project?.title || "Video Preview"}</DialogTitle>
          <DialogDescription className="capitalize">
            {project?.platform}
            {category ? ` • ${category}` : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="w-full overflow-hidden rounded-md border border-border bg-black">
          {project?.video_id && project?.platform && (
            <VideoEmbed
              videoId={project.video_id}
              platform={project.platform}
              aspectRatio={aspectRatio}
              title={project.title}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
