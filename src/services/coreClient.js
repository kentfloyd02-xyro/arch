// SmartChain's Core API is a partner integration. The browser talks only to
// our same-origin proxy; the proxy adds the partner credential server-side.
const CORE_PROXY_BASE = (import.meta.env.VITE_CORE_PROXY_BASE_URL || '/api/core')
  .replace(/\/+$/, '');

function validationDetail(data) {
  const fields = data?.error?.fields || data?.fields || data?.errors;
  if (!fields) return '';
  if (Array.isArray(fields)) return fields.join(', ');
  if (typeof fields === 'object') {
    return Object.entries(fields)
      .map(([field, message]) => `${field}: ${Array.isArray(message) ? message.join(', ') : message}`)
      .join('; ');
  }
  return String(fields);
}

export async function coreRequest(endpoint, options = {}) {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const headers = { Accept: 'application/json', ...options.headers };
  // Order ownership is derived by the server-side Core proxy from this
  // gateway session. The SmartChain partner credential never reaches the
  // browser, and callers cannot select another customer's owner ID.
  const sessionToken = localStorage.getItem('archon_token');
  if (sessionToken && !headers.Authorization) headers.Authorization = `Bearer ${sessionToken}`;
  if (!(options.body instanceof FormData) && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  const proxyUrl = `${CORE_PROXY_BASE}?path=${encodeURIComponent(cleanEndpoint)}`;
  const response = await fetch(proxyUrl, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json().catch(() => ({})) : {};
  if (!response.ok) {
    const message = String(data.message || data.error?.message || `Core API request failed with status ${response.status}`);
    const detail = validationDetail(data);
    const error = new Error(detail && !message.includes(detail) ? `${message}: ${detail}` : message);
    error.status = response.status;
    error.details = data;
    throw error;
  }
  if (!contentType.includes('application/json')) {
    throw new Error('Core API proxy returned an unexpected response. Verify the /api/core deployment route.');
  }
  return data;
}

export default coreRequest;
