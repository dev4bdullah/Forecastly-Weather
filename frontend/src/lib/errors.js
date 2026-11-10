// Turns API and browser errors into short, actionable copy for the UI.
export function describeError(err) {
  if (err?.code === 'GEOLOCATION') {
    return { title: 'Location unavailable', message: err.message, retryable: true };
  }
  if (err?.code === 'NETWORK_ERROR') {
    return { title: 'Server unreachable', message: err.message, retryable: true };
  }

  switch (err?.status) {
    case 400:
      return { title: 'Check your search', message: err.message, retryable: false };
    case 404:
      return { title: 'City not found', message: err.message, retryable: false };
    case 429:
      return { title: 'Too many requests', message: err.message, retryable: true };
    default:
      return {
        title: 'Weather unavailable',
        message: err?.message || 'The forecast could not be loaded. Try again in a moment.',
        retryable: true,
      };
  }
}
