'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import SearchBar from '@/components/SearchBar';
import CurrentWeatherCard from '@/components/CurrentWeatherCard';
import ForecastRow from '@/components/ForecastRow';
import HourlyChart from '@/components/HourlyChart';
import AQISection from '@/components/AQISection';
import CompareView from '@/components/CompareView';
import SkyBackground from '@/components/SkyBackground';
import SummaryLine from '@/components/SummaryLine';
import SegmentedControl from '@/components/SegmentedControl';
import ErrorNotice from '@/components/ErrorNotice';
import { WeatherSkeleton } from '@/components/Skeletons';
import { api } from '@/lib/apiClient';
import { describeError } from '@/lib/errors';
import { getCurrentPosition } from '@/lib/geolocation';
import { getIdleTheme, getWeatherTheme } from '@/lib/theme';
import { formatLongDate, formatPlace, formatTime } from '@/lib/format';
import { usePersistentState } from '@/lib/usePersistentState';

const VIEW_OPTIONS = [
  { value: 'forecast', label: 'Forecast' },
  { value: 'compare', label: 'Compare' },
];

const UNIT_OPTIONS = [
  { value: 'C', label: '°C' },
  { value: 'F', label: '°F' },
];

const isUnit = (value) => value === 'C' || value === 'F';

export default function HomePage() {
  const [unit, setUnit] = usePersistentState('nimbus:unit', 'C', isUnit);
  const [view, setView] = useState('forecast');
  const [weather, setWeather] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState(null);
  const [recentSearches, setRecentSearches] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [idleTheme, setIdleTheme] = useState('clear-night');
  const [compareTheme, setCompareTheme] = useState(null);

  const abortRef = useRef(null);
  const lastQueryRef = useRef(null);

  useEffect(() => {
    setIdleTheme(getIdleTheme());
    api
      .getRecentSearches()
      .then(({ searches }) => setRecentSearches(searches))
      .catch(() => {
        // Recent searches are optional. The rest of the app works without them.
      });
    return () => abortRef.current?.abort();
  }, []);

  const loadWeather = useCallback(async (query) => {
    // Cancel any older request so a slow response can never overwrite a newer one.
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    lastQueryRef.current = query;

    setIsLoading(true);
    setError(null);

    try {
      const data =
        query.type === 'coords'
          ? await api.getWeatherByCoords(query.lat, query.lon, { signal: controller.signal })
          : await api.getWeatherByCity(query.city, { signal: controller.signal });

      setWeather(data);
      setSearchQuery(data.location.name || formatPlace(data.location));

      const { name, country, lat, lon } = data.location;
      api
        .addRecentSearch({ name, country, lat, lon })
        .then(({ searches }) => setRecentSearches(searches))
        .catch(() => {});

      return data;
    } catch (err) {
      if (err.name === 'AbortError') return;
      const described = describeError(err);
      setError({
        ...described,
        onRetry: described.retryable ? () => loadWeather(query) : undefined,
      });
      return null;
    } finally {
      if (abortRef.current === controller) setIsLoading(false);
    }
  }, []);

  const handleSearch = useCallback((city) => {
    setSearchQuery(city);
    return loadWeather({ type: 'city', city });
  }, [loadWeather]);

  const handleSelectRecent = useCallback(
    (item) => {
      const city = item.country ? `${item.name}, ${item.country}` : item.name;
      setSearchQuery(city);
      return loadWeather({ type: 'city', city });
    },
    [loadWeather]
  );

  const handleUseLocation = useCallback(async () => {
    setIsLocating(true);
    setError(null);
    try {
      const coords = await getCurrentPosition();
      const data = await loadWeather({ type: 'coords', ...coords });
      if (data?.location?.name) {
        setSearchQuery(data.location.name);
      }
    } catch (err) {
      setError({ ...describeError(err), onRetry: handleUseLocation });
    } finally {
      setIsLocating(false);
    }
  }, [loadWeather]);

  const handleClearRecent = useCallback(() => {
    setRecentSearches([]);
    api.clearRecentSearches().catch(() => {});
  }, []);

  const handleCompareResult = useCallback((data) => {
    setCompareTheme(getWeatherTheme(data.a.current));
  }, []);

  const theme =
    view === 'compare'
      ? compareTheme || idleTheme
      : (weather && getWeatherTheme(weather.current)) || idleTheme;

  const showIntro = !weather && !isLoading;
  const tz = weather?.location.timezoneOffset ?? 0;

  return (
    <>
      <SkyBackground theme={theme} />

      <div className="shell">
        <header className="topbar">
          <p className="brand">Forecastly</p>
          <div className="topbar__controls">
            <SegmentedControl label="View" options={VIEW_OPTIONS} value={view} onChange={setView} />
            <SegmentedControl label="Temperature unit" options={UNIT_OPTIONS} value={unit} onChange={setUnit} />
          </div>
        </header>

        <main>
          <div hidden={view !== 'forecast'}>
            {showIntro && (
              <section className="intro">
                <h1>Weather, in a sentence.</h1>
                <p>
                  Search any city to get today summed up in plain words, then the next 24 hours, the week ahead
                  and the air you are breathing.
                </p>
              </section>
            )}

            <SearchBar
              query={searchQuery}
              onQueryChange={setSearchQuery}
              onSearch={handleSearch}
              onUseLocation={handleUseLocation}
              onSelectRecent={handleSelectRecent}
              onClearRecent={handleClearRecent}
              recentSearches={recentSearches}
              isBusy={isLoading}
              isLocating={isLocating}
            />

            {error && <ErrorNotice {...error} />}

            {isLoading ? (
              <WeatherSkeleton />
            ) : (
              weather && (
                <article className="report">
                  <header className="hero">
                    <h1 className="hero__place">{formatPlace(weather.location)}</h1>
                    <p className="hero__meta">
                      {formatLongDate(weather.current.dt, tz)}, {formatTime(weather.current.dt, tz)} local time
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => lastQueryRef.current && loadWeather(lastQueryRef.current)}
                      >
                        Refresh
                      </button>
                    </p>
                    <SummaryLine text={weather.summary} />
                  </header>

                  <div className="dashboard">
                    <div className="dashboard__col">
                      <CurrentWeatherCard data={weather} unit={unit} />
                      <AQISection aqi={weather.aqi} />
                    </div>
                    <div className="dashboard__col">
                      <HourlyChart
                        hourly={weather.hourly}
                        timezoneOffset={tz}
                        unit={unit}
                        step={weather.hourlyStep}
                      />
                      <ForecastRow daily={weather.daily} timezoneOffset={tz} unit={unit} />
                    </div>
                  </div>
                </article>
              )
            )}
          </div>

          <div hidden={view !== 'compare'}>
            <CompareView unit={unit} initialCity={weather?.location.name ?? ''} onResult={handleCompareResult} />
          </div>
        </main>

      </div>
    </>
  );
}
