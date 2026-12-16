/**
 * @file FacetSelect.jsx
 * @description Individual facet dropdown component.
 *
 * Renders a custom select dropdown for a single facet with options from
 * Elasticsearch aggregations and labels from taxonomy data.
 *
 * Uses the lightweight SelectDropdown component instead of Chosen.js,
 * making it work in any environment (Drupal, Storybook, standalone).
 *
 * @module SearchWidget/components/FacetSelect
 */

import React, { memo, useMemo, useCallback, useRef } from 'react';
import {
  useSearchDispatch,
  useSearchConfig,
  useSearchLabels,
  interpolateLabel,
  actions,
} from '../context/SearchContext';

const EMPTY_BUCKETS = [];
import { SelectDropdown } from './SelectDropdown';
import { useSearchEvents, selectionChange } from '../hooks/useSearchEvents';
import {
  ALWAYS_OR_FACETS,
  directMatchField,
  FACET_SEARCH_THRESHOLD,
  parseTypeValue,
  getContentType,
} from '../utils/constants';

/**
 * Maps ES subtype field names to their corresponding allowedTypes key.
 * Used to filter individual subtypes when an editor restricts specific
 * subtype values (e.g. allowedTypes.publicationTypes for PW publications).
 */
const FIELD_TO_SUBTYPE_ALLOWLIST_KEY = {
  field_news_type: 'newsTypes',
  field_publication_type: 'publicationTypes',
};

/**
 * FacetSelect component.
 * Renders a custom dropdown for a facet field.
 *
 * @param {Object} props - Component props
 * @param {Object} props.field - Facet field config { key, label, vocabulary, type }
 * @param {Array} props.buckets - Elasticsearch aggregation buckets
 * @param {Function} props.getLabel - Function to get label for a value
 * @param {string} props.widgetId - Unique widget ID for accessibility
 * @param {Object} props.allowedTypes - Optional type restrictions
 * @param {boolean} props.taxonomiesReady - Whether a complete taxonomy term
 *   list loaded. On facets marked `labelSource: 'taxonomy'`, unselected
 *   values with no label are hidden only once this is true and at least one
 *   value in the facet has a label.
 * @param {Array} props.selectedValues - Selected values of this facet
 * @param {boolean} props.direct - Require direct tags for selected terms.
 * @param {string} props.operator - 'OR' or 'AND' for this facet
 */
