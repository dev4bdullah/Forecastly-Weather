'use client';

import { useEffect, useId, useRef, useState } from 'react';
import WeatherIcon from './WeatherIcon';
import ErrorNotice from './ErrorNotice';
import { CompareSkeleton } from './Skeletons';
import { api } from '@/lib/apiClient';
import { describeError } from '@/lib/errors';
import {
  capitalize,
  formatPercent,
  formatPlace,
  formatTemp,
  formatTime,
  formatWind,
  toDisplayTemp,
} from '@/lib/format';

function buildVerdict(a, b, unit) {
  const nameA = a.location.name;
  const nameB = b.location.name;
  const diff = toDisplayTemp(a.current.temp, unit) - toDisplayTemp(b.current.temp, unit);
  const parts = [];

  if (Math.abs(diff) < 1) {
    parts.push(`${nameA} and ${nameB} are about the same temperature right now`);
  } else {
    const [warmer, cooler] = diff > 0 ? [nameA, nameB] : [nameB, nameA];
    parts.push(`${warmer} is ${Math.abs(diff)}° warmer than ${cooler} right now`);
  }

  const popA = a.daily?.[0]?.pop ?? 0;
  const popB = b.daily?.[0]?.pop ?? 0;
  if (Math.max(popA, popB) >= 0.4 && Math.abs(popA - popB) >= 0.25) {
    parts.push(`${popA > popB ? nameA : nameB} is more likely to see rain today`);
  }

  return `${parts.join(', and ')}.`;
}

function CityColumn({ data, unit }) {
  const { location, current, daily, aqi, summary } = data;
  const today = daily?.[0];
  const tz = location.timezoneOffset;

  return (
    <article className="panel city">
      <header className="city__head">
        <h3 className="city__name">{formatPlace(location)}</h3>
        <p className="city__time">{formatTime(current.dt, tz)} local time</p>
      </header>

      <div className="city__now">
        <p className="city__temp">{formatTemp(current.temp, unit)}</p>
        <div>
          <WeatherIcon condition={current.condition} size={64} />
          <p className="city__desc">{capitalize(current.condition.description)}</p>
        </div>
      </div>

      <p className="city__summary">{summary}</p>

      <dl className="stats">
        <div className="stat">
          <dt className="stat__label">Feels like</dt>
          <dd className="stat__value">{formatTemp(current.feelsLike, unit)}</dd>
        </div>
        <div className="stat">
          <dt className="stat__label">High and low</dt>
          <dd className="stat__value">
            {today ? `${formatTemp(today.max, unit)} / ${formatTemp(today.min, unit)}` : '--'}
          </dd>
        </div>
        <div className="stat">
          <dt className="stat__label">Humidity</dt>
          <dd className="stat__value">{current.humidity}%</dd>
        </div>
        <div className="stat">
          <dt className="stat__label">Wind</dt>
          <dd className="stat__value">{formatWind(current.windSpeed, unit)}</dd>
        </div>
        <div className="stat">
          <dt className="stat__label">Rain today</dt>
          <dd className="stat__value">{today ? formatPercent(today.pop) : '--'}</dd>
        </div>
        <div className="stat">
          <dt className="stat__label">Air quality</dt>
          <dd className="stat__value">{aqi?.label ?? 'No data'}</dd>
        </div>
      </dl>
    </article>
  );
}

export default function CompareView({ unit, initialCity = '', onResult }) {
  const [cityA, setCityA] = useState(initialCity);
  const [cityB, setCityB] = useState('');
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);
  const idA = useId();
  const idB = useId();

  // Prefill the first city with whatever the forecast view last showed.
  useEffect(() => {
    if (initialCity) setCityA((value) => value || initialCity);
  }, [initialCity]);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function runCompare(first, second) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    setError(null);

    try {
      const data = await api.compareCities(first, second, { signal: controller.signal });
      setResult(data);
      onResult?.(data);
    } catch (err) {
      if (err.name === 'AbortError') return;
      const described = describeError(err);
      setError({ ...described, onRetry: described.retryable ? () => runCompare(first, second) : undefined });
    } finally {
      if (abortRef.current === controller) setIsLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const first = cityA.trim();
    const second = cityB.trim();
    if (!first || !second) {
      setError({ title: 'Two cities needed', message: 'Enter a city in both fields to compare them.' });
      return;
    }
    if (first.toLowerCase() === second.toLowerCase()) {
      setError({ title: 'Same city twice', message: 'Pick two different cities to compare.' });
      return;
    }
    runCompare(first, second);
  }

  function swapCities() {
    setCityA(cityB);
    setCityB(cityA);
    if (result) setResult({ a: result.b, b: result.a });
  }

  return (
    <section className="compare" aria-labelledby="compare-title">
      <div className="intro intro--compact">
        <h1 id="compare-title">Two cities, side by side.</h1>
        <p>See which one is warmer, wetter or windier right now.</p>
      </div>

      <form className="compare__form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor={idA} className="field__label">
            First city
          </label>
          <input
            id={idA}
            className="field__input"
            value={cityA}
            onChange={(e) => setCityA(e.target.value)}
            placeholder=""
            autoComplete="off"
            maxLength={100}
          />
        </div>

        <button
          type="button"
          className="icon-button compare__swap"
          onClick={swapCities}
          aria-label="Swap the two cities"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              d="M7 7h12m0 0-4-4m4 4-4 4M17 17H5m0 0 4-4m-4 4 4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="field">
          <label htmlFor={idB} className="field__label">
            Second city
          </label>
          <input
            id={idB}
            className="field__input"
            value={cityB}
            onChange={(e) => setCityB(e.target.value)}
            placeholder=""
            autoComplete="off"
            maxLength={100}
          />
        </div>

        <button type="submit" className="button button--solid compare__submit" disabled={isLoading}>
          Compare
        </button>
      </form>

      {error && <ErrorNotice {...error} />}

      {isLoading ? (
        <CompareSkeleton />
      ) : (
        result && (
          <div className="compare__results">
            <p className="compare__verdict">{buildVerdict(result.a, result.b, unit)}</p>
            <div className="compare__grid">
              <CityColumn data={result.a} unit={unit} />
              <CityColumn data={result.b} unit={unit} />
            </div>
          </div>
        )
      )}
    </section>
  );
}
