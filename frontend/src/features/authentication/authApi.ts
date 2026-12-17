export type AuthRole = 'student' | 'company' | 'admin';
export type AuthUser = { id: string; email: string; name: string; role: AuthRole; status: string; phone?: string | null; industry?: string | null };
import { apiUrl } from '../../lib/api';

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(apiUrl(path), {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Could not connect to the account service.');
  return payload as T;
}

export const authApi = {
  login: (email: string, password: string, remember: boolean) => request<{ user: AuthUser }>('/api/auth/login', { email, password, remember }),
  signup: (input: { role: 'student' | 'company'; name: string; email: string; phone: string; password: string; industry?: string }) => request<{ user: AuthUser; message: string }>('/api/auth/signup', input),
  me: () => request<{ user: AuthUser }>('/api/auth/me'),
  logout: () => request<void>('/api/auth/logout', {}),
};

export function cacheAuthUser(user: AuthUser) {
  localStorage.setItem('findinternship-auth-user', JSON.stringify(user));
  localStorage.removeItem('findinternship-demo-user');
}
export function clearCachedAuthUser() {
  localStorage.removeItem('findinternship-auth-user');
  localStorage.removeItem('findinternship-demo-user');
}
