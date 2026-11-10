// All data arrives in metric units and UTC timestamps (seconds).
// These helpers convert for display and render times in the searched city's local time.

export function toDisplayTemp(celsius, unit) {
  if (celsius === null || celsius === undefined || Number.isNaN(celsius)) return null;
  return Math.round(unit === 'F' ? (celsius * 9) / 5 + 32 : celsius);
}

export function formatTemp(celsius, unit, { showUnit = false } = {}) {
  const value = toDisplayTemp(celsius, unit);
  if (value === null) return '--';
  return `${value}°${showUnit ? unit : ''}`;
}

export function formatWind(metersPerSecond, unit) {
  if (metersPerSecond === null || metersPerSecond === undefined) return '--';
  return unit === 'F'
    ? `${Math.round(metersPerSecond * 2.23694)} mph`
    : `${Math.round(metersPerSecond * 3.6)} km/h`;
}

export function formatVisibility(meters, unit) {
  if (meters === null || meters === undefined) return '--';
  if (unit === 'F') return `${(meters / 1609.34).toFixed(meters >= 16093 ? 0 : 1)} mi`;
  return `${(meters / 1000).toFixed(meters >= 10000 ? 0 : 1)} km`;
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function compassDirection(degrees) {
  if (degrees === null || degrees === undefined) return '';
  return COMPASS[Math.round(degrees / 45) % 8];
}

export function formatPercent(fraction) {
  return `${Math.round((fraction ?? 0) * 100)}%`;
}

// Shifting by the city's offset and formatting as UTC gives the city's wall-clock time.
function formatCityTime(dt, timezoneOffset, options) {
  return new Date((dt + timezoneOffset) * 1000).toLocaleString('en-US', { ...options, timeZone: 'UTC' });
}

export const formatTime = (dt, tz) => formatCityTime(dt, tz, { hour: 'numeric', minute: '2-digit' });
export const formatHour = (dt, tz) => formatCityTime(dt, tz, { hour: 'numeric' });
export const formatWeekday = (dt, tz) => formatCityTime(dt, tz, { weekday: 'short' });
export const formatLongDate = (dt, tz) =>
  formatCityTime(dt, tz, { weekday: 'long', month: 'long', day: 'numeric' });

export function formatPlace(location) {
  if (!location) return '';
  const parts = [location.name, location.state, location.country].filter(Boolean);
  return [...new Set(parts)].join(', ');
}

export function capitalize(text = '') {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
