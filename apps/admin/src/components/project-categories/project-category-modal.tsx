import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import axios from 'axios'
import type { ApiProjectType, ApiResponse } from '@portfolio/shared-types'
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

const projectCategorySchema = z.object({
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

export type ProjectCategoryFormValues = z.infer<typeof projectCategorySchema>

interface ProjectCategoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectCategory?: ApiProjectType | null
}

export function ProjectCategoryModal({
  open,
  onOpenChange,
  projectCategory,
}: ProjectCategoryModalProps) {
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const isEditing = Boolean(projectCategory?._id)

  const form = useForm<ProjectCategoryFormValues>({
    resolver: zodResolver(projectCategorySchema),
    defaultValues: {
      name: '',
      key: '',
    },
  })

  // Track if key has been manually modified by the user in add mode
  const isKeyDirty = form.formState.dirtyFields.key

  const mutation = useMutation({
    mutationFn: async (values: ProjectCategoryFormValues) => {
      if (isEditing && projectCategory?._id) {
        const res = await api.put<ApiResponse<ApiProjectType>>(
          `/api/project-types/${projectCategory._id}`,
          values
        )
        return res.data
      }
      const res = await api.post<ApiResponse<ApiProjectType>>(
        '/api/project-types',
        values
      )
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-categories'] })
      onOpenChange(false)
      form.reset()
    },
    onError: (error) => {
      if (axios.isAxiosError(error)) {
        const msg =
          error.response?.data?.message ||
          (isEditing
            ? 'Failed to update project category.'
            : 'Failed to create project category.')
        setErrorMessage(msg)
      } else {
        setErrorMessage('An unexpected error occurred. Please try again.')
      }
    },
  })

  React.useEffect(() => {
    if (open) {
      if (projectCategory) {
        form.reset({
          name: projectCategory.name,
          key: projectCategory.key,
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
  }, [open, projectCategory, form])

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

  const onSubmit = (values: ProjectCategoryFormValues) => {
    setErrorMessage(null)
    mutation.mutate(values)
  }

  const isPending = mutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Project Category' : 'Add Project Category'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update details for this project category.'
              : 'Create a new project category to categorize portfolio works.'}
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
                      placeholder="e.g. Full Stack"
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
                      placeholder="e.g. full-stack"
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
                  'Create Project Category'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
