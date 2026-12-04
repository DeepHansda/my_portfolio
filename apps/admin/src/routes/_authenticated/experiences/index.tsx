import { createFileRoute } from '@tanstack/react-router'
import { Experiences } from '@/components/experiences/experiences'

export const Route = createFileRoute('/_authenticated/experiences/')({
  component: Experiences,
})
