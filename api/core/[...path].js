const SMARTCHAIN_ORIGIN = 'https://backend-production-6258b.up.railway.app';
const ALLOWED_PREFIX = '/integrations/ecommerce/v1/';

export default async function handler(req, res) {
  const parts = Array.isArray(req.query.path) ? req.query.path : [req.query.path].filter(Boolean);
  const path = `/${parts.join('/')}`;
  if (!path.startsWith(ALLOWED_PREFIX)) return res.status(404).json({ message: 'Unknown Core API route.' });

  const token = process.env.SMARTCHAIN_CORE_TOKEN;
  if (!token) return res.status(503).json({ message: 'SmartChain Core integration is not configured.' });

  const queryIndex = req.url.indexOf('?');
  const query = queryIndex >= 0 ? req.url.slice(queryIndex) : '';
  const upstream = await fetch(`${SMARTCHAIN_ORIGIN}/api${path}${query}`, {
    method: req.method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      ...(req.body ? { 'Content-Type': 'application/json' } : {})
    },
    body: ['GET', 'HEAD'].includes(req.method) ? undefined : JSON.stringify(req.body)
  });
  const body = await upstream.text();
  res.status(upstream.status);
  res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
  return res.send(body);
}
