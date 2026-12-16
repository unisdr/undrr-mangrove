import { isTabFacet } from '../utils/customFacetTabs';
/**
 * @file ActiveFilters.jsx
 * @description Active filter chips component with removal functionality.
 *
 * @module SearchWidget/components/ActiveFilters
 */

import React, { useCallback, useMemo, useId, useRef } from 'react';
import {
  useSearchState,
  useSearchConfig,
  useSearchDispatch,
  useSearchLabels,
  interpolateLabel,
  actions,
} from '../context/SearchContext';
import { useTaxonomies } from '../hooks/useTaxonomies';
import { facetsFromDefaults } from '../utils/hashState';
import { useSearchEvents, customOptionValue } from '../hooks/useSearchEvents';
import {
  getDomain,
  getLanguage,
  getContentType,
  FACET_FIELDS,
  directMatchField,
  isFilterVisible,
  parseTypeValue,
} from '../utils/constants';

/**
 * ActiveFilters component.
 * Displays removable chips for active filters.
 */
export function ActiveFilters() {
  const state = useSearchState();
  const config = useSearchConfig();
  const dispatch = useSearchDispatch();
  const labels = useSearchLabels();
  const labelId = useId();
  const emit = useSearchEvents();
  const regionRef = useRef(null);
  const { getLabel: getTaxonomyLabel } = useTaxonomies();

  const {
    facets,
    facetOperators,
    directFacets,
    customFacets: customFacetSelections,
  } = state;
  const {
    showActiveFilters,
    visibleFilters,
    defaultFilters,
    customFacets: customFacetConfigs,
    facetFields,
  } = config;

  const defaultFacets = useMemo(
    () => facetsFromDefaults(defaultFilters),
    [defaultFilters]
  );

  // Build list of chips from active filters
  const chips = useMemo(() => {
    const result = [];

    // Process standard facets
    for (const [key, values] of Object.entries(facets)) {
      if (!values || values.length === 0) continue;

      // Find field config
      const fieldConfig = (facetFields || FACET_FIELDS).find(
        f => f.key === key
      );
      if (!fieldConfig) continue;

      // Skip hidden filters
      if (!isFilterVisible(key, visibleFilters)) continue;

      // Hide a complete baseline group, including repeated configured values.
      // A changed group (defaults plus extras, or a subset) remains removable.
      const direct = directFacets?.[key] && directMatchField(config, key);
      const defaults = new Set(defaultFacets[key] || []);
      if (
        !direct &&
        defaults.size === new Set(values).size &&
        values.every(value => defaults.has(value)) &&
        !(facetOperators[key] === 'AND' && defaults.size > 1)
      )
        continue;

      // Get operator for this facet (OR is default)
      const operator = facetOperators[key] || 'OR';

      // Add chip for each value
      for (let i = 0; i < values.length; i++) {
        const value = values[i];
        const label = getLabelForValue(
          key,
          value,
          fieldConfig.vocabulary,
          getTaxonomyLabel
        );
        result.push({
          key,
          value,
          label: direct ? `${label} (${labels.directOnly})` : label,
          fieldLabel: fieldConfig.label,
          isCustomFacet: false,
          operator,
          // Track position within the facet group for AND connectors
          isFirstInGroup: i === 0,
          isLastInGroup: i === values.length - 1,
          groupSize: values.length,
        });
      }
    }

    // Process custom facets
    if (customFacetSelections && customFacetConfigs) {
      for (const [facetId, selectedIndices] of Object.entries(
        customFacetSelections
      )) {
        if (!selectedIndices || selectedIndices.length === 0) continue;

        const customFacet = customFacetConfigs.find(f => f.id === facetId);
        if (!customFacet || isTabFacet(customFacet)) continue;

        for (const indexStr of selectedIndices) {
          const index = parseInt(indexStr, 10);
          const option = customFacet.options?.[index];
          if (!option) continue;

          result.push({
            key: facetId,
            value: indexStr,
            label: option.label,
            fieldLabel: customFacet.title,
            isCustomFacet: true,
          });
        }
      }
    }

    return result;
  }, [
    facets,
    facetOperators,
    directFacets,
    labels.directOnly,
    config,
    customFacetSelections,
    facetFields,
    visibleFilters,
    defaultFacets,
    customFacetConfigs,
    getTaxonomyLabel,
  ]);

  // Handle chip removal
  const handleRemove = useCallback(
    chip => {
      if (chip.isCustomFacet) {
        dispatch(actions.removeCustomFacet(chip.key));
        // Removing a custom chip clears the whole custom filter.
        const facet = customFacetConfigs.find(f => f.id === chip.key);
        emit(regionRef.current, 'filter-change', {
          kind: 'custom',
          key: chip.key,
          action: 'clear',
          changed: customFacetSelections[chip.key].map(value =>
            customOptionValue(facet, value)
          ),
          values: [],
          operator: null,
        });
      } else {
        dispatch(actions.removeFacet(chip.key, chip.value));
        const values = facets[chip.key].filter(value => value !== chip.value);
        emit(regionRef.current, 'filter-change', {
          kind: 'field',
          key: chip.key,
          action: 'clear',
          changed: [chip.value],
          values,
          operator: values.length
            ? (facetOperators[chip.key] || 'OR').toLowerCase()
            : 'or',
        });
      }
    },
    [
      dispatch,
      emit,
      facets,
      facetOperators,
      customFacetSelections,
      customFacetConfigs,
    ]
  );

  // Handle clear all
  const handleClearAll = useCallback(() => {
    dispatch(actions.clearFacets({ defaultFilters }));
    emit(regionRef.current, 'filter-change', {
      kind: null,
      key: null,
      action: 'clear-all',
      changed: [],
      values: [],
      operator: null,
    });
  }, [dispatch, defaultFilters, emit]);

  // Don't render if disabled or no chips
  if (!showActiveFilters || chips.length === 0) {
    return null;
  }

  return (
    <div
      ref={regionRef}
      className="mg-search__active-filters"
      role="region"
      aria-label={labels.activeFiltersRegion}
    >
      <span className="mg-search__active-filters-label" id={labelId}>
        {labels.filteredBy}
      </span>

      <ul
        className="mg-search__active-filters-list"
        aria-labelledby={labelId}
        role="list"
      >
        {chips.map((chip, index) => (
          <li key={`${chip.key}-${chip.value}-${index}`} role="listitem">
            {/* Show "and" connector between AND-grouped chips (not before first) */}
            {chip.operator === 'AND' &&
              chip.groupSize > 1 &&
              !chip.isFirstInGroup && (
                <span
                  className="mg-search__filter-chip-connector"
                  aria-hidden="true"
                >
                  {labels.andConnector}
                </span>
              )}
            <button
              type="button"
              className="mg-search__filter-chip"
              onClick={() => handleRemove(chip)}
              aria-label={interpolateLabel(labels.removeFilter, {
                field: chip.fieldLabel,
                value: chip.label,
              })}
              data-vf-analytics-label="Search: Remove filter"
            >
              <span className="mg-search__filter-chip-label">{chip.label}</span>
              <span
                className="mg-search__filter-chip-remove"
                aria-hidden="true"
              >
                &times;
              </span>
            </button>
          </li>
        ))}
      </ul>

      {chips.length > 1 && (
        <button
          type="button"
          className="mg-search__clear-all"
          onClick={handleClearAll}
          aria-label={interpolateLabel(labels.clearAllFiltersLabel, {
            count: chips.length,
          })}
          data-vf-analytics-label="Search: Clear all filters"
        >
          {labels.clearAllFilters}
        </button>
      )}

      {/* Screen reader announcement */}
      <span className="mg-u-sr-only" role="status" aria-live="polite">
        {interpolateLabel(
          chips.length !== 1
            ? labels.activeFiltersCountPlural
            : labels.activeFiltersCount,
          { count: chips.length }
        )}
      </span>
    </div>
  );
}

