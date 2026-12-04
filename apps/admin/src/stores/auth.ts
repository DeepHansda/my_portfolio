import { create } from 'zustand'
import type { ApiAuthUser } from '@portfolio/shared-types'
import { api } from '@/lib/api'
import { queryClient } from '@/lib/query-client'

export const AUTH_ME_QUERY_KEY = ['auth', 'me'] as const

export type User = ApiAuthUser

interface AuthState {
  user: User | null
  setUser: (user: User | null) => void
  clearUser: () => void
  logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => {
    set({ user })
    if (user) {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, user)
    } else {
      queryClient.removeQueries({ queryKey: AUTH_ME_QUERY_KEY })
    }
  },
  clearUser: () => {
    set({ user: null })
    queryClient.removeQueries({ queryKey: AUTH_ME_QUERY_KEY })
  },
  logout: async () => {
    try {
      await api.post('/api/auth/logout')
    } catch {
      // Ignore network errors on logout to ensure local cleanup
    } finally {
      set({ user: null })
      queryClient.removeQueries({ queryKey: AUTH_ME_QUERY_KEY })
    }
  },
}))

/**
 * Fetches and caches the current authenticated user via React Query so
 * route preloads and switches reuse the cached session instead of refetching.
 */
export async function ensureAuthUser(): Promise<User | null> {
  const user = await queryClient.query<User | null>({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: async () => {
      const res = await api.get('/api/auth/me')
      return res.data?.data ?? null
    },
    staleTime: 'static',
    retry: false,
  })
  if (user) {
    useAuthStore.setState({ user })
  }
  return user
}
