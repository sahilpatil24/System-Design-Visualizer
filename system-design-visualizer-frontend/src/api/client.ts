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

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Could not connect to the server. Check your connection and try again.');
  }

  if (!response.ok) {
    let message = getFriendlyStatusMessage(response.status);
    try {
      const body = await response.json();
      if (typeof body?.message === 'string' && body.message.trim()) message = body.message;
      else if (typeof body?.detail === 'string' && body.detail.trim()) message = body.detail;
    } catch {
      // Use the friendly status text when the response has no JSON message.
    }
    throw new Error(message);
  }

  // DELETE endpoints return 204 No Content — there's no JSON body to parse.
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function getFriendlyStatusMessage(status: number): string {
  if (status === 400) return 'Some information is missing or invalid. Check the fields and try again.';
  if (status === 401) return 'Please sign in again to continue.';
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "We couldn't find what you were looking for.";
  if (status === 409) return 'This item already exists or has changed. Refresh and try again.';
  if (status === 429) return 'Too many attempts. Wait a few minutes and try again.';
  if (status >= 500) return 'Something went wrong on our side. Please try again later.';
  return 'The request could not be completed. Please try again.';
}
