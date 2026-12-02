import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import axios from 'axios'
import type { ApiTool, ApiResponse } from '@portfolio/shared-types'
import { api } from '@/lib/api'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

const toolSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  key: z
    .string()
    .trim()
    .min(1, 'Key is required')
    .regex(
      /^[a-z0-9_-]+$/,
      'Key must be lowercase and contain only letters, numbers, hyphens, and underscores'
    ),
})

export type ToolFormValues = z.infer<typeof toolSchema>

interface ToolModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tool?: ApiTool | null
}

export function ToolModal({
  open,
  onOpenChange,
  tool,
}: ToolModalProps) {
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const isEditing = Boolean(tool?._id)

  const form = useForm<ToolFormValues>({
    resolver: zodResolver(toolSchema),
    defaultValues: {
      name: '',
      key: '',
    },
  })

  // Track if key has been manually modified by the user in add mode
  const isKeyDirty = form.formState.dirtyFields.key

  const mutation = useMutation({
    mutationFn: async (values: ToolFormValues) => {
      if (isEditing && tool?._id) {
        const res = await api.put<ApiResponse<ApiTool>>(
          `/api/tools/${tool._id}`,
          values
        )
        return res.data
      }
      const res = await api.post<ApiResponse<ApiTool>>(
        '/api/tools',
        values
      )
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tools'] })
      onOpenChange(false)
      form.reset()
    },
    onError: (error) => {
      if (axios.isAxiosError(error)) {
        const msg =
          error.response?.data?.message ||
          (isEditing
            ? 'Failed to update tool.'
            : 'Failed to create tool.')
        setErrorMessage(msg)
      } else {
        setErrorMessage('An unexpected error occurred. Please try again.')
      }
    },
  })

  React.useEffect(() => {
    if (open) {
      if (tool) {
        form.reset({
          name: tool.name,
          key: tool.key,
        })
      } else {
        form.reset({
          name: '',
          key: '',
        })
      }
      setErrorMessage(null)
      mutation.reset()
    }
  }, [open, tool, form])

  const handleNameChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    fieldOnChange: (val: string) => void
  ) => {
    const value = e.target.value
    fieldOnChange(value)

    // Auto-generate key slug in add mode if user hasn't explicitly edited key
    if (!isEditing && !isKeyDirty) {
      const generatedKey = value
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9_-]/g, '')
      form.setValue('key', generatedKey, { shouldValidate: true })
    }
  }

  const onSubmit = (values: ToolFormValues) => {
    setErrorMessage(null)
    mutation.mutate(values)
  }

  const isPending = mutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Tool' : 'Add Tool'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update details for this tool or technology.'
              : 'Create a new tool or technology to associate with projects and skills.'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {errorMessage && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive">
                {errorMessage}
              </div>
            )}

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. React"
                      disabled={isPending}
                      {...field}
                      onChange={(e) => handleNameChange(e, field.onChange)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="key"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Key</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. react"
                      disabled={isPending}
                      {...field}
                      onChange={(e) => {
                        const sanitized = e.target.value
                          .toLowerCase()
                          .replace(/\s+/g, '-')
                        field.onChange(sanitized)
                      }}
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Unique identifier (lowercase, hyphens, and numbers).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    {isEditing ? 'Saving...' : 'Creating...'}
                  </>
                ) : isEditing ? (
                  'Save Changes'
                ) : (
                  'Create Tool'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
