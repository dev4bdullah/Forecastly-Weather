const HttpError = require('../utils/httpError');
const { cache } = require('../utils/cache');
const { generateSummary } = require('./summaryGenerator');

const BASE_URL = 'https://api.open-meteo.com/v1';
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1';
const AQI_URL = 'https://air-quality-api.open-meteo.com/v1';
const REVERSE_GEOCODE_URL = 'https://api.bigdatacloud.net/data';
const REQUEST_TIMEOUT_MS = 8000;
const GEO_TTL_MS = 24 * 60 * 60 * 1000;
const AQI_LABELS = ['Good', 'Fair', 'Moderate', 'Poor', 'Very poor'];

function getApiKey() {
  const key = process.env.OPENWEATHER_API_KEY || process.env.OPEN_METEO_API_KEY;
  return key && !key.startsWith('your_') ? key : null;
}

async function omFetch(path, params = {}, baseUrl = BASE_URL) {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const url = new URL(`${path.replace(/^\/+/, '')}`, `${normalizedBase}/`);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    url.searchParams.set(key, Array.isArray(value) ? value.join(',') : String(value));
  }

  let response;
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === 'TimeoutError') {
      throw new HttpError(504, 'The weather provider took too long to respond. Try again.', 'UPSTREAM_TIMEOUT');
    }
    throw new HttpError(502, 'The weather provider could not be reached.', 'UPSTREAM_UNREACHABLE');
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    switch (response.status) {
      case 400:
        throw new HttpError(400, body.reason || 'The weather provider rejected the request.', 'BAD_REQUEST');
      case 404:
        throw new HttpError(404, 'No weather data exists for that location.', 'LOCATION_NOT_FOUND');
      case 429:
        throw new HttpError(503, 'The weather provider quota is used up. Try again later.', 'UPSTREAM_RATE_LIMITED');
      default:
        throw new HttpError(
          502,
          `The weather provider returned an error${body.reason ? `: ${body.reason}` : ''}.`,
          'UPSTREAM_ERROR'
        );
    }
  }

  return response.json();
}

function localHour(dt, tz) {
  return new Date((dt + tz) * 1000).getUTCHours();
}

function normalizeWeatherCode(code = 0) {
  const map = {
    0: { id: 800, main: 'Clear', description: 'clear sky', icon: '01d' },
    1: { id: 801, main: 'Clouds', description: 'mainly clear', icon: '02d' },
    2: { id: 802, main: 'Clouds', description: 'partly cloudy', icon: '03d' },
    3: { id: 804, main: 'Clouds', description: 'overcast', icon: '04d' },
    45: { id: 701, main: 'Mist', description: 'foggy', icon: '50d' },
    48: { id: 701, main: 'Mist', description: 'rime fog', icon: '50d' },
    51: { id: 300, main: 'Drizzle', description: 'light drizzle', icon: '09d' },
    53: { id: 301, main: 'Drizzle', description: 'moderate drizzle', icon: '09d' },
    55: { id: 302, main: 'Drizzle', description: 'heavy drizzle', icon: '09d' },
    56: { id: 311, main: 'Drizzle', description: 'freezing drizzle', icon: '09d' },
    57: { id: 313, main: 'Drizzle', description: 'heavy freezing drizzle', icon: '09d' },
    61: { id: 500, main: 'Rain', description: 'light rain', icon: '10d' },
    63: { id: 501, main: 'Rain', description: 'moderate rain', icon: '10d' },
    65: { id: 502, main: 'Rain', description: 'heavy rain', icon: '10d' },
    66: { id: 511, main: 'Rain', description: 'freezing rain', icon: '13d' },
    67: { id: 511, main: 'Rain', description: 'heavy freezing rain', icon: '13d' },
    71: { id: 600, main: 'Snow', description: 'light snow', icon: '13d' },
    73: { id: 601, main: 'Snow', description: 'moderate snow', icon: '13d' },
    75: { id: 602, main: 'Snow', description: 'heavy snow', icon: '13d' },
    77: { id: 620, main: 'Snow', description: 'snow grains', icon: '13d' },
    80: { id: 500, main: 'Rain', description: 'rain showers', icon: '09d' },
    81: { id: 502, main: 'Rain', description: 'heavy rain showers', icon: '09d' },
    82: { id: 503, main: 'Rain', description: 'violent rain showers', icon: '09d' },
    85: { id: 600, main: 'Snow', description: 'snow showers', icon: '13d' },
    86: { id: 602, main: 'Snow', description: 'heavy snow showers', icon: '13d' },
    95: { id: 200, main: 'Thunderstorm', description: 'thunderstorm', icon: '11d' },
    96: { id: 202, main: 'Thunderstorm', description: 'thunderstorm with hail', icon: '11d' },
    99: { id: 211, main: 'Thunderstorm', description: 'severe thunderstorm', icon: '11d' },
  };

  return map[Number(code)] || { id: 800, main: 'Clear', description: 'clear sky', icon: '01d' };
}

