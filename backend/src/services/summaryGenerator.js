/**
 * Rule-based natural-language summary.
 * Turns numeric weather data into one friendly sentence, for example:
 * "Expect a cool, breezy afternoon with a few clouds, good day for a walk."
 */

const TEMPERATURE_BANDS = [
  [-5, 'freezing'],
  [5, 'cold'],
  [12, 'chilly'],
  [18, 'cool'],
  [24, 'mild'],
  [29, 'warm'],
  [34, 'hot'],
  [Infinity, 'scorching'],
];

const PRECIPITATION_GROUPS = new Set(['thunderstorm', 'drizzle', 'rain', 'snow']);
const LOW_VISIBILITY = new Set(['mist', 'fog']);
const SEVERE = new Set(['tornado', 'squall']);

function describeTemperature(feelsLikeC) {
  return TEMPERATURE_BANDS.find(([limit]) => feelsLikeC <= limit)[1];
}

function describeWind(speedMs) {
  if (speedMs >= 14) return 'very windy';
  if (speedMs >= 8) return 'windy';
  if (speedMs >= 4) return 'breezy';
  return null;
}

function partOfDay(localHour) {
  if (localHour >= 5 && localHour < 12) return 'morning';
  if (localHour >= 12 && localHour < 17) return 'afternoon';
  if (localHour >= 17 && localHour < 21) return 'evening';
  return 'night';
}

// OpenWeatherMap condition codes: https://openweathermap.org/weather-conditions
function conditionGroup(id) {
  if (id >= 200 && id < 300) return 'thunderstorm';
  if (id >= 300 && id < 400) return 'drizzle';
  if (id >= 500 && id < 600) return 'rain';
  if (id >= 600 && id < 700) return 'snow';
  if (id >= 700 && id < 800) return 'atmosphere';
  if (id === 800) return 'clear';
  if (id === 801 || id === 802) return 'partly-cloudy';
  return 'cloudy';
}

function describeCondition(group, condition) {
  switch (group) {
    case 'thunderstorm':
      return 'with thunderstorms around';
    case 'drizzle':
      return 'with light drizzle';
    case 'rain':
      return condition.id >= 502 ? 'with heavy rain' : 'with rain';
    case 'snow':
      return 'with snow falling';
    case 'atmosphere':
      return `with ${condition.main.toLowerCase()}`;
    case 'clear':
      return 'under clear skies';
    case 'partly-cloudy':
      return 'with a few clouds';
    default:
      return 'under grey skies';
  }
}

function findUpcomingPrecipitation(hourly = [], currentDt) {
  const nextSixHours = hourly.filter((h) => h.dt > currentDt && h.dt <= currentDt + 6 * 3600);
  const wet = nextSixHours.find((h) => h.pop >= 0.5);
  if (!wet) return null;
  return conditionGroup(wet.condition.id) === 'snow' ? 'snow' : 'rain';
}

function chooseAdvice(ctx) {
  const { group, atmosphereType, feelsLike, wind, aqiIndex, uvi, upcoming, part, tempWord } = ctx;
  const isDaytime = part === 'morning' || part === 'afternoon';

  if (SEVERE.has(atmosphereType)) return 'follow local weather alerts';
  if (group === 'thunderstorm') return 'best to stay indoors if you can';
  if (aqiIndex >= 4) return 'air quality is poor, so keep outdoor exercise short';
  if (group === 'snow' || upcoming === 'snow') return 'bundle up and watch for slippery paths';
  if (feelsLike <= -5) return 'layer up well before heading out';
  if (group === 'rain' || group === 'drizzle' || upcoming === 'rain') return 'keep an umbrella handy';
  if (group === 'atmosphere') {
    return LOW_VISIBILITY.has(atmosphereType)
      ? 'visibility may be low, so drive carefully'
      : 'sensitive groups may want to limit time outdoors';
  }
  if (feelsLike >= 32) return 'stay hydrated and seek shade';
  if (isDaytime && uvi >= 8) return 'UV is high, so wear sunscreen';
  if (wind >= 10) return 'secure anything loose outdoors';

  const pleasant =
    feelsLike >= 15 && feelsLike <= 26 && wind < 8 && (group === 'clear' || group === 'partly-cloudy');
  if (pleasant) {
    if (isDaytime) return 'good day for a walk';
    if (part === 'evening') return 'nice for an evening walk';
    return 'pleasant enough for a late stroll';
  }

  if (tempWord === 'cold') return 'a warm coat is a good idea';
  if (tempWord === 'chilly' || tempWord === 'cool') return 'bring a light jacket';
  if (group === 'cloudy') return 'comfortable enough for errands';
  return 'light clothing should be comfortable';
}

/**
 * @param {object} data
 * @param {object} data.current  normalized current conditions (metric)
 * @param {Array}  data.hourly   normalized hourly points
 * @param {object} [data.aqi]    { index: 1-5 }
 * @param {number} data.timezoneOffset seconds from UTC
 * @returns {string}
 */
function generateSummary({ current, hourly, aqi, timezoneOffset = 0 }) {
  if (!current) return '';

  const localHour = new Date((current.dt + timezoneOffset) * 1000).getUTCHours();
  const part = partOfDay(localHour);
  const group = conditionGroup(current.condition.id);
  const atmosphereType = group === 'atmosphere' ? current.condition.main.toLowerCase() : null;
  const tempWord = describeTemperature(current.feelsLike);
  const windWord = describeWind(current.windSpeed);
  const upcoming = PRECIPITATION_GROUPS.has(group) ? null : findUpcomingPrecipitation(hourly, current.dt);

  const adjectives = [tempWord, windWord].filter(Boolean).join(', ');
  const later = upcoming ? ` and ${upcoming} likely later` : '';
  const advice = chooseAdvice({
    group,
    atmosphereType,
    feelsLike: current.feelsLike,
    wind: current.windSpeed,
    aqiIndex: aqi?.index ?? 0,
    uvi: current.uvi ?? 0,
    upcoming,
    part,
    tempWord,
  });

  return `Expect a ${adjectives} ${part} ${describeCondition(group, current.condition)}${later}, ${advice}.`;
}

module.exports = {
  generateSummary,
  describeTemperature,
  describeWind,
  partOfDay,
  conditionGroup,
};
