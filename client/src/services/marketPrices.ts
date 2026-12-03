export function marketErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (error && typeof error === 'object') {
    const value = error as { response?: { data?: { message?: unknown } }; message?: unknown }
    if (typeof value.response?.data?.message === 'string') return value.response.data.message
    if (typeof value.message === 'string') return value.message
  }
  return 'Market data is temporarily unavailable. Please try again.'
}