function FacetSelectComponent({
  field,
  buckets = EMPTY_BUCKETS,
  getLabel,
  widgetId = 'search',
  allowedTypes = null,
  taxonomiesReady = false,
  selectedValues = EMPTY_BUCKETS,
  operator = 'OR',
  direct = false,
}) {
  const dispatch = useSearchDispatch();
  const config = useSearchConfig();
  const shared = !!config.sharedControls?.id;
  const labels = useSearchLabels();
  const emit = useSearchEvents();
  const fieldsetRef = useRef(null);

  const { key, label, vocabulary, type, labelSource } = field;

  // Hide values the taxonomy can't label (unpublished or deleted terms), but
  // only once a complete term list has loaded, and only when at least one
  // value in this facet resolves. While loading or after an error every value
  // would look unlabelled, and an endpoint that omits this vocabulary (or a
  // langcode filter that drops most of it) would otherwise empty the facet.
  const hideUnlabelled = useMemo(
    () =>
      labelSource === 'taxonomy' &&
      taxonomiesReady &&
      buckets.some(
        bucket =>
          getLabel(key, bucket.key, vocabulary, { fallback: null }) !== null
      ),
    [labelSource, taxonomiesReady, buckets, getLabel, key, vocabulary]
  );
  const isMultiple = type === 'select-multiple';

  // Determine if operator toggle should be shown
  // Only show for multi-select facets with 2+ values that aren't in ALWAYS_OR_FACETS
  const showOperatorToggle =
    isMultiple && selectedValues.length >= 2 && !ALWAYS_OR_FACETS.includes(key);

  const currentOperator = operator;

  /**
   * Handle operator toggle change.
   */
  const handleOperatorChange = useCallback(
    newOperator => {
      dispatch(actions.setFacetOperator(key, newOperator));
      emit(fieldsetRef.current, 'filter-change', {
        kind: 'field',
        key,
        action: 'operator',
        changed: [],
        values: selectedValues,
        operator: newOperator.toLowerCase(),
      });
    },
    [dispatch, key, emit, selectedValues]
  );

  /**
   * Filter and map buckets to options with labels.
   * Ensures selected values are always visible even if not in aggregation results.
   *
   * For the type facet, options may include subtypes with namespaced keys
   * (e.g., "field_news_type:751") that are rendered indented under their parent.
   */
  const options = useMemo(() => {
    const isTypeFacet = key === 'type';

    // Build options from buckets
    const bucketOptions = buckets
      .filter(bucket => {
        // Filter by allowed types if configured
        if (isTypeFacet && allowedTypes) {
          const bucketKey = String(bucket.key);

          // For vocabulary entries (vid:hazard, vid:theme, etc.)
          if (bucket.isVocabulary) {
            if (typeof allowedTypes === 'object' && allowedTypes.vocabularies) {
              // Extract vocabulary ID from the vid: prefix
              const vocabId = bucketKey.startsWith('vid:')
                ? bucketKey.slice(4)
                : bucketKey;
              return allowedTypes.vocabularies.includes(vocabId);
            }
            // No vocabulary restriction configured: show all
            return true;
          }

          // For subtypes: first check parent type is allowed, then check
          // any field-specific subtype allowlist (e.g. publicationTypes, newsTypes).
          if (bucket.isSubtype && bucket.parentType) {
            if (Array.isArray(allowedTypes)) {
              return allowedTypes.includes(bucket.parentType);
            }
            if (typeof allowedTypes === 'object') {
              if (
                allowedTypes.types &&
                !allowedTypes.types.includes(bucket.parentType)
              ) {
                return false;
              }
              const parsed = parseTypeValue(bucketKey);
              const subtypeKey = FIELD_TO_SUBTYPE_ALLOWLIST_KEY[parsed.field];
              if (subtypeKey && allowedTypes[subtypeKey]) {
                return allowedTypes[subtypeKey].includes(parsed.value);
              }
            }
            return true;
          }
          // For parent types, check if type is allowed
          if (Array.isArray(allowedTypes)) {
            return allowedTypes.includes(bucketKey);
          }
          if (typeof allowedTypes === 'object' && allowedTypes.types) {
            return allowedTypes.types.includes(bucketKey);
          }
        }
        return true;
      })
      .map(bucket => {
        const bucketKey = String(bucket.key);
        const isSelected = selectedValues.includes(bucketKey);

        // For type facet, use parseTypeValue for unified label resolution
        let optionLabel;
        let isSubtype = false;
        let parentType = bucket.parentType || null;
        if (isTypeFacet) {
          const parsed = parseTypeValue(bucketKey);
          optionLabel = parsed.label;
          isSubtype = parsed.isSubtype;
          parentType = parsed.parentType || parentType;

          // When subtype is selected, prefix with parent type for context
          // e.g., "Research briefs" → "News: Research briefs"
          if (isSubtype && isSelected && parentType) {
            const parentInfo = getContentType(parentType);
            if (parentInfo) {
              optionLabel = `${parentInfo.name}: ${optionLabel}`;
            }
          }
        } else if (hideUnlabelled && !isSelected) {
          optionLabel = getLabel(key, bucket.key, vocabulary, {
            fallback: null,
          });
          if (optionLabel === null) return null;
        } else {
          // Selected values keep the raw-ID fallback so they can be deselected
          optionLabel = getLabel(key, bucket.key, vocabulary);
        }

        // Skip if label indicates disabled
        if (optionLabel === 'DISABLED') return null;

        return {
          value: bucketKey,
          label: optionLabel,
          count: shared ? undefined : bucket.doc_count,
          isSelected,
          isSubtype: isSubtype || bucket.isSubtype || false,
          parentType,
        };
      })
      .filter(Boolean);

    // Track which values we have from buckets
    const bucketValues = new Set(bucketOptions.map(o => o.value));

    // Add selected values that aren't in buckets (so users can deselect them)
    const missingSelectedOptions = selectedValues
      .filter(v => !bucketValues.has(v))
      .map(value => {
        // For type facet, use parseTypeValue
        let optionLabel;
        let isSubtype = false;
        let parentType = null;
        if (isTypeFacet) {
          const parsed = parseTypeValue(value);
          optionLabel = parsed.label;
          isSubtype = parsed.isSubtype;
          parentType = parsed.parentType;

          // When subtype is selected, prefix with parent type for context
          if (isSubtype && parentType) {
            const parentInfo = getContentType(parentType);
            if (parentInfo) {
              optionLabel = `${parentInfo.name}: ${optionLabel}`;
            }
          }
        } else {
          optionLabel = getLabel(key, value, vocabulary);
        }

        return {
          value,
          label: optionLabel,
          count: shared ? undefined : 0, // Not in current results
          isSelected: true,
          isSubtype,
          parentType,
        };
      });

    // Combine options
    const allOptions = [...bucketOptions, ...missingSelectedOptions];

    // Keep the aggregation's group order, including retained selections that
    // have no bucket in the latest response. Never synthesize a missing parent.
    if (isTypeFacet) {
      const groups = new Map();
      for (const option of allOptions) {
        const groupKey =
          option.isSubtype && option.parentType
            ? option.parentType
            : option.value;
        if (!groups.has(groupKey)) groups.set(groupKey, []);
        groups.get(groupKey).push(option);
      }
      return Array.from(groups.values()).flatMap(group => {
        const parentSelected = group.some(
          option => !option.isSubtype && option.isSelected
        );
        const childSelected = group.some(
          option => option.isSubtype && option.isSelected
        );
        return [
          ...group.filter(option => !option.isSubtype),
          ...group.filter(option => option.isSubtype),
        ].map(option => {
          const inherited =
            option.isSubtype && !option.isSelected && parentSelected;
          const partial =
            !option.isSubtype && !option.isSelected && childSelected;
          return {
            ...option,
            selectionState: inherited
              ? 'inherited'
              : partial
                ? 'partial'
                : undefined,
            description: inherited
              ? labels.typeIncludedThroughParent
              : partial
                ? labels.typeSubtypesSelected
                : undefined,
          };
        });
      });
    }

    // Year: selected first, then newest first
    if (key === 'year') {
      return allOptions.sort((a, b) => {
        if (a.isSelected && !b.isSelected) return -1;
        if (!a.isSelected && b.isSelected) return 1;
        return Number(b.value) - Number(a.value);
      });
    }

    // For other facets, sort selected first, then by count
    return allOptions.sort((a, b) => {
      if (a.isSelected && !b.isSelected) return -1;
      if (!a.isSelected && b.isSelected) return 1;
      return b.count - a.count;
    });
  }, [
    buckets,
    key,
    vocabulary,
    getLabel,
    allowedTypes,
    selectedValues,
    hideUnlabelled,
    shared,
    labels,
  ]);

  /**
   * Handle selection change from SelectDropdown.
   */
  const handleChange = useCallback(
    newValue => {
      if (isMultiple) {
        // newValue is an array for multi-select
        const values = Array.isArray(newValue) ? newValue : [newValue];
        if (values.length === 0) {
          dispatch(actions.removeFacet(key));
        } else {
          dispatch(actions.setFacet(key, values, true));
        }
      } else {
        // newValue is a single value for single-select
        if (newValue === null || newValue === undefined || newValue === '') {
          dispatch(actions.removeFacet(key));
        } else {
          dispatch(actions.setFacet(key, newValue, true));
        }
      }
      const next = isMultiple
        ? [newValue].flat()
        : [newValue].filter(
            value => value !== null && value !== undefined && value !== ''
          );
      const change = selectionChange(selectedValues, next);
      if (change) {
        emit(fieldsetRef.current, 'filter-change', {
          kind: 'field',
          key,
          ...change,
          values: next,
          operator: next.length ? operator.toLowerCase() : 'or',
        });
      }
    },
    [dispatch, key, isMultiple, emit, selectedValues, operator]
  );

  // Don't render if no options
  if (options.length === 0) {
    return null;
  }

  const selectId = `facet-${key}-${widgetId}`;

  return (
    <fieldset
      ref={fieldsetRef}
      className="mg-search__facet"
      data-facet-key={key}
    >
      <legend id={`${selectId}-label`}>{label}</legend>
      <SelectDropdown
        id={selectId}
        label={label}
        placeholder={interpolateLabel(labels.selectPlaceholder, {
          label: label.toLowerCase(),
        })}
        options={options}
        value={isMultiple ? selectedValues : selectedValues[0] || ''}
        onChange={handleChange}
        multiple={isMultiple}
        searchThreshold={FACET_SEARCH_THRESHOLD}
        searchInputPlaceholder={labels.dropdownSearchPlaceholder}
        noOptionsText={labels.dropdownNoOptions}
        analyticsLabel={`Search filter: ${key}`}
      />
      {selectedValues.length > 0 && directMatchField(config, key) && (
        <label className="mg-search__facet-hierarchy">
          <input
            type="checkbox"
            checked={!direct}
            onChange={event => {
              const includeChildren = event.target.checked;
              dispatch(actions.setDirectFacet(key, !includeChildren));
              emit(fieldsetRef.current, 'filter-change', {
                kind: 'field',
                key,
                action: 'hierarchy',
                changed: [],
                values: selectedValues,
                operator: currentOperator.toLowerCase(),
                includeChildren,
              });
            }}
            data-vf-analytics-label={`Search: Include child terms: ${key}`}
          />
          {labels.includeChildTerms}
        </label>
      )}
      {showOperatorToggle && (
        <div className="mg-search__facet-operator">
          <div className="mg-search__facet-operator-row">
            <span className="mg-search__facet-operator-label">
              {labels.matchModeGroupLabel}
            </span>
            <div
              className="mg-search__facet-operator-toggle"
              role="radiogroup"
              aria-label={interpolateLabel(labels.matchModeLabel, { label })}
            >
              <label
                className={`mg-search__facet-operator-option ${
                  currentOperator === 'OR'
                    ? 'mg-search__facet-operator-option--active'
                    : ''
                }`}
                data-vf-analytics-label="Search: Match any"
              >
                <input
                  type="radio"
                  name={`${key}-operator`}
                  value="OR"
                  data-vf-analytics-label="Search: Match any"
                  checked={currentOperator === 'OR'}
                  onChange={() => handleOperatorChange('OR')}
                />
                <span>{labels.matchModeAny}</span>
              </label>
              <label
                className={`mg-search__facet-operator-option ${
                  currentOperator === 'AND'
                    ? 'mg-search__facet-operator-option--active'
                    : ''
                }`}
                data-vf-analytics-label="Search: Match all"
              >
                <input
                  type="radio"
                  name={`${key}-operator`}
                  value="AND"
                  data-vf-analytics-label="Search: Match all"
                  checked={currentOperator === 'AND'}
                  onChange={() => handleOperatorChange('AND')}
                />
                <span>{labels.matchModeAll}</span>
              </label>
            </div>
          </div>
          <p className="mg-search__facet-operator-hint">
            {currentOperator === 'OR'
              ? `Results include any of the ${selectedValues.length} selected`
              : `Results must match all ${selectedValues.length} selected`}
          </p>
        </div>
      )}
    </fieldset>
  );
}

/**
 * Memoised: the selected values and operator arrive as props rather than
 * from the search state, so typing a query or a new results page doesn't
 * re-render every dropdown.
 */
export const FacetSelect = memo(FacetSelectComponent);

export default FacetSelect;
