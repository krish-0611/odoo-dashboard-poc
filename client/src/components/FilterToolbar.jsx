import { Search, X } from 'lucide-react';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { MAX_SEARCH_LENGTH } from '../hooks/useListControls.js';
import styles from './FilterToolbar.module.css';

const DEBOUNCE_MS = 400;

/**
 * Search box with optional select filters.
 * `filters`: [{ key, label, options: [{ value, label }] }]
 */
export default function FilterToolbar({ controls, searchLabel, filters = [], clearable }) {
  const id = useId();
  const inputRef = useRef(null);
  const { values, update, reset } = controls;
  const [draft, setDraft] = useState(values.q);
  const [applied, setApplied] = useState(values.q);

  // Follow changes made elsewhere, such as "Clear filters" in an empty state.
  if (applied !== values.q) {
    setApplied(values.q);
    if (draft.trim() !== values.q) setDraft(values.q);
  }

  const apply = (text) => {
    const q = text.trim();
    if (q !== values.q) update({ q });
  };
  const applyLater = useEffectEvent(apply);

  useEffect(() => {
    const timer = setTimeout(() => applyLater(draft), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft]);

  const clearSearch = () => {
    setDraft('');
    apply('');
    inputRef.current?.focus();
  };

  const canClear = clearable.some((key) => values[key]) || draft !== '';

  return (
    <form
      className={styles.toolbar}
      role="search"
      aria-label={searchLabel}
      onSubmit={(event) => {
        event.preventDefault();
        apply(draft);
      }}
    >
      <div className={`field ${styles.search}`}>
        <label htmlFor={`${id}-q`}>{searchLabel}</label>
        <div className={styles.inputWrap}>
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
          <input
            ref={inputRef}
            id={`${id}-q`}
            type="search"
            className={`control ${styles.input}`}
            placeholder="Type to search"
            maxLength={MAX_SEARCH_LENGTH}
            autoComplete="off"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          {draft && (
            <button
              type="button"
              className={styles.clear}
              aria-label="Clear search"
              onClick={clearSearch}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {filters.map(({ key, label, options }) => (
        <div key={key} className={`field ${styles.filter}`}>
          <label htmlFor={`${id}-${key}`}>{label}</label>
          <select
            id={`${id}-${key}`}
            className="control"
            value={values[key]}
            onChange={(event) => update({ [key]: event.target.value, q: draft.trim() })}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      ))}

      {clearable.length > 1 && (
        <button
          type="button"
          className="button"
          disabled={!canClear}
          onClick={() => {
            setDraft('');
            reset(clearable);
            inputRef.current?.focus();
          }}
        >
          Clear filters
        </button>
      )}
    </form>
  );
}
