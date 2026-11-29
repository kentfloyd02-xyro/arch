// SmartChain's Core API is a partner integration. The browser talks only to
// our same-origin proxy; the proxy adds the partner credential server-side.
const CORE_PROXY_BASE = (import.meta.env.VITE_CORE_PROXY_BASE_URL || '/api/core')
  .replace(/\/+$/, '');

export async function coreRequest(endpoint, options = {}) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const headers = { Accept: 'application/json', ...options.headers };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${CORE_PROXY_BASE}${cleanEndpoint}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || data.error?.message || `Core API request failed with status ${response.status}`);
    error.status = response.status;
    error.details = data;
    throw error;
  }
  return data;
}

export default coreRequest;
