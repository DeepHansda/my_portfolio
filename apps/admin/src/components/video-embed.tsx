interface VideoEmbedProps {
  videoId: string
  platform: 'youtube' | 'instagram'
  aspectRatio?: '16/9' | '9/16'
  title?: string
}

export function VideoEmbed({
  videoId,
  platform,
  aspectRatio = '16/9',
  title = 'Video Preview',
}: VideoEmbedProps) {
  const src =
    platform === 'instagram'
      ? `https://www.instagram.com/p/${videoId}/embed`
      : `https://www.youtube.com/embed/${videoId}`

  return (
    <div
      className={
        aspectRatio === '9/16'
          ? 'mx-auto aspect-[9/16] max-h-[70vh] w-full max-w-sm'
          : 'aspect-video w-full'
      }
    >
      <iframe
        src={src}
        title={title}
        className="h-full w-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  )
}
