import { DEFAULT_LABELS, getSyndicationSearchWidgetLabels } from '../_labels';
export { DEFAULT_LABELS } from '../_labels';
/**
 * @file SearchContext.jsx
 * @description React Context and reducer for SearchWidget state management.
 *
 * Provides centralized state management using useReducer with React 19 patterns.
 * Separates configuration (static) from state (dynamic).
 *
 * @module SearchWidget/context/SearchContext
 */

import React, {
  createContext,
  use,
  useReducer,
  useMemo,
  useState,
  useRef,
  useLayoutEffect,
  useEffect,
  useCallback,
  useSyncExternalStore,
} from 'react';
import {
  withSharedControls,
  getSharedStore,
  sharedKeys,
} from './sharedControls';

/**
 * Resolve a label value and substitute `{key}` tokens.
 *
 * `template` may be:
 *   - A plain string with optional `{key}` tokens — tokens are substituted from `vars`.
 *   - A function `(vars) => string` — called with `vars` and expected to return a
 *     fully resolved string. Use this for languages with complex plural rules (Russian,
 *     Arabic, etc.) where two static keys are not enough.
 *
 * @param {string|Function} template
 * @param {Object} [vars={}]
 * @returns {string}
 *
 * @example — static string
 *   interpolateLabel('{count} results found', { count: 5 }) // '5 results found'
 *
 * @example — function for Russian plurals
 *   interpolateLabel(
 *     ({ count }) => {
 *       const form = new Intl.PluralRules('ru').select(count);
 *       const forms = { one: 'результат', few: 'результата', other: 'результатов' };
 *       return `Найдено ${count} ${forms[form] ?? forms.other}`;
 *     },
 *     { count: 3 }
 *   ) // 'Найдено 3 результата'
 */
