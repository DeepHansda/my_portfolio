import { createFileRoute } from '@tanstack/react-router'
import { Enquiries } from '@/components/enquiries/enquiries'

export const Route = createFileRoute('/_authenticated/enquiries/')({
  component: Enquiries,
})
