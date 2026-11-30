const SMARTCHAIN_ORIGIN = 'https://backend-production-6258b.up.railway.app';
const ALLOWED_PREFIX = '/integrations/ecommerce/v1/';
const AUTH_GATEWAY_ORIGIN = 'https://api.archonnellincorporated.com/api/v1';

function profileId(profile) {
  const user = profile?.data?.user || profile?.user || profile?.data || profile;
  return user?.external_user_id || user?.externalUserId || user?.user_id || user?.userId || user?._id || user?.id || null;
}

async function authenticatedExternalUserId(req) {
  const authorization = req.headers.authorization;
  if (!authorization) return null;
  try {
    const response = await fetch(`${AUTH_GATEWAY_ORIGIN}/auth/me`, {
      headers: { Authorization: authorization, Accept: 'application/json' }
    });
    if (!response.ok) return null;
    return profileId(await response.json().catch(() => null));
  } catch {
    return null;
  }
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
  let upstreamQuery = new URLSearchParams(query);
  let upstreamBody = req.body;
  let externalUserId = null;

  if (isOrderLookup || isOrderCreate) {
    externalUserId = await authenticatedExternalUserId(req);
    if (!externalUserId) {
      return res.status(401).json({ message: 'A valid signed-in account is required for SmartChain orders.' });
    }
    // Do not trust an owner ID supplied by the browser. The account behind
    // the gateway token is the only owner that can be sent to SmartChain.
    // The live Core schema names this ownership field external_customer_id.
    upstreamQuery.delete('external_user_id');
    upstreamQuery.set('external_customer_id', String(externalUserId));
    if (isOrderCreate) {
      upstreamBody = { ...(req.body || {}), external_customer_id: String(externalUserId) };
      delete upstreamBody.external_user_id;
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

  let upstream = await requestCore(upstreamQuery, upstreamBody);
  let ownerField = 'external_customer_id';

  // SmartChain recently introduced external_user_id, while the deployed
  // OpenAPI document still advertises external_customer_id. A 422 from the
  // first form is safe to retry: no order was accepted, and the owner remains
  // derived from the authenticated gateway account in both requests.
  if (upstream.status === 422 && externalUserId && (isOrderLookup || isOrderCreate)) {
    const retryQuery = new URLSearchParams(upstreamQuery);
    retryQuery.delete('external_customer_id');
    retryQuery.set('external_user_id', String(externalUserId));
    let retryBody = upstreamBody;
    if (isOrderCreate) {
      retryBody = { ...(upstreamBody || {}), external_user_id: String(externalUserId) };
      delete retryBody.external_customer_id;
    }
    upstream = await requestCore(retryQuery, retryBody);
    ownerField = 'external_user_id';
  }

  const body = await upstream.text();
  res.status(upstream.status);
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
  res.setHeader('X-SmartChain-Owner-Field', ownerField);
  return res.send(body);
}