function toDayCondition(condition) {
  if (!condition) return { id: 800, main: 'Clear', description: 'clear sky', icon: '01d' };
  return { ...condition, icon: condition.icon?.replace(/n$/, 'd') || condition.icon || '01d' };
}

function parseLocalTime(value, utcOffsetSeconds = 0) {
  if (!value) return null;

  const isoMatch = value.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  if (isoMatch) {
    const [datePart, timePart] = value.split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    const [hour, minute] = timePart.split(':').map(Number);
    return Math.floor(Date.UTC(year, month - 1, day, hour, minute) / 1000) - (utcOffsetSeconds || 0);
  }

  const dateMatch = value.match(/^\d{4}-\d{2}-\d{2}$/);
  if (dateMatch) {
    const [year, month, day] = value.split('-').map(Number);
    return Math.floor(Date.UTC(year, month - 1, day, 12, 0) / 1000) - (utcOffsetSeconds || 0);
  }

  const asDate = new Date(value);
  if (!Number.isNaN(asDate.getTime())) return Math.floor(asDate.getTime() / 1000);

  return null;
}

function normalizeForecastData(data) {
  const utcOffset = Number(data?.utc_offset_seconds ?? 0);
  const currentValue = data?.current;
  const hourlyValues = data?.hourly ?? {};
  const dailyValues = data?.daily ?? {};

  const currentDt = currentValue?.time ? parseLocalTime(currentValue.time, utcOffset) : Date.now() / 1000;
  const current = {
    dt: currentDt,
    temp: Number(currentValue?.temperature_2m ?? 0),
    feelsLike: Number(currentValue?.apparent_temperature ?? currentValue?.temperature_2m ?? 0),
    humidity: Number(currentValue?.relative_humidity_2m ?? 0),
    pressure: Number(currentValue?.pressure_msl ?? 0),
    windSpeed: Number(currentValue?.wind_speed_10m ?? 0),
    windDeg: Number(currentValue?.wind_direction_10m ?? null),
    windGust: null,
    clouds: null,
    visibility: null,
    uvi: null,
    sunrise: dailyValues?.sunrise?.[0] ? parseLocalTime(dailyValues.sunrise[0], utcOffset) : null,
    sunset: dailyValues?.sunset?.[0] ? parseLocalTime(dailyValues.sunset[0], utcOffset) : null,
    condition: normalizeWeatherCode(Number(currentValue?.weather_code ?? 0)),
  };

  const hourlyTimes = hourlyValues.time ?? [];
  const firstHour = Math.max(0, hourlyTimes.findIndex((t) => parseLocalTime(t, utcOffset) >= currentDt - 3599));
  const hourly = Array.from({ length: Math.min(24, Math.max(0, hourlyTimes.length - firstHour)) }, (_, i) => {
    const index = firstHour + i;
    return {
    dt: parseLocalTime(hourlyValues.time?.[index], utcOffset),
    temp: Number(hourlyValues.temperature_2m?.[index] ?? 0),
    pop: Number(hourlyValues.precipitation_probability?.[index] ?? 0) / 100,
    condition: normalizeWeatherCode(Number(hourlyValues.weather_code?.[index] ?? 0)),
    };
  });

  const daily = Array.from({ length: Math.min(7, dailyValues.time?.length ?? 0) }, (_, index) => ({
    dt: parseLocalTime(`${dailyValues.time?.[index]}T12:00`, utcOffset),
    min: Number(dailyValues.temperature_2m_min?.[index] ?? 0),
    max: Number(dailyValues.temperature_2m_max?.[index] ?? 0),
    pop: Number(dailyValues.precipitation_probability_max?.[index] ?? 0) / 100,
    humidity: Number(dailyValues.relative_humidity_2m_max?.[index] ?? 0),
    windSpeed: Number(dailyValues.wind_speed_10m_max?.[index] ?? 0),
    condition: toDayCondition(normalizeWeatherCode(Number(dailyValues.weather_code?.[index] ?? 0))),
  }));

  return {
    timezoneOffset: utcOffset,
    current,
    hourly,
    hourlyStep: 1,
    daily,
    fallbackPlace: null,
  };
}

async function fetchForecast(lat, lon) {
  const data = await omFetch('/forecast', {
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,pressure_msl,weather_code,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability',
    daily: 'weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset',
    timezone: 'auto',
    wind_speed_unit: 'ms',
    forecast_days: 7,
  });

  return normalizeForecastData(data);
}

async function fetchAirQuality(lat, lon) {
  try {
    const data = await omFetch(
      '/air-quality',
      {
        latitude: lat,
        longitude: lon,
        current: 'us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide',
        timezone: 'auto',
      },
      AQI_URL
    );

    const current = data?.current;
    if (!current) return null;

    const usAqi = Number(current.us_aqi ?? 0);
    const index = usAqi <= 50 ? 1 : usAqi <= 100 ? 2 : usAqi <= 150 ? 3 : usAqi <= 200 ? 4 : 5;
    return {
      index,
      label: AQI_LABELS[index - 1] ?? 'Unknown',
      components: {
        pm2_5: Number(current.pm2_5 ?? 0),
        pm10: Number(current.pm10 ?? 0),
        o3: Number(current.ozone ?? 0),
        no2: Number(current.nitrogen_dioxide ?? 0),
      },
    };
  } catch {
    return null;
  }
}

