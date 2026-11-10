export const SKY_THEMES = [
  'clear-day',
  'clear-night',
  'clouds-day',
  'clouds-night',
  'rain',
  'storm',
  'snow',
  'mist',
];

// Maps an OpenWeatherMap condition code plus day/night to a background theme.
export function getWeatherTheme(current) {
  if (!current?.condition) return null;
  const { id } = current.condition;
  const isDay = current.isDay !== false;

  if (id >= 200 && id < 300) return 'storm';
  if (id >= 300 && id < 600) return 'rain';
  if (id >= 600 && id < 700) return 'snow';
  if (id >= 700 && id < 800) return 'mist';
  if (id === 800) return isDay ? 'clear-day' : 'clear-night';
  return isDay ? 'clouds-day' : 'clouds-night';
}

// Before any search, follow the visitor's own clock.
export function getIdleTheme(date = new Date()) {
  const hour = date.getHours();
  return hour >= 6 && hour < 19 ? 'clear-day' : 'clear-night';
}
