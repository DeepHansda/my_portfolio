import { createFileRoute } from '@tanstack/react-router'
import { Projects } from '@/components/projects/projects'

export const Route = createFileRoute('/_authenticated/projects/')({
  component: Projects,
})
