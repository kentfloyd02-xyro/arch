const SMARTCHAIN_ORIGIN = 'https://backend-production-6258b.up.railway.app';
const ALLOWED_PREFIX = '/integrations/ecommerce/v1/';
const AUTH_GATEWAY_ORIGIN = 'https://api.archonnellincorporated.com/api/v1';

function profileOwnerIds(profile) {
  const user = profile?.data?.user || profile?.user || profile?.data || profile;
  return [...new Set([
    user?.external_user_id, user?.externalUserId, user?.external_customer_id,
    user?.externalCustomerId, user?.user_id, user?.userId, user?._id, user?.id
  ].filter(Boolean).map(String))];
}

async function authenticatedOwnerIds(req) {
  const authorization = req.headers.authorization;
  if (!authorization) return [];
  try {
    const response = await fetch(`${AUTH_GATEWAY_ORIGIN}/auth/me`, {
      headers: { Authorization: authorization, Accept: 'application/json' }
    });
    if (!response.ok) return [];
    return profileOwnerIds(await response.json().catch(() => null));
  } catch {
    return [];
  }
}

function parsedRequestBody(body) {
  if (typeof body !== 'string') return body || {};
  try { return JSON.parse(body); } catch { return {}; }
}

export default async function handler(req, res) {
  const requestedPath = Array.isArray(req.query.path) ? req.query.path[0] : req.query.path;
  if (typeof requestedPath !== 'string') return res.status(400).json({ message: 'Missing Core API path.' });

  const [path, query = ''] = requestedPath.split('?');
  if (!path.startsWith(ALLOWED_PREFIX)) return res.status(404).json({ message: 'Unknown Core API route.' });

  const token = process.env.SMARTCHAIN_CORE_TOKEN;
  if (!token) return res.status(503).json({ message: 'SmartChain Core integration is not configured.' });

  const isOrderLookup = req.method === 'GET' &&
    (path === '/integrations/ecommerce/v1/orders' || path.startsWith('/integrations/ecommerce/v1/orders/'));
  const isOrderCreate = req.method === 'POST' && path === '/integrations/ecommerce/v1/orders';
  const upstreamQuery = new URLSearchParams(query);
  const upstreamBody = parsedRequestBody(req.body);
  let ownerField = null;

  if (isOrderLookup || isOrderCreate) {
    const ownerIds = await authenticatedOwnerIds(req);
    if (!ownerIds.length) {
      return res.status(401).json({ message: 'A valid signed-in account is required for SmartChain orders.' });
    }
    ownerField = isOrderCreate
      ? (upstreamBody.external_user_id ? 'external_user_id' : 'external_customer_id')
      : (upstreamQuery.has('external_user_id') ? 'external_user_id' : 'external_customer_id');
    const submittedOwnerId = isOrderCreate
      ? (upstreamBody.external_user_id || upstreamBody.external_customer_id)
      : (upstreamQuery.get('external_user_id') || upstreamQuery.get('external_customer_id'));
    if (!submittedOwnerId || !ownerIds.includes(String(submittedOwnerId))) {
      return res.status(403).json({ message: 'The order owner must match the signed-in account.' });
    }
  }

  const requestCore = (targetQuery, targetBody) => {
    const normalizedQuery = targetQuery.toString();
    return fetch(`${SMARTCHAIN_ORIGIN}/api${path}${normalizedQuery ? `?${normalizedQuery}` : ''}`, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(req.body ? { 'Content-Type': 'application/json' } : {})
      },
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : JSON.stringify(targetBody)
    });
  };

  const upstream = await requestCore(upstreamQuery, upstreamBody);

  const body = await upstream.text();
  res.status(upstream.status);
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
  if (ownerField) res.setHeader('X-SmartChain-Owner-Field', ownerField);
  return res.send(body);
}
