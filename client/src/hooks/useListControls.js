import { useState } from 'react';

export const PAGE_SIZES = [5, 10, 20, 50];
export const MAX_PAGE = 100;
export const MAX_SEARCH_LENGTH = 100;

const INITIAL = { page: 1, limit: 20, q: '' };

/** Holds the search, filter, and paging state of one list. */
export function useListControls(defaults = {}) {
  const initial = { ...INITIAL, ...defaults };
  const [values, setValues] = useState(initial);

  // The backend treats an omitted parameter as "not set".
  const params = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ''));

  return {
    values,
    params,
    setPage: (page) => setValues((current) => ({ ...current, page })),
    // Any other change starts again from the first page.
    update: (changes) => setValues((current) => ({ ...current, ...changes, page: 1 })),
    reset: (keys) =>
      setValues((current) => ({
        ...current,
        ...Object.fromEntries(keys.map((key) => [key, initial[key]])),
        page: 1,
      })),
  };
}
