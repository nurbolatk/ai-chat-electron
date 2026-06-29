import { MemoryRouter } from 'react-router'
import { AuthBootstrap } from './features/auth/wrappers'
import { AppRoutes } from './routes'

function App() {
  return (
    <MemoryRouter>
      <AuthBootstrap>
        <AppRoutes />
      </AuthBootstrap>
    </MemoryRouter>
  )
}

export { App }
