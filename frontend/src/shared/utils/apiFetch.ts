import { BASE_API_URL } from "@/shared/utils/apiUtils";

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let response: Response;
  // For FormData bodies the browser must set Content-Type itself so the
  // multipart boundary is included.
  const defaultHeaders: Record<string, string> =
    options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" };
  try {
    response = await fetch(`${BASE_API_URL}${path}`, {
      credentials: "include",
      ...options,
      headers: { ...defaultHeaders, ...options.headers },
    });
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      0,
      "Could not reach the server. Check your connection."
    );
  }

  const text = await response.text();

  if (!response.ok) {
    let data: { error?: { code?: string; message?: string } };
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
    const code = data?.error?.code ?? "UNKNOWN";
    const message =
      data?.error?.message || text || `Request failed (${response.status})`;
    throw new ApiError(code, response.status, message);
  }

  return (text ? JSON.parse(text) : undefined) as T;
}
