import { Navigate, Outlet } from 'react-router'
import { LogOut, MessageSquareText } from 'lucide-react'
import { useAuthActions, useAuthStatus, useCurrentUser } from '../store'
import { Button } from '@/ui/button'
import { ChatsSidebar } from '@/features/chats/wrappers/ChatsSidebar'

const AuthLoadingScreen = () => {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="text-sm text-muted-foreground">Checking session...</div>
    </main>
  )
}

export const ProtectedRoute = () => {
  const status = useAuthStatus()
  const user = useCurrentUser()
  const { logOut } = useAuthActions()
  const displayName = user?.name || user?.email || 'User'

  if (status === 'idle' || status === 'loading') {
    return <AuthLoadingScreen />
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    )
  }

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between border-b px-5">
        <div className="flex items-center gap-2 text-sm font-medium">
          <MessageSquareText className="size-4" />
          AI Chat
        </div>
        <div className="flex items-center gap-3">
          <span className="max-w-48 truncate text-sm text-muted-foreground">
            {displayName}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={logOut}
          >
            <LogOut />
            Log out
          </Button>
        </div>
      </header>
      <div className="flex min-h-0 grow overflow-hidden">
        <ChatsSidebar />
        <Outlet />
      </div>
    </main>
  )
}

export const PublicOnlyRoute = () => {
  const status = useAuthStatus()
  const user = useCurrentUser()

  if (status === 'idle' || status === 'loading') {
    return <AuthLoadingScreen />
  }

  if (user) {
    return (
      <Navigate
        to="/"
        replace
      />
    )
  }

  return <Outlet />
}
