const HttpError = require('./httpError');

const CITY_PATTERN = /^[\p{L}\p{M}\s.,'()-]+$/u;

function parseCity(value, label = 'city') {
  const city = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!city) throw new HttpError(400, `Enter a ${label} name.`, 'BAD_REQUEST');
  if (city.length > 100) throw new HttpError(400, `The ${label} name is too long.`, 'BAD_REQUEST');
  if (!CITY_PATTERN.test(city)) {
    throw new HttpError(400, `The ${label} name contains characters that are not allowed.`, 'BAD_REQUEST');
  }
  return city;
}

function parseCoordinates(latValue, lonValue) {
  const lat = Number(latValue);
  const lon = Number(lonValue);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new HttpError(400, 'Latitude must be a number between -90 and 90.', 'BAD_REQUEST');
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new HttpError(400, 'Longitude must be a number between -180 and 180.', 'BAD_REQUEST');
  }
  return { lat, lon };
}

module.exports = { parseCity, parseCoordinates };
