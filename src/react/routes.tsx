import { Navigate, Route, Routes } from 'react-router'
import { ProtectedRoute, PublicOnlyRoute } from '@/features/auth/wrappers'
import { NewChatPage } from '@/features/chat/new'
import { LoginPage } from '@/features/auth/login'
import { RegistrationPage } from '@/features/auth/register'
import { ChatPage } from './features/chat/:id'

export const AppRoutes = () => {
  return (
    <Routes>
      <Route element={<ProtectedRoute />}>
        <Route
          path="/"
          element={<NewChatPage />}
        />
        <Route
          path="/chats/:id"
          element={<ChatPage />}
        />
      </Route>

      <Route element={<PublicOnlyRoute />}>
        <Route
          path="/login"
          element={<LoginPage />}
        />
      </Route>
      <Route element={<PublicOnlyRoute />}>
        <Route
          path="/register"
          element={<RegistrationPage />}
        />
      </Route>

      <Route
        path="*"
        element={
          <Navigate
            to="/"
            replace
          />
        }
      />
    </Routes>
  )
}
