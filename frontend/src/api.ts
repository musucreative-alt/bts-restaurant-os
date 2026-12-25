const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:4000';

async function request(path: string, opts: { method?: string; body?: any; token?: string } = {}) {
  const { method = 'GET', body, token } = opts;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(`${API_BASE}/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data: any = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }
  if (!res.ok) {
    const err: any = new Error(data?.error || `Request failed ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  get: (path: string, token?: string) => request(path, { method: 'GET', token }),
  post: (path: string, body: any, token?: string) => request(path, { method: 'POST', body, token }),
  patch: (path: string, body: any, token?: string) => request(path, { method: 'PATCH', body, token }),
  delete: (path: string, token?: string) => request(path, { method: 'DELETE', token }),
};

export function getToken(): string | null {
  return localStorage.getItem('ro_token');
}

export async function me(token: string): Promise<any> {
  return request('/auth/me', { method: 'GET', token });
}

export async function login(email: string, password: string) {
  return request('/auth/login', { method: 'POST', body: { email, password } });
}
export async function register(body: { email: string; password: string; name: string; role?: string; branchId?: string }) {
  return request('/auth/register', { method: 'POST', body });
}
