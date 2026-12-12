import { API_BASE_PATH } from "@/config/constants";
import { ApiError } from "./ApiError";
import type { ApiErrorBody } from "./api.types";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
}

const REFRESH_PATH = "/auth/refresh";
// These paths never trigger a refresh: a 401 there means "wrong credentials" or "no session".
const SKIP_REFRESH_PATHS = new Set(["/auth/login", "/auth/register", REFRESH_PATH]);

let refreshInFlight: Promise<boolean> | null = null;
let onSessionExpired: (() => void) | null = null;

/** The auth context registers a callback here, so a dead session sends the user back to login. */
export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpired = handler;
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = options.body !== undefined && !isFormData ? { "Content-Type": "application/json" } : undefined;
  const body =
    options.body === undefined
      ? undefined
      : isFormData
        ? (options.body as FormData)
        : JSON.stringify(options.body);

  try {
    return await fetch(`${API_BASE_PATH}${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      headers,
      body,
    });
  } catch {
    throw new ApiError(0, "network_error", "Cannot reach the server. Check your connection and try again.");
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function toApiError(status: number, body: unknown): ApiError {
  const apiError = (body as Partial<ApiErrorBody> | null)?.error;
  if (apiError?.code && apiError?.message) {
    return new ApiError(status, apiError.code, apiError.message);
  }
  return new ApiError(status, "server_error", "The server did not respond properly. Please try again.");
}

/** One shared refresh call, so several parallel 401s do not each rotate the token. */
function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = send(REFRESH_PATH, { method: "POST" })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options);

  if (response.status === 401 && !SKIP_REFRESH_PATHS.has(path)) {
    const refreshed = await refreshSession();
    if (refreshed) {
      response = await send(path, options);
    } else {
      onSessionExpired?.();
    }
  }

  const body = await readJson(response);
  if (!response.ok) throw toApiError(response.status, body);
  return body as T;
}