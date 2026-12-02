import { useQuery } from '@tanstack/react-query'
import type { ApiResponse, ApiContact } from '@portfolio/shared-types'
import { Inbox } from 'lucide-react'
import { api } from '@/lib/api'

export function Enquiries() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['enquiries'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ApiContact[]>>('/api/contacts')
      return res.data.data ?? []
    },
  })

  const contacts = data ?? []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Enquiries &amp; Messages</h1>
          <p className="text-sm text-muted-foreground">
            Messages and contact requests received via portfolio website.
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          Loading enquiries...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load enquiries.
        </div>
      )}

      {!isLoading && !error && contacts.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <Inbox className="size-10 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-base">No enquiries yet</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Contact form submissions from visitors will appear here.
          </p>
        </div>
      )}

      {!isLoading && !error && contacts.length > 0 && (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {contacts.map((contact) => (
            <div key={contact._id} className="p-5 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-sm">{contact.fullName}</h3>
                  <p className="text-xs text-muted-foreground">{contact.email}</p>
                </div>
                {contact.contactNumber && (
                  <span className="text-xs text-muted-foreground">{contact.contactNumber}</span>
                )}
              </div>
              <p className="text-sm text-foreground/90 bg-muted/30 rounded-md p-3">
                {contact.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