export function interpolateLabel(template, vars = {}) {
  if (typeof template === 'function') {
    return String(template(vars));
  }
  return String(template).replace(/\{(\w+)\}/g, (_, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? vars[key] : `{${key}}`
  );
}
import { DEFAULT_CONFIG, EVENT_SORT_VALUES } from '../utils/constants';
import { facetsFromDefaults } from '../utils/hashState';
import {
  isTabFacet,
  tabSelections,
  tabOptionValue,
} from '../utils/customFacetTabs';

/**
 * Normalise aggregations from Elasticsearch. The year facet comes from a
 * `date_histogram` whose bucket keys are epoch milliseconds; the facet UI and
 * the URL hash use the year itself, which the histogram's `yyyy` format puts
 * in `key_as_string`.
 *
 * @param {Object|undefined} aggregations
 * @returns {Object|null}
 */
export function normaliseAggregations(aggregations) {
  if (!aggregations) return null;
  const year = aggregations.year;
  if (!year?.buckets?.some(bucket => bucket.key_as_string !== undefined)) {
    return aggregations;
  }
  return {
    ...aggregations,
    year: {
      ...year,
      buckets: year.buckets.map(bucket =>
        bucket.key_as_string !== undefined
          ? { ...bucket, key: bucket.key_as_string }
          : bucket
      ),
    },
  };
}

/**
 * Initial state for the search widget.
 * @type {Object}
 */
const initialState = {
  // Search query
  query: '',

  // Whether the last query change came from typing (and so is debounced)
  queryIsTyped: false,

  // defaultQuery applied by the last INITIALIZE. A query still equal to it
  // hasn't been changed by the reader, so a new defaultQuery replaces it.
  appliedDefaultQuery: '',

  // Preserve a grouped display's reader sort unless its configured order changes.
  appliedDefaultSort: null,

  // Active facet filters: { [key]: [values] }
  facets: {},

  // Operator per facet: 'OR' (default) or 'AND'
  facetOperators: {},

  // Selected taxonomy facets restricted to directly assigned terms.
  directFacets: {},

  // Custom facet selections: { [facetId]: [selectedOptionIndices] }
  customFacets: {},
  tabFacetConfigs: [],

  // Sort order: one of SORT_VALUES in utils/constants.js
  sortBy: 'relevance',

  // Once offered, event sorts remain available for this widget session,
  // including when the controls remount in another layout.
  hasEventSorts: false,

  // Pagination (future use)
  page: 1,

  // Search results from Elasticsearch
  results: null,

  // Incremented on each new result set
  resultsVersion: 0,

  // Aggregations from Elasticsearch (for facet counts)
  aggregations: null,

  // Total result count and Elasticsearch relation ('eq' = exact, 'gte' = capped)
  totalResults: 0,
  totalResultsRelation: 'eq',

  // Loading state
  isLoading: false,

  // Error state
  error: null,

  // Search timing (ms)
  searchTime: null,

  // Widget initialized flag
  isInitialized: false,
};

/**
 * Action types for the reducer.
 * @enum {string}
 */
export const ActionTypes = {
  SET_QUERY: 'SET_QUERY',
  SET_FACET: 'SET_FACET',
  REMOVE_FACET: 'REMOVE_FACET',
  CLEAR_FACETS: 'CLEAR_FACETS',
  SET_FACET_OPERATOR: 'SET_FACET_OPERATOR',
  SET_DIRECT_FACET: 'SET_DIRECT_FACET',
  SET_CUSTOM_FACET: 'SET_CUSTOM_FACET',
  REMOVE_CUSTOM_FACET: 'REMOVE_CUSTOM_FACET',
  SET_SORT: 'SET_SORT',
  SET_PAGE: 'SET_PAGE',
  SET_RESULTS: 'SET_RESULTS',
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  INITIALIZE: 'INITIALIZE',
  CONFIGURE_TAB_FACETS: 'CONFIGURE_TAB_FACETS',
  RESTORE_STATE: 'RESTORE_STATE',
  RESET: 'RESET',
};

/**
 * Reducer function for search state.
 * @param {Object} state - Current state
 * @param {Object} action - Action to perform
 * @returns {Object} New state
 */
function searchReducer(state, action) {
  switch (action.type) {
    case 'SHARED_PAGE_RESET':
      return state.page === 1 ? state : { ...state, page: 1 };
    case ActionTypes.SET_QUERY:
      // Same query: keep the page. The input re-syncing a query restored from
      // the URL must not reset a restored page to 1.
      if (action.payload === state.query) return state;
      return {
        ...state,
        query: action.payload,
        // Typing is debounced; a submitted, cleared or URL-driven query is
        // searched at once.
        queryIsTyped: !action.immediate,
        page: 1, // Reset to first page on new query
      };

    case ActionTypes.SET_FACET: {
      const { key, value, replace = true } = action.payload;
      const currentValues = state.facets[key] || [];
      const valueArray = Array.isArray(value) ? value : [value];

      let newValues;
      if (replace) {
        newValues = valueArray;
      } else {
        // Add to existing values (for multi-select)
        newValues = [...new Set([...currentValues, ...valueArray])];
      }

      return {
        ...state,
        facets: {
          ...state.facets,
          [key]: newValues,
        },
        page: 1,
      };
    }

    case ActionTypes.REMOVE_FACET: {
      const { key, value } = action.payload;

      const newValues =
        value === undefined
          ? []
          : (state.facets[key] || []).filter(v => v !== value);
      if (newValues.length === 0) {
        const { [key]: removedDirect, ...directFacets } = state.directFacets;
        const { [key]: removed, ...remainingFacets } = state.facets;
        const { [key]: removedOp, ...remainingOperators } =
          state.facetOperators;
        return {
          ...state,
          facets: remainingFacets,
          facetOperators: remainingOperators,
          directFacets,
          page: 1,
        };
      }

      return {
        ...state,
        facets: {
          ...state.facets,
          [key]: newValues,
        },
        page: 1,
      };
    }

    case ActionTypes.CLEAR_FACETS:
      return {
        ...state,
        facets: facetsFromDefaults(action.payload?.defaultFilters),
        facetOperators: {},
        directFacets: {},
        customFacets: tabSelections(state.tabFacetConfigs, state.customFacets),
        page: 1,
      };

    case ActionTypes.SET_DIRECT_FACET: {
      const { key, direct } = action.payload;
      return {
        ...state,
        directFacets: { ...state.directFacets, [key]: direct },
        page: 1,
      };
    }

    case ActionTypes.SET_FACET_OPERATOR: {
      const { key, operator } = action.payload;
      return {
        ...state,
        facetOperators: {
          ...state.facetOperators,
          [key]: operator,
        },
        page: 1,
      };
    }

    case ActionTypes.CONFIGURE_TAB_FACETS: {
      const { configs = [], initialSelections = null } = action.payload;
      const previousConfigs = state.tabFacetConfigs;
      const nextConfigs = (configs || []).filter(isTabFacet);
      const previous = tabSelections(previousConfigs, state.customFacets);
      const defaults = tabSelections(previousConfigs);
      const retained = {};
      for (const facet of previousConfigs) {
        const index = previous[facet.id][0];
        if (index === defaults[facet.id][0]) continue;
        const option = facet.options[Number(index)];
        const value = tabOptionValue(facet, Number(index));
        const next = nextConfigs.find(candidate => candidate.id === facet.id);
        const nextIndex = next?.options.findIndex((candidate, index) =>
          value
            ? tabOptionValue(next, index) === value
            : candidate.query === option.query
        );
        if (nextIndex >= 0) retained[facet.id] = [String(nextIndex)];
      }
      const selected = tabSelections(
        nextConfigs,
        initialSelections ?? retained
      );
      const scope = (facets, selections) =>
        facets.map(facet => [
          facet.id,
          facet.options[Number(selections[facet.id][0])].query,
        ]);
      const scopeChanged =
        JSON.stringify(scope(previousConfigs, previous)) !==
        JSON.stringify(scope(nextConfigs, selected));
      return {
        ...state,
        tabFacetConfigs: nextConfigs,
        configuredCustomFacets: configs,
        customFacets: {
          ...Object.fromEntries(
            Object.entries(state.customFacets).filter(
              ([id]) => !previousConfigs.some(facet => facet.id === id)
            )
          ),
          ...selected,
        },
        page: state.isInitialized && scopeChanged ? 1 : state.page,
      };
    }

    case ActionTypes.SET_CUSTOM_FACET: {
      const { facetId, value } = action.payload;
      const valueArray = Array.isArray(value) ? value : [value];
      const selected = { ...state.customFacets, [facetId]: valueArray };

      return {
        ...state,
        customFacets: {
          ...selected,
          ...tabSelections(state.tabFacetConfigs, selected),
        },
        page: 1,
      };
    }

    case ActionTypes.REMOVE_CUSTOM_FACET: {
      const { facetId } = action.payload;
      if (state.tabFacetConfigs.some(facet => facet.id === facetId))
        return state;
      const { [facetId]: removed, ...remainingCustomFacets } =
        state.customFacets;

      return {
        ...state,
        customFacets: remainingCustomFacets,
        page: 1,
      };
    }

    case ActionTypes.SET_SORT:
      return {
        ...state,
        sortBy: action.payload,
        hasEventSorts:
          state.hasEventSorts || EVENT_SORT_VALUES.includes(action.payload),
        page: 1,
      };

    case ActionTypes.SET_PAGE:
      return {
        ...state,
        page: action.payload,
      };

    case ActionTypes.SET_RESULTS:
      return {
        ...state,
        results: action.payload.hits?.hits || [],
        // Bumped per result set, so the list can animate in a new set.
        resultsVersion: state.resultsVersion + 1,
        aggregations: action.keepAggregations
          ? state.aggregations
          : normaliseAggregations(action.payload.aggregations),
        totalResults: action.payload.hits?.total?.value || 0,
        totalResultsRelation: action.payload.hits?.total?.relation || 'eq',
        searchTime: action.payload.took || null,
        isLoading: false,
        error: null,
      };

    case ActionTypes.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
        error: action.payload ? null : state.error,
      };

    case ActionTypes.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };

    case ActionTypes.INITIALIZE: {
      const {
        defaultFilters = [],
        defaultQuery = '',
        initialQuery = null,
        defaultSort = 'relevance',
        preserveSort = false,
        // State read from the URL hash; takes precedence over the defaults.
        // initialFacets replaces defaultFilters entirely when present.
        initialFacets = null,
        initialFacetOperators = null,
        initialSort = null,
      } = action.payload;

      // Keep a query the reader typed or that came from the URL hash. A
      // query that is still the previous defaultQuery was never changed, so
      // a new defaultQuery (e.g. edited in a block editor preview) replaces
      // it, including when the new default is empty.
      const keepQuery =
        state.query !== '' && state.query !== state.appliedDefaultQuery;

      const nextDefaultQuery = defaultQuery || '';
      const query =
        !state.isInitialized && initialQuery !== null
          ? initialQuery
          : keepQuery
            ? state.query
            : nextDefaultQuery;

      return {
        ...state,
        query,
        appliedDefaultQuery: nextDefaultQuery,
        appliedDefaultSort: defaultSort,
        // A re-initialise that swaps the query starts again from page 1. The
        // first INITIALIZE keeps a page restored from the URL hash.
        page: state.isInitialized && query !== state.query ? 1 : state.page,
        sortBy:
          preserveSort &&
          state.isInitialized &&
          state.appliedDefaultSort === defaultSort &&
          !initialSort
            ? state.sortBy
            : initialSort || defaultSort,
        hasEventSorts:
          state.hasEventSorts ||
          EVENT_SORT_VALUES.includes(defaultSort) ||
          EVENT_SORT_VALUES.includes(initialSort),
        facets: initialFacets || facetsFromDefaults(defaultFilters),
        directFacets: action.payload.directFacets || {},
        facetOperators: initialFacets
          ? initialFacetOperators || {}
          : state.facetOperators,
        queryIsTyped: false,
        isInitialized: true,
      };
    }

    case ActionTypes.RESTORE_STATE: {
      // Replace the URL-backed part of the state in one step (browser
      // back/forward). Missing fields fall back to their initial values.
      const {
        query = '',
        page = 1,
        sortBy = 'relevance',
        facets = {},
        facetOperators = {},
        customFacets = null,
      } = action.payload;
      return {
        ...state,
        query,
        page,
        sortBy,
        hasEventSorts:
          state.hasEventSorts || EVENT_SORT_VALUES.includes(sortBy),
        facets,
        facetOperators,
        directFacets: action.payload.directFacets || {},
        customFacets: {
          ...state.customFacets,
          ...tabSelections(state.tabFacetConfigs, customFacets || {}),
        },
        // Back/forward: search at once.
        queryIsTyped: false,
      };
    }

    case ActionTypes.RESET:
      return {
        ...initialState,
        tabFacetConfigs: state.tabFacetConfigs,
        customFacets: tabSelections(state.tabFacetConfigs),
        hasEventSorts: state.hasEventSorts,
        isInitialized: true,
      };

    default:
      return state;
  }
}

