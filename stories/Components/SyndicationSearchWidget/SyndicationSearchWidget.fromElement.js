import { languageFromElement, labelsFromElement } from '../../../src/i18n';
/**
 * Extract SyndicationSearchWidget config from a DOM container.
 *
 * SyndicationSearchWidget is a complex-tier component: most config values
 * have sensible defaults, so only attributes explicitly set on the container
 * are included.
 */
export default function syndicationSearchWidgetFromElement(container) {
  const { dataset } = container;
  const config = {};

  // Simple string/number props
  // `data-search-endpoint` is the consumer-facing half of the widget's trust
  // boundary: ResultItem renders the response HTML unescaped so Elasticsearch
  // highlight markup survives, so whatever this attribute points at is trusted
  // to return safe HTML. See the note at the top of components/ResultItem.jsx.
  if (dataset.searchEndpoint) config.searchEndpoint = dataset.searchEndpoint;
  if (dataset.taxonomyEndpoint)
    config.taxonomyEndpoint = dataset.taxonomyEndpoint;
  if (dataset.resultsPerPage)
    config.resultsPerPage = parseInt(dataset.resultsPerPage, 10);
  if (dataset.debounceDelay)
    config.debounceDelay = parseInt(dataset.debounceDelay, 10);
  if (dataset.minSearchLength)
    config.minSearchLength = parseInt(dataset.minSearchLength, 10);
  if (dataset.defaultQuery) config.defaultQuery = dataset.defaultQuery;
  if (dataset.defaultSort) config.defaultSort = dataset.defaultSort;
  if (dataset.yearField) config.yearField = dataset.yearField;
  if (dataset.displayMode) config.displayMode = dataset.displayMode;
  if (dataset.gridColumns)
    config.gridColumns = parseInt(dataset.gridColumns, 10);
  if (dataset.queryAppend) config.queryAppend = dataset.queryAppend;
  if (dataset.facetsTarget) config.facetsTarget = dataset.facetsTarget;
  if (dataset.searchTarget) config.searchTarget = dataset.searchTarget;
  if (dataset.analyticsRegionPrefix)
    config.analyticsRegionPrefix = dataset.analyticsRegionPrefix;

  if (dataset.showExport !== undefined)
    config.showExport = dataset.showExport === 'true';
  if (dataset.exportDefaultCount !== undefined)
    config.exportDefaultCount = Number(dataset.exportDefaultCount);
  if (dataset.exportContactUrl)
    config.exportContactUrl = dataset.exportContactUrl;
  if (dataset.exportEndpoint) config.exportEndpoint = dataset.exportEndpoint;
  if (dataset.exportFields !== undefined) {
    try {
      const fields = JSON.parse(dataset.exportFields);
      config.exportFields = Array.isArray(fields) ? fields : [];
    } catch {
      config.exportFields = [];
    }
  }

  // Boolean props (only set if explicitly present)
  if (dataset.showSort !== undefined)
    config.showSort = dataset.showSort !== 'false';
  if (dataset.showSearchBox !== undefined)
    config.showSearchBox = dataset.showSearchBox !== 'false';
  if (dataset.showResultsCount !== undefined)
    config.showResultsCount = dataset.showResultsCount !== 'false';
  if (dataset.showFacets !== undefined)
    config.showFacets = dataset.showFacets !== 'false';
  // New union prop for facets layout: 'false' | 'sidebar' | 'horizontal'.
  // Drupal data attributes always arrive as strings, so the literal string
  // 'false' is mapped to the boolean false; other values pass through and
  // are validated by the resolver in utils/constants.js.
  if (dataset.facets !== undefined) {
    config.facets = dataset.facets === 'false' ? false : dataset.facets;
  }
  if (dataset.showActiveFilters !== undefined)
    config.showActiveFilters = dataset.showActiveFilters !== 'false';
  if (dataset.showPager !== undefined)
    config.showPager = dataset.showPager !== 'false';
  if (dataset.showSearchMetrics !== undefined)
    config.showSearchMetrics = dataset.showSearchMetrics === 'true';
  if (dataset.showSearchTimer !== undefined)
    config.showSearchTimer = dataset.showSearchTimer === 'true';
  // enableHashSync supports a tri-state: boolean true/false, or the string
  // 'auto' (default), which lets the Drupal wrapper auto-disable hash sync
  // when more than one widget is mounted on the same page. Collapsing to a
  // bool would lose that signal, so preserve 'auto' as the literal string.
  // The useHashSync hook recognises both boolean true and the string 'true',
  // so non-'auto' values can safely collapse to booleans.
  if (dataset.enableHashSync !== undefined) {
    if (dataset.enableHashSync === 'auto') {
      config.enableHashSync = 'auto';
    } else {
      config.enableHashSync = dataset.enableHashSync !== 'false';
    }
  }
  if (dataset.requireImage !== undefined)
    config.requireImage = dataset.requireImage === 'true';

  if (dataset.sharedControls) {
    try {
      const shared = JSON.parse(dataset.sharedControls);
      if (shared && typeof shared.id === 'string' && shared.id.trim())
        config.sharedControls = shared;
    } catch {
      /* ignore malformed JSON */
    }
  }

  // JSON-encoded complex props
  for (const key of ['visibleFilters', 'directMatchFields']) {
    if (!dataset[key]) continue;
    try {
      const fields = JSON.parse(dataset[key]);
      if (fields && typeof fields === 'object' && !Array.isArray(fields)) {
        config[key] = fields;
      }
    } catch {
      /* ignore malformed JSON */
    }
  }
  if (dataset.defaultFilters) {
    try {
      config.defaultFilters = JSON.parse(dataset.defaultFilters);
    } catch {
      /* ignore malformed JSON */
    }
  }
  if (dataset.allowedTypes) {
    try {
      config.allowedTypes = JSON.parse(dataset.allowedTypes);
    } catch {
      /* ignore malformed JSON */
    }
  }
  if (dataset.interestingnessTiers) {
    try {
      config.interestingnessTiers = JSON.parse(dataset.interestingnessTiers);
    } catch {
      /* ignore malformed JSON */
    }
  }
  if (dataset.longevityTiers) {
    try {
      config.longevityTiers = JSON.parse(dataset.longevityTiers);
    } catch {
      /* ignore malformed JSON */
    }
  }
  if (dataset.customFilters) {
    try {
      config.customFilters = JSON.parse(dataset.customFilters);
    } catch {
      /* ignore malformed JSON */
    }
  }
  if (dataset.customFacets) {
    try {
      config.customFacets = JSON.parse(dataset.customFacets);
    } catch {
      /* ignore malformed JSON */
    }
  }
  if (dataset.visibleTeaserFields) {
    try {
      config.visibleTeaserFields = JSON.parse(dataset.visibleTeaserFields);
    } catch {
      /* ignore malformed JSON */
    }
  }

  // Server-rendered results to keep on screen until the first client results
  // commit. Captured now, before React's first commit empties the container.
  const ssrResults = container.querySelector('[data-mg-search-ssr]');
  if (ssrResults) config.ssrResults = ssrResults;

  const labels = labelsFromElement(container);

  return {
    config,
    ...(labels ? { labels } : {}),
    ...languageFromElement(container),
  };
}
