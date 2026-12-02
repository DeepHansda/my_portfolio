import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:6644',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

let refreshPromise: Promise<void> | null = null

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (!originalRequest || originalRequest._retry) {
      return Promise.reject(error)
    }

    // Do not attempt to refresh for auth endpoints to prevent loops
    if (
      originalRequest.url?.includes('/api/auth/refresh') ||
      originalRequest.url?.includes('/api/auth/login')
    ) {
      return Promise.reject(error)
    }

    if (error.response?.status === 401) {
      originalRequest._retry = true

      if (!refreshPromise) {
        refreshPromise = api
          .post('/api/auth/refresh')
          .then(() => {
            refreshPromise = null
          })
          .catch((refreshError) => {
            refreshPromise = null
            useAuthStore.getState().clearUser()
            return Promise.reject(refreshError)
          })
      }

      try {
        await refreshPromise
        return api(originalRequest)
      } catch {
        return Promise.reject(error)
      }
    }

    return Promise.reject(error)
  }
)
