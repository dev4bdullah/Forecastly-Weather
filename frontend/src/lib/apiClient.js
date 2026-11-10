const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      // Needed so the recent-searches cookie travels between the two local ports.
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(
      'The weather server is not responding. Check that the backend is running and try again.',
      0,
      'NETWORK_ERROR'
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.error?.message || `The request failed with status ${response.status}.`,
      response.status,
      data?.error?.code
    );
  }

  return data;
}

const query = (params) => new URLSearchParams(params).toString();

export const api = {
  getWeatherByCity: (city, options) => request(`/weather?${query({ city })}`, options),

  getWeatherByCoords: (lat, lon, options) =>
    request(`/weather?${query({ lat: lat.toFixed(4), lon: lon.toFixed(4) })}`, options),

  compareCities: (cityA, cityB, options) => request(`/compare?${query({ cityA, cityB })}`, options),

  getRecentSearches: (options) => request('/recent-searches', options),

  addRecentSearch: (entry) => request('/recent-searches', { method: 'POST', body: entry }),

  clearRecentSearches: () => request('/recent-searches', { method: 'DELETE' }),
};
