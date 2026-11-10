'use client';

import { useId, useState } from 'react';

export default function SearchBar({
  query = '',
  onQueryChange,
  onSearch,
  onUseLocation,
  onSelectRecent,
  onClearRecent,
  recentSearches = [],
  isBusy = false,
  isLocating = false,
}) {
  const [hint, setHint] = useState('');
  const inputId = useId();
  const listLabelId = useId();

  function handleSubmit(event) {
    event.preventDefault();
    const city = query.trim();
    if (!city) {
      setHint('Type a city name, then press Search.');
      return;
    }
    setHint('');
    onSearch(city);
  }

  const hasRecent = recentSearches.length > 0;

  return (
    <div className="search">
      <form className="search__form" role="search" onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="visually-hidden">
          City name
        </label>
        <div className="search__field">
          <svg className="search__icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            id={inputId}
            className="search__input"
            type="search"
            value={query}
            onChange={(event) => {
              onQueryChange?.(event.target.value);
              if (hint) setHint('');
            }}
            autoComplete="off"
            spellCheck="false"
            enterKeyHint="search"
            maxLength={100}
          />
          <button type="submit" className="button button--solid search__submit" disabled={isBusy}>
            Search
          </button>
        </div>
        <button
          type="button"
          className="button button--ghost search__locate"
          onClick={onUseLocation}
          disabled={isBusy || isLocating}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="10" r="2.4" fill="currentColor" />
          </svg>
          {isLocating ? 'Finding you…' : 'Use my location'}
        </button>
      </form>

      {hint && (
        <p className="search__hint" role="status">
          {hint}
        </p>
      )}

      {hasRecent && (
        <div className="quick-picks">
          <span className="quick-picks__label" id={listLabelId}>
            Recent
          </span>
          <ul className="quick-picks__list" aria-labelledby={listLabelId}>
            {recentSearches.map((item) => (
              <li key={`${item.name}-${item.country}`}>
                <button type="button" className="chip" onClick={() => onSelectRecent(item)} disabled={isBusy}>
                  {item.name}
                  {item.country && <span className="chip__meta">{item.country}</span>}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="text-button" onClick={onClearRecent}>
            Clear recent
          </button>
        </div>
      )}
    </div>
  );
}
