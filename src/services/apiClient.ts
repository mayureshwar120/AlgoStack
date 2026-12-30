const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL)
  ? import.meta.env.VITE_API_URL
  : 'http://localhost:4000/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

export async function apiClient<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('recallhub_session_token') || localStorage.getItem('procode_session_token');
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'x-timezone': typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('recallhub_session_token');
      localStorage.removeItem('recallhub_session_user');
      localStorage.removeItem('procode_session_token');
      localStorage.removeItem('procode_session_user');
      if (
        !window.location.pathname.startsWith('/extension/connect') &&
        window.location.pathname !== '/login'
      ) {
        window.location.href = '/login';
      }
    }
    const body = await response.json().catch(() => ({ message: 'Request failed' }));
    const message = body.message || body.error || 'Request failed';
    throw new ApiError(message, response.status);
  }

  return response.json() as Promise<T>;
}
