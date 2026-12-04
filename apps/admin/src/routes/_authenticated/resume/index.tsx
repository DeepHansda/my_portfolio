import { createFileRoute } from '@tanstack/react-router'
import { Resume } from '@/components/resume/resume'

export const Route = createFileRoute('/_authenticated/resume/')({
  component: Resume,
})
