import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useAuthActions } from '../store'

type AuthBootstrapProps = {
  children: ReactNode
}

export const AuthBootstrap = ({ children }: AuthBootstrapProps) => {
  const { initialize } = useAuthActions()

  useEffect(() => {
    void initialize()
  }, [initialize])

  return children
}
