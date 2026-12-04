import { createFileRoute } from '@tanstack/react-router'
import { ProjectDetails } from '@/components/projects/project-details'

export const Route = createFileRoute('/_authenticated/projects/$projectId')({
  component: ProjectDetailsRoute,
})

function ProjectDetailsRoute() {
  const { projectId } = Route.useParams()
  return <ProjectDetails projectId={projectId} />
}
