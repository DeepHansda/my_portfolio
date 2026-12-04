import { createFileRoute } from '@tanstack/react-router'
import { ProjectCategories } from '@/components/project-categories/project-categories'

export const Route = createFileRoute('/_authenticated/project-categories/')({
  component: ProjectCategories,
})
