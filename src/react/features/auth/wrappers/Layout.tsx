import type { PropsWithChildren } from 'react'

export const AuthLayout = ({ children }: PropsWithChildren) => {
  return (
    <main className="flex flex-col gap-4 grow items-center justify-center bg-background px-6">
      {children}
    </main>
  )
}
