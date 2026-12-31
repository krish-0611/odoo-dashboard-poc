import { useSyncExternalStore } from 'react';
import { findRoute } from '../utils/routes.js';

function subscribe(onChange) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

const getHash = () => window.location.hash;

export function useRoute() {
  return findRoute(useSyncExternalStore(subscribe, getHash));
}
