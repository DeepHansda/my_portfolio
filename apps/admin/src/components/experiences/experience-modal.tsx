import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Loader2, X } from 'lucide-react'
import axios from 'axios'
import type { ApiExperience, ApiResponse, ApiTech } from '@portfolio/shared-types'
import { api } from '@/lib/api'

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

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
import { MarkdownEditor } from '@/components/ui/markdown-editor'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const POSITION_TYPES = [
  'Full-time',
  'Part-time',
  'Freelance',
  'Contract',
  'Internship',
  'Self-employed',
]

const experienceSchema = z.object({
  title: z.string().trim().min(1, 'Title / Role is required'),
  companyName: z.string().trim().min(1, 'Company name is required'),
  position: z.string().trim().min(1, 'Position / Employment type is required'),
  companyLogo: z.string().trim().optional(),
  joiningDate: z.string().min(1, 'Joining date is required'),
  leavingDate: z.string().optional(),
  des: z.string().trim().min(1, 'Description is required'),
  skills: z.array(z.string()),
})

export type ExperienceFormValues = z.infer<typeof experienceSchema>

interface ExperienceModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  experience?: ApiExperience | null
}

const formatDateForInput = (dateStr?: string) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  return d.toISOString().split('T')[0]
}

export function ExperienceModal({
  open,
  onOpenChange,
  experience,
}: ExperienceModalProps) {
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [toolSearch, setToolSearch] = React.useState('')
  const isEditing = Boolean(experience?._id)

  const { data: techs = [], isLoading: isLoadingTechs } = useQuery({
    queryKey: ['techs'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ApiTech[]>>('/api/techs')
      return res.data.data ?? []
    },
  })

  const form = useForm<ExperienceFormValues>({
    resolver: zodResolver(experienceSchema),
    defaultValues: {
      title: '',
      companyName: '',
      position: '',
      companyLogo: '',
      joiningDate: '',
      leavingDate: '',
      des: '',
      skills: [],
    },
  })

  React.useEffect(() => {
    if (open) {
      if (experience) {
        const initialSkillIds = (experience.skills || [])
          .map((s) => s._id)
          .filter(Boolean)

        form.reset({
          title: experience.title || '',
          companyName: experience.companyName || '',
          position: experience.position || '',
          companyLogo: experience.companyLogo || '',
          joiningDate: formatDateForInput(experience.duration?.joiningDate),
          leavingDate: formatDateForInput(experience.duration?.leavingDate),
          des: experience.des || '',
          skills: initialSkillIds,
        })
      } else {
        form.reset({
          title: '',
          companyName: '',
          position: '',
          companyLogo: '',
          joiningDate: '',
          leavingDate: '',
          des: '',
          skills: [],
        })
      }
      setErrorMessage(null)
      setToolSearch('')
      mutation.reset()
    }
  }, [open, experience, form])

  const mutation = useMutation({
    mutationFn: async (values: ExperienceFormValues) => {
      const payload = {
        title: values.title,
        companyName: values.companyName,
        position: values.position,
        companyLogo: values.companyLogo || '',
        des: values.des,
        duration: {
          joiningDate: values.joiningDate,
          leavingDate: values.leavingDate || undefined,
        },
        skills: values.skills,
      }

      if (isEditing && experience?._id) {
        const res = await api.put<ApiResponse<ApiExperience>>(
          `/api/experiences/${experience._id}`,
          payload
        )
        return res.data
      }

      const res = await api.post<ApiResponse<ApiExperience>>(
        '/api/experiences',
        payload
      )
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['experiences'] })
      onOpenChange(false)
      form.reset()
    },
    onError: (error) => {
      if (axios.isAxiosError(error)) {
        const msg =
          error.response?.data?.message ||
          (isEditing
            ? 'Failed to update experience.'
            : 'Failed to create experience.')
        setErrorMessage(msg)
      } else {
        setErrorMessage('An unexpected error occurred. Please try again.')
      }
    },
  })

  const onSubmit = (values: ExperienceFormValues) => {
    setErrorMessage(null)
    mutation.mutate(values)
  }

  const isPending = mutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[80vw] w-[80vw] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Experience' : 'Add Experience'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update details for this work experience entry.'
              : 'Add employment history or contract engagement to showcase on your portfolio.'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {errorMessage && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title / Role</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Senior Video Editor"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="position"
                render={({ field }) => {
                  const options =
                    field.value && !POSITION_TYPES.includes(field.value)
                      ? [field.value, ...POSITION_TYPES]
                      : POSITION_TYPES

                  return (
                    <FormItem>
                      <FormLabel>Position Type</FormLabel>
                      <Select
                        disabled={isPending}
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select position type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {options.map((pos) => (
                            <SelectItem key={pos} value={pos}>
                              {pos}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )
                }}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="companyName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Acme Media"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="companyLogo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Logo URL (Optional)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://example.com/logo.png"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="joiningDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Joining Date</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="leavingDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Leaving Date (Leave blank if Present)</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="des"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <MarkdownEditor
                      value={field.value}
                      onChange={field.onChange}
                      disabled={isPending}
                      placeholder="Describe your responsibilities, highlights, and achievements in Markdown..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="skills"
              render={({ field }) => {
                const selectedIds = field.value || []
                const selectedTechs = techs.filter((t) => selectedIds.includes(t._id))
                const filteredTechs = techs.filter((t) =>
                  t.name.toLowerCase().includes(toolSearch.toLowerCase())
                )

                const toggleTech = (techId: string) => {
                  if (selectedIds.includes(techId)) {
                    field.onChange(selectedIds.filter((id) => id !== techId))
                  } else {
                    field.onChange([...selectedIds, techId])
                  }
                }

                const removeTech = (techId: string) => {
                  field.onChange(selectedIds.filter((id) => id !== techId))
                }

                return (
                  <FormItem>
                    <FormLabel>Techs & Skills</FormLabel>
                    <FormControl>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            role="combobox"
                            disabled={isPending || isLoadingTechs}
                            className="w-full justify-between font-normal text-muted-foreground hover:text-foreground"
                          >
                            <span>
                              {isLoadingTechs
                                ? 'Loading techs...'
                                : selectedIds.length === 0
                                  ? 'Select techs/skills...'
                                  : `${selectedIds.length} tech${selectedIds.length > 1 ? 's' : ''} selected`}
                            </span>
                            <ChevronDown className="size-4 opacity-50 shrink-0" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          className="w-(--radix-dropdown-menu-trigger-width) min-w-[280px] p-2 space-y-1"
                          align="start"
                        >
                          <div className="px-1 pb-1">
                            <Input
                              placeholder="Search techs..."
                              value={toolSearch}
                              onChange={(e) => setToolSearch(e.target.value)}
                              className="h-8 text-xs"
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                            />
                          </div>
                          <div className="max-h-52 overflow-y-auto space-y-0.5">
                            {filteredTechs.length === 0 ? (
                              <p className="p-2 text-center text-xs text-muted-foreground">
                                {techs.length === 0
                                  ? 'No techs available.'
                                  : 'No matching techs found.'}
                              </p>
                            ) : (
                              filteredTechs.map((tech) => {
                                const isChecked = selectedIds.includes(tech._id)
                                return (
                                  <DropdownMenuCheckboxItem
                                    key={tech._id}
                                    checked={isChecked}
                                    onSelect={(e) => {
                                      e.preventDefault()
                                      toggleTech(tech._id)
                                    }}
                                    className="cursor-pointer text-xs"
                                  >
                                    <span>{tech.name}</span>
                                    <span className="ml-auto text-[10px] text-muted-foreground font-mono">
                                      {tech.code}
                                    </span>
                                  </DropdownMenuCheckboxItem>
                                )
                              })
                            )}
                          </div>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </FormControl>

                    {selectedTechs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedTechs.map((tech) => (
                          <span
                            key={tech._id}
                            className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
                          >
                            {tech.name}
                            <button
                              type="button"
                              onClick={() => removeTech(tech._id)}
                              disabled={isPending}
                              className="rounded-full hover:bg-secondary-foreground/20 p-0.5 transition-colors cursor-pointer"
                            >
                              <X className="size-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <FormDescription className="text-xs">
                      Select all tools and technologies relevant to this role.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )
              }}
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
                    {isEditing ? 'Saving...' : 'Creating...'}
                  </>
                ) : isEditing ? (
                  'Save Changes'
                ) : (
                  'Add Experience'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
