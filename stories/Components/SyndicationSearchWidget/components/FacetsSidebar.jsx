import { isTabFacet } from '../utils/customFacetTabs';
/**
 * @file FacetsSidebar.jsx
 * @description Facets sidebar component with sort options and filters.
 *
 * Renders the right sidebar containing:
 * - Sort options (relevance, newest, oldest)
 * - Facet dropdowns for filtering (type, country, hazard, theme, etc.)
 * - Custom facets defined in configuration
 *
 * @module SearchWidget/components/FacetsSidebar
 */

import React, { useMemo } from 'react';
import {
  useSearchState,
  useSearchConfig,
  useSearchLabels,
} from '../context/SearchContext';
import { useTaxonomies } from '../hooks/useTaxonomies';
import {
  FACET_FIELDS,
  CONTENT_SUBTYPES,
  isFilterVisible,
} from '../utils/constants';
import { getMergedTypeBuckets } from '../utils/facetUtils';
import SortOptions from './SortOptions';
import FacetSelect from './FacetSelect';
import CustomFacetSelect from './CustomFacetSelect';

/**
 * FacetsSidebar component.
 * Container for sort options and all facet filters.
 *
 * @param {Object} props - Component props
 * @param {string} props.widgetId - Unique widget ID for accessibility
 */
// Shared empty list, so memoised facets see an unchanged prop.
const NO_VALUES = [];

export function FacetsSidebar({ widgetId = 'search' }) {
  const config = useSearchConfig();
  const {
    aggregations: localAggregations,
    sharedAggregations,
    facets,
    facetOperators,
    directFacets,
  } = useSearchState();
  const aggregations = sharedAggregations || localAggregations;
  const labels = useSearchLabels();
  const {
    getLabel,
    isLoading: taxonomiesLoading,
    taxonomiesReady,
  } = useTaxonomies();

  const {
    visibleFilters,
    allowedTypes,
    customFacets = [],
    facetFields,
  } = config;

  // Use config facet fields or default
  const fields = facetFields || FACET_FIELDS;

  // Merge content types, subtypes, and taxonomy vocabularies for the Type dropdown
  const mergedTypeBuckets = useMemo(
    () => getMergedTypeBuckets(aggregations),
    [aggregations]
  );

  // Build set of subtype field names to skip (they're merged into type)
  const subtypeFields = useMemo(() => {
    return new Set(
      Object.values(CONTENT_SUBTYPES).flatMap(config => {
        const configs = Array.isArray(config) ? config : [config];
        return configs.map(c => c.field);
      })
    );
  }, []);

  /**
   * Render standard facets.
   */
  const renderFacets = useMemo(() => {
    return fields
      .filter(field => {
        // Skip hidden filters
        if (!isFilterVisible(field.key, visibleFilters)) {
          return false;
        }
        // Skip subtype fields - they're merged into type dropdown
        if (subtypeFields.has(field.key)) {
          return false;
        }
        return true;
      })
      .map(field => {
        // Special handling for merged type/news_type
        if (field.key === 'type') {
          return (
            <FacetSelect
              key={field.key}
              field={field}
              buckets={mergedTypeBuckets}
              getLabel={getLabel}
              widgetId={widgetId}
              allowedTypes={allowedTypes}
              taxonomiesReady={taxonomiesReady}
              selectedValues={facets[field.key] || NO_VALUES}
              operator={facetOperators[field.key] || 'OR'}
            />
          );
        }

        // Standard facet
        const buckets = aggregations?.[field.key]?.buckets || NO_VALUES;
        return (
          <FacetSelect
            key={field.key}
            field={field}
            buckets={buckets}
            getLabel={getLabel}
            widgetId={widgetId}
            allowedTypes={allowedTypes}
            taxonomiesReady={taxonomiesReady}
            selectedValues={facets[field.key] || NO_VALUES}
            operator={facetOperators[field.key] || 'OR'}
            direct={directFacets?.[field.key]}
          />
        );
      });
  }, [
    fields,
    aggregations,
    facets,
    facetOperators,
    directFacets,
    visibleFilters,
    allowedTypes,
    subtypeFields,
    mergedTypeBuckets,
    getLabel,
    taxonomiesReady,
    widgetId,
  ]);

  /**
   * Render custom facets (editor-defined dropdowns).
   */
  const renderCustomFacets = useMemo(() => {
    if (!customFacets || customFacets.length === 0) {
      return null;
    }

    // Sort by weight
    const sorted = customFacets
      .filter(facet => !isTabFacet(facet))
      .toSorted((a, b) => (a.weight || 50) - (b.weight || 50));

    return sorted.map(facet => (
      <CustomFacetSelect key={facet.id} facet={facet} widgetId={widgetId} />
    ));
  }, [customFacets, widgetId]);

  return (
    <div className="mg-search__facets" data-mg-search-facets>
      {/* Sort options */}
      {!config.sharedControls?.id && <SortOptions widgetId={widgetId} />}

      {/* Loading indicator for taxonomies */}
      {taxonomiesLoading && (
        <div className="mg-search__facets-loading" aria-live="polite">
          {labels.loadingFilters}
        </div>
      )}

      {/* Facet containers */}
      <div className="mg-search__facet-containers">
        {/* Custom facets (rendered first based on weight) */}
        {renderCustomFacets}

        {/* Standard facets */}
        {renderFacets}
      </div>
    </div>
  );
}

export default FacetsSidebar;