/**
 * Context for search configuration (static).
 */
const SearchConfigContext = createContext(null);

/**
 * Context for resolved UI labels (English defaults, selected catalogue, overrides).
 */
const SearchLabelsContext = createContext(DEFAULT_LABELS);

/**
 * Context for search state (dynamic).
 */
const SearchStateContext = createContext(null);

/**
 * Context for search dispatch (actions).
 */
const SearchDispatchContext = createContext(null);

/**
 * SearchProvider component.
 * Provides search context to child components.
 *
 * @param {Object} props - Component props
 * @param {Object} props.config - Search widget configuration
 * @param {React.ReactNode} props.children - Child components
 */
export function SearchProvider({
  config: userConfig,
  labels: userLabels,
  lang,
  children,
  rootRef,
}) {
  // Merge user config with defaults.
  const mergedConfig = useMemo(
    () =>
      withSharedControls({
        ...DEFAULT_CONFIG,
        ...userConfig,
      }),
    [userConfig]
  );
  // Group configuration derives a new defaults array. Only changed values
  // should reinitialize filters/sort; editing a local scope must not do so.
  const groupedDefaultsKey = mergedConfig.sharedControls?.id
    ? JSON.stringify(mergedConfig.defaultFilters)
    : null;
  const groupedDefaults = useMemo(
    () => (groupedDefaultsKey === null ? null : JSON.parse(groupedDefaultsKey)),
    [groupedDefaultsKey]
  );
  const config = useMemo(
    () =>
      groupedDefaults === null
        ? mergedConfig
        : { ...mergedConfig, defaultFilters: groupedDefaults },
    [mergedConfig, groupedDefaults]
  );

  // Merge user labels with defaults
  const labels = useMemo(
    () => getSyndicationSearchWidgetLabels(lang, userLabels),
    [lang, userLabels]
  );

  // Initialize reducer with config-based initial state
  const [state, dispatch] = useReducer(searchReducer, initialState);
  // Reconcile before children read config and state together. An effect would
  // briefly pair new option positions with old selections, issuing a stale
  // request and writing the wrong scope to browser history.
  if (state.configuredCustomFacets !== config.customFacets) {
    dispatch(actions.configureTabFacets(config.customFacets));
  }

  const [ownerDocument, setOwnerDocument] = useState(null);
  useLayoutEffect(() => {
    if (config.sharedControls?.id)
      setOwnerDocument(
        rootRef?.current?.ownerDocument || globalThis.document || null
      );
  }, [config.sharedControls?.id, rootRef]);
  const store = useMemo(
    () => getSharedStore(ownerDocument, config),
    [ownerDocument, config]
  );
  const shared = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  );
  const member = useRef(Symbol('search member'));
  // Revision numbers belong to a store; another group may have the same number.
  const seenSharedState = useRef({ store, revision: shared?.revision });
  useLayoutEffect(() => {
    store.configure?.(config);
  }, [store, config]);
  useLayoutEffect(() => {
    if (
      seenSharedState.current.store === store &&
      seenSharedState.current.revision === shared?.revision
    )
      return;
    seenSharedState.current = { store, revision: shared?.revision };
    if (shared) dispatch({ type: 'SHARED_PAGE_RESET' });
  }, [shared, store]);
  useEffect(() => {
    store.report?.(member.current, state.error ? null : state.aggregations);
  }, [store, state.aggregations, state.error]);
  useEffect(() => {
    const id = member.current;
    return () => store.remove?.(id);
  }, [store]);

  // Joining a group must not look like a new input dispatcher: replaying a
  // late widget's empty input would overwrite the existing group's query.
  const storeRef = useRef(store);
  storeRef.current = store;
  const dispatchAction = useCallback(action => {
    const handled = storeRef.current.dispatch?.(action);
    if (!handled || action.type === ActionTypes.CLEAR_FACETS) dispatch(action);
  }, []);

  const stateValue = useMemo(() => {
    if (!shared) return state;
    const keys = sharedKeys(config);
    const privateValues = values =>
      Object.fromEntries(
        Object.entries(values).filter(([key]) => !keys.has(key))
      );
    const localTabs = Object.fromEntries(
      Object.entries(state.customFacets).filter(([id]) =>
        state.tabFacetConfigs.some(facet => facet.id === id)
      )
    );
    return {
      ...state,
      query: shared.query,
      queryIsTyped: shared.queryIsTyped,
      facets: { ...privateValues(state.facets), ...shared.facets },
      directFacets: shared.directFacets,
      facetOperators: {
        ...privateValues(state.facetOperators),
        ...shared.facetOperators,
      },
      customFacets: { ...shared.customFacets, ...localTabs },
      page:
        seenSharedState.current.store === store &&
        seenSharedState.current.revision === shared.revision
          ? state.page
          : 1,
      sharedAggregations: shared.aggregations,
    };
  }, [state, shared, config, store]);

  return (
    <SearchConfigContext.Provider value={config}>
      <SearchLabelsContext.Provider value={labels}>
        <SearchStateContext.Provider value={stateValue}>
          <SearchDispatchContext.Provider value={dispatchAction}>
            {children}
          </SearchDispatchContext.Provider>
        </SearchStateContext.Provider>
      </SearchLabelsContext.Provider>
    </SearchConfigContext.Provider>
  );
}

