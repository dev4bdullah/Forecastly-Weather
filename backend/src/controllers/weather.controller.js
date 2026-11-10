const HttpError = require('../utils/httpError');
const { parseCity, parseCoordinates } = require('../utils/validators');
const { getWeatherByCity, getWeatherByCoords } = require('../services/weatherApi.service');

// GET /api/weather?city=London   or   /api/weather?lat=51.5&lon=-0.12
async function getWeather(req, res, next) {
  try {
    const { city, lat, lon } = req.query;

    let data;
    if (lat !== undefined || lon !== undefined) {
      const coords = parseCoordinates(lat, lon);
      data = await getWeatherByCoords(coords.lat, coords.lon);
    } else if (city !== undefined) {
      data = await getWeatherByCity(parseCity(city));
    } else {
      throw new HttpError(400, 'Provide a city name or lat and lon coordinates.', 'BAD_REQUEST');
    }

    res.set('Cache-Control', 'private, max-age=60');
    res.json(data);
  } catch (err) {
    next(err);
  }
}

module.exports = { getWeather };
