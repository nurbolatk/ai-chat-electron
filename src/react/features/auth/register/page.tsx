import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { LogIn } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/ui/card'
import { Field, FieldError, FieldLabel } from '@/ui/field'
import { Input } from '@/ui/input'
import { Button } from '@/ui/button'
import { AuthLayout } from '../wrappers'
import { useAuthActions, useAuthError, useAuthStatus } from '../store'

export const RegistrationPage = () => {
  const navigate = useNavigate()
  const { register } = useAuthActions()
  const status = useAuthStatus()
  const authError = useAuthError()
  const [formError, setFormError] = useState<string | null>(null)
  const isSubmitting = status === 'loading'

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '')
    const name = String(formData.get('name') ?? '')
    const password = String(formData.get('password') ?? '')

    try {
      await register({ email, name, password })
      navigate('/', { replace: true })
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Login failed.')
    }
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-sm rounded-lg">
        <CardHeader>
          <CardTitle>Sign up</CardTitle>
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
                autoComplete="email"
                disabled={isSubmitting}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="name">Full Name</FieldLabel>
              <Input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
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
              {isSubmitting ? 'Signing up...' : 'Sign up'}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Link to="/login">Log in</Link>
    </AuthLayout>
  )
}
