import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { Layout } from '@/components/layout/layout'
import { ensureAuthUser, useAuthStore } from '@/stores/auth'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async () => {
    try {
      const user = await ensureAuthUser()
      if (!user) {
        useAuthStore.getState().clearUser()
        throw redirect({ to: '/login' })
      }
    } catch (err) {
      if ((err as { to?: string })?.to) {
        throw err
      }
      useAuthStore.getState().clearUser()
      throw redirect({ to: '/login' })
    }
  },
  component: AuthenticatedLayout,
})

function AuthenticatedLayout() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}
