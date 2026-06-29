import { ApiResponse } from '../shared/api/types.js'

export function isDevelopment() {
  return process.env.NODE_ENV === 'development'
}

export const pause = (milliseconds: number) => {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) {
    throw new Error('Pause duration must be a non-negative finite number.')
  }

  return new Promise<void>(resolve => setTimeout(resolve, milliseconds))
}

export const success = <T>(result: T): ApiResponse<T> => ({
  result,
  error: null,
})

export const failure = <T>(
  error: unknown,
  defaultMessage?: string,
): ApiResponse<T> => ({
  result: null,
  error: getErrorMessage(error, defaultMessage),
})

const getErrorMessage = (
  error: unknown,
  defaultMessage: string = 'Something went wrong',
) => (error instanceof Error ? error.message : defaultMessage)
