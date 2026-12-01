// Serves the Forecastly API (/api/*) on Netlify, reusing the backend's weather services.
import HttpError from '../../../backend/src/utils/httpError.js';
import { parseCity, parseCoordinates } from '../../../backend/src/utils/validators.js';
import { getWeatherByCity, getWeatherByCoords } from '../../../backend/src/services/weatherApi.service.js';

const COOKIE_NAME = 'recent_searches';
const MAX_ITEMS = 5;

const json = (body, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

function readSearches(context) {
  try {
    const raw = context.cookies.get(COOKIE_NAME);
    const parsed = JSON.parse(raw ? decodeURIComponent(raw) : '[]');
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

function writeSearches(context, searches) {
  context.cookies.set({
    name: COOKIE_NAME,
    value: encodeURIComponent(JSON.stringify(searches)),
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
}

async function weather(url) {
  const p = url.searchParams;
  if (p.has('lat') || p.has('lon')) {
    const { lat, lon } = parseCoordinates(p.get('lat') ?? undefined, p.get('lon') ?? undefined);
    return getWeatherByCoords(lat, lon);
  }
  if (p.has('city')) return getWeatherByCity(parseCity(p.get('city')));
  throw new HttpError(400, 'Provide a city name or lat and lon coordinates.', 'BAD_REQUEST');
}

async function compare(url) {
  const cityA = parseCity(url.searchParams.get('cityA') ?? undefined, 'first city');
  const cityB = parseCity(url.searchParams.get('cityB') ?? undefined, 'second city');
  if (cityA.toLowerCase() === cityB.toLowerCase()) {
    throw new HttpError(400, 'Pick two different cities to compare.', 'BAD_REQUEST');
  }
  const results = await Promise.allSettled([getWeatherByCity(cityA), getWeatherByCity(cityB)]);
  results.forEach((r, i) => {
    if (r.status !== 'rejected') return;
    const name = i === 0 ? cityA : cityB;
    if (r.reason instanceof HttpError && r.reason.status === 404) {
      throw new HttpError(404, `No city called "${name}" was found.`, 'CITY_NOT_FOUND', { city: name });
    }
    throw r.reason;
  });
  return { a: results[0].value, b: results[1].value };
}

async function addRecent(req, context) {
  let body;
  try {
    body = (await req.json()) ?? {};
  } catch {
    return json({ error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' } }, 400);
  }
  const name = parseCity(body.name);
  const { lat, lon } = parseCoordinates(body.lat, body.lon);
  const country = typeof body.country === 'string' ? body.country.trim().slice(0, 3).toUpperCase() : null;
  if (country && !/^[A-Z]{2,3}$/.test(country)) {
    throw new HttpError(400, 'Country must be a 2 or 3 letter code.', 'BAD_REQUEST');
  }
  const entry = { name, country, lat: Number(lat.toFixed(4)), lon: Number(lon.toFixed(4)) };
  const same = (s) => s.name.toLowerCase() === name.toLowerCase() && s.country === country;
  const searches = [entry, ...readSearches(context).filter((s) => !same(s))].slice(0, MAX_ITEMS);
  writeSearches(context, searches);
  return json({ searches }, 201);
}

export default async (req, context) => {
  const url = new URL(req.url);
  const route = url.pathname.replace(/\/+$/, '');

  try {
    if (route === '/api/health' && req.method === 'GET') return json({ status: 'ok' });
    if (route === '/api/weather' && req.method === 'GET') {
      return json(await weather(url), 200, { 'Cache-Control': 'private, max-age=60' });
    }
    if (route === '/api/compare' && req.method === 'GET') {
      return json(await compare(url), 200, { 'Cache-Control': 'private, max-age=60' });
    }
    if (route === '/api/recent-searches') {
      if (req.method === 'GET') return json({ searches: readSearches(context) });
      if (req.method === 'POST') return await addRecent(req, context);
      if (req.method === 'DELETE') {
        context.cookies.delete({ name: COOKIE_NAME, path: '/' });
        return json({ searches: [] });
      }
    }
    throw new HttpError(404, `Route ${req.method} ${url.pathname} does not exist.`, 'NOT_FOUND');
  } catch (err) {
    const known = err instanceof HttpError;
    const status = known ? err.status : 500;
    if (!known || status >= 500) console.error(`[${req.method} ${url.pathname}]`, err);
    const error = {
      code: known ? err.code : 'INTERNAL_ERROR',
      message: known ? err.message : 'The server hit an unexpected problem. Try again shortly.',
    };
    if (known && err.details) error.details = err.details;
    return json({ error }, status);
  }
};

export const config = { path: '/api/*' };
