const MESSAGES = {
  1: 'Location access is blocked. Allow it in your browser settings, or search for a city instead.',
  2: 'Your location could not be determined. Search for a city instead.',
  3: 'Finding your location took too long. Try again or search for a city.',
};

function geolocationError(message) {
  const error = new Error(message);
  error.code = 'GEOLOCATION';
  return error;
}

export function getCurrentPosition({ timeout = 10000 } = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(geolocationError('This browser does not support location. Search for a city instead.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lon: position.coords.longitude }),
      (err) => reject(geolocationError(MESSAGES[err.code] || MESSAGES[2])),
      { enableHighAccuracy: false, timeout, maximumAge: 10 * 60 * 1000 }
    );
  });
}
