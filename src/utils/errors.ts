import { ApiError } from "@/lib/api/ApiError";

const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

/** Turns any thrown value into a message that is safe to show to the user. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return FALLBACK_MESSAGE;
}