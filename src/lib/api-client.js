/**
 * Modul fetch terpusat untuk seluruh komponen Client di browser.
 * Meneruskan pesan error dari API ({ error }) secara utuh tanpa menutupi pesan database.
 */
export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {} } = options;

  const config = {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    credentials: 'same-origin',
    cache: 'no-store',
  };

  if (body !== undefined) {
    config.body = JSON.stringify(body);
  }

  const res = await fetch(path, config);

  if (res.status === 204) {
    return null;
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }

  if (!res.ok) {
    const pesan = data?.error || `Permintaan gagal dengan status ${res.status}`;
    const error = new Error(pesan);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const apiClient = {
  get: (path) => apiRequest(path, { method: 'GET' }),
  post: (path, body) => apiRequest(path, { method: 'POST', body }),
  put: (path, body) => apiRequest(path, { method: 'PUT', body }),
  patch: (path, body) => apiRequest(path, { method: 'PATCH', body }),
  del: (path) => apiRequest(path, { method: 'DELETE' }),
};