/**
 * Get human-readable label for a facet value.
 * @param {string} key - Facet key
 * @param {string} value - Facet value
 * @param {string} vocabulary - Vocabulary type
 * @param {Function} getTaxonomyLabel - Function to look up taxonomy term labels
 * @returns {string} Human-readable label
 */
function getLabelForValue(key, value, vocabulary, getTaxonomyLabel) {
  // Year is just the numeric value
  if (key === 'year') {
    return String(value);
  }

  // Check vocabulary-specific lookups
  switch (vocabulary) {
    case 'field_domain_access': {
      const domain = getDomain(value);
      return domain?.name || value;
    }
    case 'type': {
      // Use parseTypeValue to handle both content types and namespaced subtypes
      const parsed = parseTypeValue(value);
      // For subtypes, prefix with parent type name for context
      if (parsed.isSubtype && parsed.parentType) {
        const parentInfo = getContentType(parsed.parentType);
        if (parentInfo) {
          return `${parentInfo.name}: ${parsed.label}`;
        }
      }
      return parsed.label;
    }
    case 'languages': {
      const language = getLanguage(value);
      return language?.name || value;
    }
    default:
      // For taxonomy terms (hazards, themes, countries), use taxonomy lookup
      if (getTaxonomyLabel) {
        return getTaxonomyLabel(key, value, vocabulary);
      }
      return value;
  }
}

export default ActiveFilters;
