/** Reads the `{ error }` body sent by the API, falling back to an axios message. */
export function getErrorMessage(error: unknown): string | undefined {
  if (error && typeof error === "object") {
    const response = (error as { response?: { data?: { error?: string } } }).response;
    if (typeof response?.data?.error === "string") {
      return response.data.error;
    }
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) {
      return message;
    }
  }
  return undefined;
}
