import { createFileRoute } from '@tanstack/react-router'
import { Techs } from '@/components/techs/techs'

export const Route = createFileRoute('/_authenticated/techs/')({
  component: Techs,
})
