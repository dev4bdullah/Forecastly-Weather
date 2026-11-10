import WeatherIcon from './WeatherIcon';
import { formatPercent, formatTemp, formatWeekday } from '@/lib/format';

export default function ForecastRow({ daily, timezoneOffset, unit }) {
  if (!daily?.length) return null;

  // Each day's bar is drawn against the whole week's range, so warm and cold days are easy to spot.
  const weekMin = Math.min(...daily.map((d) => d.min));
  const weekMax = Math.max(...daily.map((d) => d.max));
  const span = Math.max(weekMax - weekMin, 1);

  return (
    <section className="panel forecast" aria-labelledby="forecast-title">
      <div className="panel__head">
        <h2 id="forecast-title" className="panel__title">
          {daily.length}-day forecast
        </h2>
      </div>

      <ol className="forecast__row" tabIndex={0} aria-label="Daily forecast, scroll sideways for more days">
        {daily.map((day, index) => (
          <li key={day.dt} className="day" data-today={index === 0}>
            <p className="day__name">{index === 0 ? 'Today' : formatWeekday(day.dt, timezoneOffset)}</p>
            <WeatherIcon condition={day.condition} size={52} />
            <p className="day__pop">
              {day.pop >= 0.1 ? (
                <>
                  <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                    <path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z" fill="currentColor" />
                  </svg>
                  <span className="visually-hidden">Chance of rain </span>
                  {formatPercent(day.pop)}
                </>
              ) : (
                <span className="visually-hidden">Little chance of rain</span>
              )}
            </p>
            <p className="day__temps">
              <span className="day__max">
                <span className="visually-hidden">High </span>
                {formatTemp(day.max, unit)}
              </span>
              <span className="day__min">
                <span className="visually-hidden">Low </span>
                {formatTemp(day.min, unit)}
              </span>
            </p>
            <span className="day__range" aria-hidden="true">
              <span
                style={{
                  left: `${((day.min - weekMin) / span) * 100}%`,
                  right: `${((weekMax - day.max) / span) * 100}%`,
                }}
              />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
