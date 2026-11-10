'use client';

import { useEffect, useState } from 'react';

/**
 * useState that is mirrored to localStorage.
 * The stored value is read after mount so server and client render the same markup first.
 */
export function usePersistentState(key, initialValue, isValid = () => true) {
  const [value, setValue] = useState(initialValue);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (isValid(parsed)) setValue(parsed);
      }
    } catch {
      // Private mode or corrupted value: keep the default.
    }
    setHydrated(true);
    // isValid is expected to be a stable, pure check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked. The preference simply will not persist.
    }
  }, [key, value, hydrated]);

  return [value, setValue, hydrated];
}
