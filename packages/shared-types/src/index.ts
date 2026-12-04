// Shared API & domain types matching apps/api controllers and models

export interface ApiResponse<T = null> {
  success: 0 | 1
  message: string
  data: T
  error?: unknown
}

// Auth (/api/auth/*)
export interface ApiAuthUser {
  id: string
  email: string
}

export interface LoginRequest {
  email: string
  password: string
}

// Contact (/api/contacts, /api/createContact, /api/showContacts, /api/deleteContact/:id)
export interface ApiContact {
  _id: string
  fullName: string
  email: string
  contactNumber: string
  message: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateContactRequest {
  fullName: string
  email: string
  contactNumber?: string
  message: string
}

// Project Types (/api/project-types, /api/getProjectTypes, /api/createProjectType, /api/deleteProjectType/:id)
export interface ApiProjectType {
  _id: string
  key: string
  name: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateProjectTypeRequest {
  key: string
  name: string
}

// Techs (/api/techs, /api/techs/:id)
export interface ApiTech {
  _id: string
  code: string
  name: string
  createdAt?: string
  updatedAt?: string
}

export interface CreateTechRequest {
  code?: string
  name: string
}

export interface UpdateTechRequest {
  code?: string
  name?: string
}

// Experiences (/api/experiences, /api/getExperiences, /api/createExperience, /api/deleteExperience/:id)
export interface ApiExperienceDuration {
  joiningDate?: string
  leavingDate?: string
}

export interface ApiExperience {
  _id: string
  title: string
  companyName: string
  companyLogo?: string
  des: string
  duration: ApiExperienceDuration
  position: string
  skills: ApiTech[]
  createdAt?: string
  updatedAt?: string
}

export interface CreateExperienceRequest {
  title: string
  companyName: string
  companyLogo?: string
  des?: string
  duration?: ApiExperienceDuration
  position: string
  skills?: string[]
}

// Projects (/api/projects, /api/getProjects, /api/getProject/:id, /api/uploadProject, /api/deleteProject/:id)
export interface ApiProjectImage {
  _id?: string
  img: string
  public_id?: string
}

export interface ApiProjectDuration {
  startingDate?: string | null
  endingDate?: string | null
}

export interface ApiProject {
  _id: string
  type: ApiProjectType | string
  project_img: ApiProjectImage[]
  title: string
  description: string
  tech_list: ApiTech[]
  visit_link: string
  git_link: string
  duration: ApiProjectDuration
  rating: number
  createdAt?: string
  updatedAt?: string
}

// Resumes (/api/resumes, /api/getResume, /api/resumes/all, /api/resumes/:id)
export interface ApiResume {
  _id: string
  resume: string
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export interface UpsertResumeRequest {
  resume?: string
  link?: string
  isActive?: boolean
}
