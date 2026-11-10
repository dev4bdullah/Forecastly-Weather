import WeatherIcon from './WeatherIcon';
import {
  capitalize,
  compassDirection,
  formatTemp,
  formatTime,
  formatVisibility,
  formatWind,
} from '@/lib/format';

function Stat({ label, children }) {
  return (
    <div className="stat">
      <dt className="stat__label">{label}</dt>
      <dd className="stat__value">{children}</dd>
    </div>
  );
}

function WindArrow({ degrees }) {
  if (degrees === null || degrees === undefined) return null;
  // Meteorological degrees say where wind comes FROM, so the arrow points the opposite way.
  return (
    <svg
      className="wind-arrow"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      style={{ transform: `rotate(${degrees + 180}deg)` }}
      aria-hidden="true"
    >
      <path d="M12 3v18M12 3l-5 6M12 3l5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function CurrentWeatherCard({ data, unit }) {
  const { current, location, daily } = data;
  const today = daily?.[0];
  const tz = location.timezoneOffset;

  return (
    <section className="panel current" aria-labelledby="current-title">
      <h2 id="current-title" className="panel__title">
        Right now
      </h2>

      <div className="current__main">
        <p className="current__temp">
          <span className="visually-hidden">Temperature </span>
          {formatTemp(current.temp, unit)}
        </p>
        <div className="current__condition">
          <WeatherIcon condition={current.condition} size={88} className="current__icon" />
          <p className="current__desc">{capitalize(current.condition.description)}</p>
          {today && (
            <p className="current__range">
              High {formatTemp(today.max, unit)}, low {formatTemp(today.min, unit)}
            </p>
          )}
        </div>
      </div>

      <dl className="stats">
        <Stat label="Feels like">{formatTemp(current.feelsLike, unit)}</Stat>
        <Stat label="Humidity">{current.humidity}%</Stat>
        <Stat label="Wind">
          <span className="stat__inline">
            <WindArrow degrees={current.windDeg} />
            {formatWind(current.windSpeed, unit)}
            {current.windDeg !== null && (
              <span className="stat__sub">from {compassDirection(current.windDeg)}</span>
            )}
          </span>
        </Stat>
        <Stat label="Sunrise">{current.sunrise ? formatTime(current.sunrise, tz) : '--'}</Stat>
        <Stat label="Sunset">{current.sunset ? formatTime(current.sunset, tz) : '--'}</Stat>
        <Stat label="Visibility">{formatVisibility(current.visibility, unit)}</Stat>
      </dl>
    </section>
  );
}
