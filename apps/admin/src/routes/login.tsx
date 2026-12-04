import { createFileRoute, redirect } from '@tanstack/react-router'
import { LoginForm } from '@/components/auth/login-form'
import { ensureAuthUser } from '@/stores/auth'

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    try {
      const user = await ensureAuthUser()
      if (user) {
        throw redirect({ to: '/projects' })
      }
    } catch (err) {
      if ((err as { to?: string })?.to) {
        throw err
      }
      // Not authenticated, continue to login page
    }
  },
  component: LoginPage,
})

function LoginPage() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10 bg-muted/30">
      <div className="w-full max-w-sm">
        <LoginForm />
      </div>
    </div>
  )
}
