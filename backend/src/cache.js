// Cache-aside store with TTL (stands in for Redis: GET / SETEX / DEL by prefix).
const TTL_MS = 60 * 1000; // 60 s for the room catalogue
const map = new Map();

function get(key) {
  const e = map.get(key);
  if (!e) return null;
  if (Date.now() > e.exp) { map.delete(key); return null; }
  return e.value;
}
function set(key, value, ttl = TTL_MS) { map.set(key, { value, exp: Date.now() + ttl }); }
function delPrefix(prefix) { for (const k of map.keys()) if (k.startsWith(prefix)) map.delete(k); }

// Express middleware: cache GET responses under a key built from the URL.
function cacheGet(prefix, ttl) {
  return (req, res, next) => {
    const key = `${prefix}${req.originalUrl}`;
    const hit = get(key);
    if (hit) {
      res.set('X-Cache', 'HIT').set('Cache-Control', 'public, max-age=60');
      return res.json(hit);
    }
    const json = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode === 200) set(key, body, ttl);
      res.set('X-Cache', 'MISS').set('Cache-Control', 'public, max-age=60');
      return json(body);
    };
    next();
  };
}

module.exports = { get, set, delPrefix, cacheGet };
