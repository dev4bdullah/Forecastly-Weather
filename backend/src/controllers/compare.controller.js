const HttpError = require('../utils/httpError');
const { parseCity } = require('../utils/validators');
const { getWeatherByCity } = require('../services/weatherApi.service');

// GET /api/compare?cityA=London&cityB=Tokyo
async function compareCities(req, res, next) {
  try {
    const cityA = parseCity(req.query.cityA, 'first city');
    const cityB = parseCity(req.query.cityB, 'second city');

    if (cityA.toLowerCase() === cityB.toLowerCase()) {
      throw new HttpError(400, 'Pick two different cities to compare.', 'BAD_REQUEST');
    }

    const [a, b] = await Promise.allSettled([getWeatherByCity(cityA), getWeatherByCity(cityB)]);

    // Surface the first failure with enough context to tell which city caused it.
    for (const [result, name] of [
      [a, cityA],
      [b, cityB],
    ]) {
      if (result.status === 'rejected') {
        const err = result.reason;
        if (err instanceof HttpError && err.status === 404) {
          throw new HttpError(404, `No city called "${name}" was found.`, 'CITY_NOT_FOUND', { city: name });
        }
        throw err;
      }
    }

    res.set('Cache-Control', 'private, max-age=60');
    res.json({ a: a.value, b: b.value });
  } catch (err) {
    next(err);
  }
}

module.exports = { compareCities };