/**
 * Hook to access search configuration.
 * @returns {Object} Search configuration
 * @throws {Error} If used outside SearchProvider
 */
export function useSearchConfig() {
  const config = use(SearchConfigContext);
  if (config === null) {
    throw new Error('useSearchConfig must be used within a SearchProvider');
  }
  return config;
}

/**
 * Hook to access search configuration when a SearchProvider may be absent.
 * Returns null outside a provider instead of throwing, for hooks that are
 * exported for standalone use (e.g. useTaxonomies).
 * @returns {Object|null} Configuration object, or null
 */
export function useOptionalSearchConfig() {
  return use(SearchConfigContext);
}

/**
 * Hook to access resolved UI labels.
 * @returns {Object} Labels object
 */
export function useSearchLabels() {
  return use(SearchLabelsContext);
}

/**
 * Hook to access search state.
 * @returns {Object} Search state
 * @throws {Error} If used outside SearchProvider
 */
export function useSearchState() {
  const state = use(SearchStateContext);
  if (state === null) {
    throw new Error('useSearchState must be used within a SearchProvider');
  }
  return state;
}

/**
 * Hook to access search dispatch.
 * @returns {Function} Dispatch function
 * @throws {Error} If used outside SearchProvider
 */
export function useSearchDispatch() {
  const dispatch = use(SearchDispatchContext);
  if (dispatch === null) {
    throw new Error('useSearchDispatch must be used within a SearchProvider');
  }
  return dispatch;
}

