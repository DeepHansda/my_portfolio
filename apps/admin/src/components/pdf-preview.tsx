interface PdfPreviewProps {
  url: string
  className?: string
}

export function PdfPreview({ url, className }: PdfPreviewProps) {
  return (
    <iframe
      src={url}
      title="PDF Preview"
      className={`h-full w-full border-0 ${className ?? ''}`}
    />
  )
}
