// A thin wrapper around the browser's built-in fetch(). Every other file
// that talks to the backend (AuthContext, api/diagrams.ts) goes through
// this one function, so the base URL and error handling only live in one
// place.

// If you deploy the backend somewhere other than your own machine, this is
// the one line you'd change.
// const API_BASE_URL = 'http://localhost:8080';
const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8080';

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  if (!response.ok) {
    // Spring's default error responses look like { "message": "..." } or
    // sometimes { "error": "...", "message": "..." } — try to surface
    // something readable, but don't blow up if the body isn't JSON.
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (body?.message) message = body.message;
    } catch {
      // response body wasn't JSON — stick with the generic message above
    }
    throw new Error(message);
  }

  // DELETE endpoints return 204 No Content — there's no JSON body to parse.
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