/**
 * Hook combining state and dispatch for convenience.
 * @returns {[Object, Function]} [state, dispatch]
 */
export function useSearch() {
  return [useSearchState(), useSearchDispatch()];
}

/**
 * Action creators for common operations.
 */
export const actions = {
  configureTabFacets: (configs, initialSelections = null) => ({
    type: ActionTypes.CONFIGURE_TAB_FACETS,
    payload: { configs, initialSelections },
  }),

  /**
   * @param {string} query
   * @param {Object} [options]
   * @param {boolean} [options.immediate] - Search at once rather than after
   *   the typing debounce (submit, clear, URL).
   */
  setQuery: (query, { immediate = false } = {}) => ({
    type: ActionTypes.SET_QUERY,
    payload: query,
    immediate,
  }),

  setFacet: (key, value, replace = true) =>
    replace && Array.isArray(value) && !value.length
      ? actions.removeFacet(key)
      : { type: ActionTypes.SET_FACET, payload: { key, value, replace } },

  removeFacet: (key, value) => ({
    type: ActionTypes.REMOVE_FACET,
    payload: { key, value },
  }),

  clearFacets: options => ({
    type: ActionTypes.CLEAR_FACETS,
    ...(options ? { payload: options } : {}),
  }),

  setDirectFacet: (key, direct) => ({
    type: ActionTypes.SET_DIRECT_FACET,
    payload: { key, direct },
  }),

  setFacetOperator: (key, operator) => ({
    type: ActionTypes.SET_FACET_OPERATOR,
    payload: { key, operator },
  }),

  setCustomFacet: (facetId, value) => ({
    type: ActionTypes.SET_CUSTOM_FACET,
    payload: { facetId, value },
  }),

  removeCustomFacet: facetId => ({
    type: ActionTypes.REMOVE_CUSTOM_FACET,
    payload: { facetId },
  }),

  setSort: sortBy => ({
    type: ActionTypes.SET_SORT,
    payload: sortBy,
  }),

  setPage: page => ({
    type: ActionTypes.SET_PAGE,
    payload: page,
  }),

  /**
   * @param {Object} results - Elasticsearch response
   * @param {Object} [options]
   * @param {boolean} [options.keepAggregations] - Keep the current
   *   aggregations: the request skipped them because only the page changed.
   */
  setResults: (results, { keepAggregations = false } = {}) => ({
    type: ActionTypes.SET_RESULTS,
    payload: results,
    keepAggregations,
  }),

  setLoading: isLoading => ({
    type: ActionTypes.SET_LOADING,
    payload: isLoading,
  }),

  setError: error => ({
    type: ActionTypes.SET_ERROR,
    payload: error,
  }),

  initialize: config => ({
    type: ActionTypes.INITIALIZE,
    payload: config,
  }),

  restoreState: urlState => ({
    type: ActionTypes.RESTORE_STATE,
    payload: urlState,
  }),

  reset: () => ({
    type: ActionTypes.RESET,
  }),
};

export default SearchProvider;