async function geocodeCity(city) {
  return cache.wrap(
    `geo:${city.toLowerCase()}`,
    async () => {
      const data = await omFetch('/search', { name: city, count: 1, language: 'en', format: 'json' }, GEOCODE_URL);
      const [place] = data?.results ?? [];
      if (!place) {
        throw new HttpError(
          404,
          `No city called "${city}" was found. Check the spelling or add a country code, like "Paris, FR".`,
          'CITY_NOT_FOUND'
        );
      }

      return {
        name: place.name,
        country: place.country ?? null,
        state: place.admin1 ?? null,
        lat: Number(place.latitude),
        lon: Number(place.longitude),
      };
    },
    GEO_TTL_MS
  );
}

async function reverseGeocode(lat, lon) {
  try {
    return await cache.wrap(
      `rgeo:${lat},${lon}`,
      async () => {
        const place = await omFetch(
          '/reverse-geocode-client',
          { latitude: lat, longitude: lon, localityLanguage: 'en' },
          REVERSE_GEOCODE_URL
        );
        const name = place?.city || place?.locality;
        return name
          ? {
              name,
              country: place.countryName ?? null,
              state: place.principalSubdivision ?? null,
            }
          : null;
      },
      GEO_TTL_MS
    );
  } catch {
    return null;
  }
}

function aggregateDaily(list, tz, current) {
  const groups = new Map();
  for (const item of list) {
    const key = new Date((item.dt + tz) * 1000).toISOString().slice(0, 10);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  const todayKey = new Date((current.dt + tz) * 1000).toISOString().slice(0, 10);
  const days = [];

  for (const [key, items] of groups) {
    const isToday = key === todayKey;
    if (!isToday && items.length < 4) continue;

    const temps = items.flatMap((i) => [i.main.temp_min, i.main.temp_max]);
    if (isToday) temps.push(current.temp);

    const midday = items.reduce((best, item) =>
      Math.abs(localHour(item.dt, tz) - 13) < Math.abs(localHour(best.dt, tz) - 13) ? item : best
    );

    days.push({
      dt: midday.dt,
      min: Math.min(...temps),
      max: Math.max(...temps),
      pop: Math.max(...items.map((i) => i.pop ?? 0)),
      humidity: Math.round(items.reduce((sum, i) => sum + (i.main.humidity ?? 0), 0) / (items.length || 1)),
      windSpeed: Math.max(...items.map((i) => i.wind?.speed ?? 0)),
      condition: toDayCondition(midday.weather?.[0]),
    });
  }

  if (!groups.has(todayKey)) {
    days.unshift({
      dt: current.dt,
      min: current.temp,
      max: current.temp,
      pop: 0,
      humidity: current.humidity,
      windSpeed: current.windSpeed,
      condition: toDayCondition(current.condition),
    });
  }

  return days.slice(0, 7);
}

async function getWeatherByCoords(lat, lon, knownPlace = null) {
  const rLat = Number(lat.toFixed(2));
  const rLon = Number(lon.toFixed(2));

  const forecast = await cache.wrap(`weather:openmeteo:${rLat},${rLon}`, async () => {
    const [data, aqi] = await Promise.all([fetchForecast(rLat, rLon), fetchAirQuality(rLat, rLon)]);
    return { ...data, aqi, source: 'openmeteo', fetchedAt: new Date().toISOString() };
  });

  const place =
    knownPlace ||
    forecast.fallbackPlace ||
    (await reverseGeocode(rLat, rLon)) || { name: 'Your location', country: null, state: null };

  const { current, timezoneOffset, fallbackPlace, ...rest } = forecast;
  const isDay =
    current.sunrise && current.sunset
      ? current.dt >= current.sunrise && current.dt < current.sunset
      : localHour(current.dt, timezoneOffset) >= 6 && localHour(current.dt, timezoneOffset) < 18;

  return {
    location: {
      name: place.name,
      country: place.country,
      state: place.state,
      lat: knownPlace?.lat ?? rLat,
      lon: knownPlace?.lon ?? rLon,
      timezoneOffset,
    },
    current: { ...current, isDay },
    summary: generateSummary({ current, hourly: rest.hourly, aqi: rest.aqi, timezoneOffset }),
    ...rest,
  };
}

async function getWeatherByCity(city) {
  const place = await geocodeCity(city);
  return getWeatherByCoords(place.lat, place.lon, place);
}

module.exports = {
  getWeatherByCity,
  getWeatherByCoords,
  aggregateDaily,
  getApiKey,
};
