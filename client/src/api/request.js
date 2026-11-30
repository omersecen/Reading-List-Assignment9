const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');

export async function request(path, { method = 'GET', body, signal } = {}) {
  if (!baseUrl) throw new Error('Set VITE_API_URL in client/.env and restart Vite');

  const options = { method, signal };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}/api${path}`, options);
  if (!response.ok) {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await response.json() : null;
    const error = new Error(data?.error || `The API returned HTTP ${response.status}`);
    if (Array.isArray(data?.details)) error.details = data.details;
    throw error;
  }
  return response;
}

export async function requestJson(path, options) {
  const response = await request(path, options);
  if (response.status === 204) return undefined;
  return response.json();
}
