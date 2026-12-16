/**
 * @file SearchForm.jsx
 * @description Search input form component with accessibility features.
 *
 * @module SearchWidget/components/SearchForm
 */

import React, { useCallback, useId, useRef, useState } from 'react';
import {
  useSearchConfig,
  useSearchDispatch,
  useSearchLabels,
  interpolateLabel,
  actions,
} from '../context/SearchContext';
import { analyticsRegion } from '../utils/constants';

/**
 * SearchForm component.
 * Renders the search input and submit button.
 *
 * @param {Object} props - Component props
 * @param {string} props.value - Current query value
 * @param {Function} props.onChange - Query change handler
 * @param {Function} [props.onSubmit] - Called with the query on submit and
 *   with '' on clear, to search at once instead of after the typing debounce
 * @param {boolean} props.isStale - Whether results are stale (search pending)
 * @param {boolean} props.isLoading - Whether search is loading
 * @param {string} props.widgetId - Unique widget ID for accessibility
 */
export function SearchForm({
  value,
  onChange,
  onSubmit,
  isStale,
  isLoading,
  widgetId = '',
}) {
  const config = useSearchConfig();
  const dispatch = useSearchDispatch();
  const labels = useSearchLabels();
  const [tipsOpen, setTipsOpen] = useState(false);
  const tipsButton = useRef(null);
  const generatedId = useId();
  const inputId = widgetId ? `search-${widgetId}` : generatedId;

  const { showSearchBox, minSearchLength } = config;

  const handleSubmit = useCallback(
    e => {
      e.preventDefault();
      // Typing already searches after a pause; Enter and the button search
      // now.
      onSubmit?.(value);
    },
    [onSubmit, value]
  );

  const handleChange = useCallback(
    e => {
      onChange(e.target.value);
    },
    [onChange]
  );

  const handleClear = useCallback(() => {
    onChange('');
    if (onSubmit) {
      onSubmit('');
    } else {
      dispatch(actions.setQuery('', { immediate: true }));
    }
  }, [onChange, onSubmit, dispatch]);

  if (!showSearchBox) {
    return null;
  }

  return (
    <form
      className="mg-search__form mg-form-action"
      role="search"
      aria-label={labels.searchFormLabel}
      onSubmit={handleSubmit}
      onKeyDown={event => {
        if (tipsOpen && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          setTipsOpen(false);
          tipsButton.current.focus();
        }
      }}
      data-vf-google-analytics-region={analyticsRegion(config, 'form')}
    >
      <div className="mg-search__input-wrapper">
        <label
          htmlFor={inputId}
          className="mg-u-sr-only"
          data-vf-analytics-label="Search: Query"
        >
          {labels.searchLabel}
        </label>
        <input
          id={inputId}
          type="search"
          className="mg-search__input form-control mg-form-action__control"
          placeholder={labels.searchPlaceholder}
          value={value}
          onChange={handleChange}
          aria-describedby={`${inputId}-hint`}
          data-vf-analytics-label="Search: Query"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck="false"
        />
        <span id={`${inputId}-hint`} className="mg-u-sr-only">
          {minSearchLength > 1
            ? interpolateLabel(labels.searchHintMin, { min: minSearchLength })
            : labels.searchHint}
        </span>

        {/* Clear button */}
        {value && (
          <button
            type="button"
            className="mg-search__clear"
            onClick={handleClear}
            aria-label={labels.clearSearch}
            data-vf-analytics-label="Search: Clear"
          >
            <span className="mg-icon mg-icon-close" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Loading state is conveyed by the widget-level progress strip and
          aria-busy on the results region; the submit button keeps a stable
          icon + label to avoid stacking multiple animated indicators. */}
      <button
        type="submit"
        className="mg-button mg-button-primary mg-search__submit mg-form-action__action"
        aria-label={labels.submitSearch}
        aria-busy={isLoading || isStale}
        data-vf-analytics-label="Search: Submit"
      >
        <span className="mg-search__submit-icon" aria-hidden="true">
          <span className="mg-icon mg-icon-search" />
        </span>
        <span className="mg-search__submit-text">
          {labels.submitSearchText}
        </span>
      </button>
      <button
        type="button"
        ref={tipsButton}
        className="mg-search__tips-toggle"
        aria-label={labels.searchTips}
        title={labels.searchTips}
        aria-expanded={tipsOpen}
        aria-controls={`${inputId}-tips`}
        onClick={() => setTipsOpen(open => !open)}
        data-vf-analytics-label="Search: Search tips"
      >
        <span aria-hidden="true">?</span>
      </button>
      <dl className="mg-search__tips" id={`${inputId}-tips`} hidden={!tipsOpen}>
        {tipsOpen &&
          ['searchPhrase', 'searchExclude', 'searchEither', 'searchPrefix'].map(
            key => (
              <div key={key}>
                <dt>{labels[key]}</dt>
                <dd>
                  <code dir="auto">{labels[`${key}Example`]}</code>
                </dd>
              </div>
            )
          )}
      </dl>
    </form>
  );
}

export default SearchForm;
