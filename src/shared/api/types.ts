export type ApiResponse<T> =
  | {
      result: T
      error: null
    }
  | {
      result: null
      error: string
    }
