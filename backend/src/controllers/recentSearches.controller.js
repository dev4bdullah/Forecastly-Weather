const HttpError = require('../utils/httpError');
const { parseCity, parseCoordinates } = require('../utils/validators');

const COOKIE_NAME = 'recent_searches';
const MAX_ITEMS = 5;

function cookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    // Cross-site deployments (frontend and API on different domains) need SameSite=None + Secure.
    sameSite: isProduction ? 'none' : 'lax',
    secure: isProduction,
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function readSearches(req) {
  try {
    const parsed = JSON.parse(req.cookies?.[COOKIE_NAME] || '[]');
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

function writeSearches(res, searches) {
  res.cookie(COOKIE_NAME, JSON.stringify(searches), cookieOptions());
}

// GET /api/recent-searches
function listRecentSearches(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json({ searches: readSearches(req) });
}

// POST /api/recent-searches  { name, country?, lat, lon }
function addRecentSearch(req, res, next) {
  try {
    const body = req.body ?? {};
    const name = parseCity(body.name);
    const { lat, lon } = parseCoordinates(body.lat, body.lon);
    const country = typeof body.country === 'string' ? body.country.trim().slice(0, 3).toUpperCase() : null;
    if (country && !/^[A-Z]{2,3}$/.test(country)) {
      throw new HttpError(400, 'Country must be a 2 or 3 letter code.', 'BAD_REQUEST');
    }

    const entry = { name, country, lat: Number(lat.toFixed(4)), lon: Number(lon.toFixed(4)) };
    const sameCity = (s) => s.name.toLowerCase() === name.toLowerCase() && s.country === country;
    const searches = [entry, ...readSearches(req).filter((s) => !sameCity(s))].slice(0, MAX_ITEMS);

    writeSearches(res, searches);
    res.status(201).json({ searches });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/recent-searches
function clearRecentSearches(req, res) {
  // Express 5 ignores maxAge here, so the same options can be reused safely.
  res.clearCookie(COOKIE_NAME, cookieOptions());
  res.json({ searches: [] });
}

module.exports = { listRecentSearches, addRecentSearch, clearRecentSearches };
