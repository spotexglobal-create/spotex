'use client';

import { useSyncExternalStore } from 'react';

/** Same breakpoint as the phone rules in film.css and spotlight.css. */
const QUERY = '(max-width: 800px)';

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

/** Phone layout of the home page? null while the server-rendered page is taking over (not known yet). */
export function usePhoneLayout(): boolean | null {
  return useSyncExternalStore<boolean | null>(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => null,
  );
}
