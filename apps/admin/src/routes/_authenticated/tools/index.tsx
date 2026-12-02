import { createFileRoute } from '@tanstack/react-router'
import { Tools } from '@/components/tools/tools'

export const Route = createFileRoute('/_authenticated/tools/')({
  component: Tools,
})
