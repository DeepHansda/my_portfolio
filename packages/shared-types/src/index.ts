// Shared API & domain types across @portfolio/admin and @portfolio/web

export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

export interface ApiContact {
  _id: string
  fullName: string
  email: string
  contactNumber?: string
  message: string
  createdAt?: string
  updatedAt?: string
}

export interface ApiTool {
  _id: string
  key: string
  name: string
  createdAt?: string
  updatedAt?: string
}

export interface ApiProjectType {
  _id: string
  key: string
  name: string
  createdAt?: string
  updatedAt?: string
}

export interface ApiExperience {
  _id: string
  title: string
  companyName: string
  position: string
  companyLogo?: string
  duration?: {
    joiningDate?: string
    leavingDate?: string
  }
  des: string
  skills?: ApiTool[]
  createdAt?: string
  updatedAt?: string
}

export interface ApiProject {
  _id: string
  title: string
  description: string
  type: ApiProjectType | string
  platform: 'youtube' | 'instagram'
  video_id: string
  thumbnail?: {
    img?: string
    public_id?: string
  }
  tech_list?: ApiTool[]
  duration?: {
    startingDate?: string
    endingDate?: string
  }
  rating?: number
  showcase_work?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface ProjectsResponse {
  projects: ApiProject[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface ApiResume {
  _id: string
  resume: string
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}
