import { type SubmitEvent, useState } from 'react'
import { LogIn } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import {
  useAuthActions,
  useAuthError,
  useAuthStatus,
} from '@/features/auth/store'
import { Button } from '@/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/ui/card'
import { AuthLayout } from '../wrappers'
import { Field, FieldError, FieldLabel } from '@/ui/field'
import { Input } from '@/ui/input'

export const LoginPage = () => {
  const navigate = useNavigate()
  const { logIn } = useAuthActions()
  const authError = useAuthError()
  const status = useAuthStatus()
  const [formError, setFormError] = useState<string | null>(null)
  const isSubmitting = status === 'loading'

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '')
    const password = String(formData.get('password') ?? '')

    try {
      await logIn({ email, password })
      navigate('/', { replace: true })
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Login failed.')
    }
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-sm rounded-lg">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={handleSubmit}
          >
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                disabled={isSubmitting}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                disabled={isSubmitting}
                required
              />
            </Field>

            {(formError || authError) && (
              <FieldError>{formError || authError}</FieldError>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting}
            >
              <LogIn />
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Link to="/register">Create an account</Link>
    </AuthLayout>
  )
}
