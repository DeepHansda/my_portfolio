import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import axios from 'axios'
import type { ApiResponse, ApiTech } from '@portfolio/shared-types'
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

const techSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  code: z
    .string()
    .trim()
    .min(1, 'Code is required')
    .regex(
      /^[a-z0-9_-]+$/,
      'Code must be lowercase and contain only letters, numbers, hyphens, and underscores'
    ),
})

export type TechFormValues = z.infer<typeof techSchema>

interface TechModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tech?: ApiTech | null
}

export function TechModal({
  open,
  onOpenChange,
  tech,
}: TechModalProps) {
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const isEditing = Boolean(tech?._id)

  const form = useForm<TechFormValues>({
    resolver: zodResolver(techSchema),
    defaultValues: {
      name: '',
      code: '',
    },
  })

  // Track if code has been manually modified by the user in add mode
  const isCodeDirty = form.formState.dirtyFields.code

  const mutation = useMutation({
    mutationFn: async (values: TechFormValues) => {
      if (isEditing && tech?._id) {
        const res = await api.put<ApiResponse<ApiTech>>(
          `/api/techs/${tech._id}`,
          values
        )
        return res.data
      }
      const res = await api.post<ApiResponse<ApiTech>>(
        '/api/techs',
        values
      )
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['techs'] })
      onOpenChange(false)
      form.reset()
    },
    onError: (error) => {
      if (axios.isAxiosError(error)) {
        const msg =
          error.response?.data?.message ||
          (isEditing
            ? 'Failed to update tech.'
            : 'Failed to create tech.')
        setErrorMessage(msg)
      } else {
        setErrorMessage('An unexpected error occurred. Please try again.')
      }
    },
  })

  React.useEffect(() => {
    if (open) {
      if (tech) {
        form.reset({
          name: tech.name,
          code: tech.code,
        })
      } else {
        form.reset({
          name: '',
          code: '',
        })
      }
      setErrorMessage(null)
      mutation.reset()
    }
  }, [open, tech, form])

  const handleNameChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    fieldOnChange: (val: string) => void
  ) => {
    const value = e.target.value
    fieldOnChange(value)

    // Auto-generate code slug in add mode if user hasn't explicitly edited code
    if (!isEditing && !isCodeDirty) {
      const generatedCode = value
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9_-]/g, '')
      form.setValue('code', generatedCode, { shouldValidate: true })
    }
  }

  const onSubmit = (values: TechFormValues) => {
    setErrorMessage(null)
    mutation.mutate(values)
  }

  const isPending = mutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Tech' : 'Add Tech'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update details for this technology.'
              : 'Create a new technology to associate with projects and skills.'}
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
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Code</FormLabel>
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
                  'Create Tech'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
