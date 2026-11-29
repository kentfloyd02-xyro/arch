const SMARTCHAIN_ORIGIN = 'https://backend-production-6258b.up.railway.app';
const ALLOWED_PREFIX = '/integrations/ecommerce/v1/';

export default async function handler(req, res) {
  const requestedPath = Array.isArray(req.query.path) ? req.query.path[0] : req.query.path;
  if (typeof requestedPath !== 'string') return res.status(400).json({ message: 'Missing Core API path.' });

  const [path, query = ''] = requestedPath.split('?');
  if (!path.startsWith(ALLOWED_PREFIX)) return res.status(404).json({ message: 'Unknown Core API route.' });

  const token = process.env.SMARTCHAIN_CORE_TOKEN;
  if (!token) return res.status(503).json({ message: 'SmartChain Core integration is not configured.' });

  const upstream = await fetch(`${SMARTCHAIN_ORIGIN}/api${path}${query ? `?${query}` : ''}`, {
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
