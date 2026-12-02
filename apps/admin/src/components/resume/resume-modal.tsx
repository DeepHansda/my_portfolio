import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import axios from 'axios'
import type { ApiResume, ApiResponse } from '@portfolio/shared-types'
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

const resumeSchema = z.object({
  resume: z
    .string()
    .trim()
    .min(1, 'Resume URL is required')
    .regex(
      /^(https?:\/\/|www\.)[^\s/$.?#].[^\s]*$/i,
      'Please enter a valid URL link (e.g. https://...)'
    ),
  isActive: z.boolean(),
})

export type ResumeFormValues = z.infer<typeof resumeSchema>

interface ResumeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  resume?: ApiResume | null
}

export function ResumeModal({
  open,
  onOpenChange,
  resume,
}: ResumeModalProps) {
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const isEditing = Boolean(resume?._id)

  const form = useForm<ResumeFormValues>({
    resolver: zodResolver(resumeSchema),
    defaultValues: {
      resume: '',
      isActive: false,
    },
  })

  React.useEffect(() => {
    if (open) {
      if (resume) {
        form.reset({
          resume: resume.resume || '',
          isActive: Boolean(resume.isActive),
        })
      } else {
        form.reset({
          resume: '',
          isActive: false,
        })
      }
      setErrorMessage(null)
      mutation.reset()
    }
  }, [open, resume, form])

  const mutation = useMutation({
    mutationFn: async (values: ResumeFormValues) => {
      const payload = {
        resume: values.resume.trim(),
        isActive: values.isActive,
      }

      if (isEditing && resume?._id) {
        const res = await api.put<ApiResponse<ApiResume>>(
          `/api/resumes/${resume._id}`,
          payload
        )
        return res.data
      }

      const res = await api.post<ApiResponse<ApiResume>>(
        '/api/resumes',
        payload
      )
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] })
      onOpenChange(false)
      form.reset()
    },
    onError: (error) => {
      if (axios.isAxiosError(error)) {
        const msg =
          error.response?.data?.message ||
          (isEditing
            ? 'Failed to update resume.'
            : 'Failed to create resume.')
        setErrorMessage(msg)
      } else {
        setErrorMessage('An unexpected error occurred. Please try again.')
      }
    },
  })

  const onSubmit = (values: ResumeFormValues) => {
    setErrorMessage(null)
    mutation.mutate(values)
  }

  const isPending = mutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Resume' : 'Add Resume Link'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update your resume document link and active display status.'
              : 'Add a new resume link (Google Drive, Dropbox, direct PDF URL).'}
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            {errorMessage}
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="resume"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resume Link (URL)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://drive.google.com/file/d/.../view"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Provide a public Google Drive or hosted PDF URL.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border border-border p-4">
                  <FormControl>
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={field.onChange}
                      disabled={isPending}
                      className="size-4 mt-0.5 rounded border-input text-primary focus:ring-primary cursor-pointer"
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="cursor-pointer">
                      Set as Active Resume
                    </FormLabel>
                    <FormDescription className="text-xs">
                      When checked, this resume becomes the active version on your portfolio. Other resumes will be marked inactive.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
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
                    {isEditing ? 'Saving...' : 'Adding...'}
                  </>
                ) : isEditing ? (
                  'Save Changes'
                ) : (
                  'Add Resume'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
