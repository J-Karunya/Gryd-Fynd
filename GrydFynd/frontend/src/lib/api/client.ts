// ============================================================
// GrydFynd Frontend — API Client Configuration
// ============================================================

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (
    typeof window !== 'undefined' &&
    window.location.port === '3001' &&
    (!configured || configured === 'http://localhost:8080')
  ) {
    return `${window.location.protocol}//${window.location.hostname}:8081`;
  }
  return configured || 'http://localhost:8080';
}

export type ApiResponse<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; error: string; status?: number };

// In-memory access token storage (stateless XSS protection)
let inMemoryAccessToken: string | null = null;
let inflightSilentRefresh: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export async function refreshAccessTokenSilently(): Promise<string | null> {
  if (inflightSilentRefresh) {
    return inflightSilentRefresh;
  }

  inflightSilentRefresh = (async () => {
    try {
      const resp = await fetch(`${getApiBaseUrl()}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      if (!resp.ok) {
        return null;
      }
      const data = await resp.json();
      if (data && typeof data.accessToken === 'string') {
        inMemoryAccessToken = data.accessToken;
        return data.accessToken;
      }
      return null;
    } catch {
      return null;
    } finally {
      inflightSilentRefresh = null;
    }
  })();

  return inflightSilentRefresh;
}

/**
 * Base fetch wrapper.
 * Automatically attaches Authorization header if token exists and silently refreshes
 * expired access tokens once via the HttpOnly refreshToken cookie on 401 responses.
 */
export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  try {
    const isAuthEndpoint = path.startsWith('/api/v1/auth/');
    const makeRequest = (tokenOverride?: string | null) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options?.headers as Record<string, string>),
      };
      const effectiveToken = tokenOverride !== undefined ? tokenOverride : inMemoryAccessToken;
      if (effectiveToken && !headers['Authorization']) {
        headers['Authorization'] = `Bearer ${effectiveToken}`;
      }
      return fetch(`${getApiBaseUrl()}${path}`, {
        ...options,
        headers,
        credentials: 'include',
      });
    };

    let response = await makeRequest();

    if (response.status === 401 && !isAuthEndpoint) {
      const refreshedToken = await refreshAccessTokenSilently();
      if (refreshedToken) {
        response = await makeRequest(refreshedToken);
      }
    }

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const errorData = await response.json();
        if (errorData.message) {
          errorMessage = errorData.message;
        }
      } catch {
        // Response was not JSON
      }
      return {
        ok: false,
        error: errorMessage,
        status: response.status,
      };
    }

    if (response.status === 204) {
      return { ok: true, data: undefined as T, status: response.status };
    }

    const data: T = await response.json();
    return { ok: true, data, status: response.status };
  } catch (err) {
    const message =
      err instanceof TypeError && err.message.includes('fetch')
        ? `Backend unreachable — is the server running on ${getApiBaseUrl()}?`
        : err instanceof Error
          ? err.message
          : 'Unknown network error';
    return { ok: false, error: message };
  }
}

export interface HealthResponse {
  status: string;
  service: string;
}

export async function fetchBackendHealth(): Promise<ApiResponse<HealthResponse>> {
  return apiFetch<HealthResponse>('/api/v1/health');
}
