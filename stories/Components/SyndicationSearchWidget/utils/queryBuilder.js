import { isTabFacet, tabSelections } from './customFacetTabs';
/**
 * @file queryBuilder.js
 * @description Elasticsearch query builder for the UNDRR Search Widget.
 *
 * Ported from vanilla JS SearchWidgetQuery.js for React 19 integration.
 * Builds Elasticsearch Query DSL from widget state and configuration.
 *
 * @module SearchWidget/utils/queryBuilder
 */

import {
  SCORING_CONFIG,
  HIGHLIGHT_CONFIG,
  SOURCE_FIELDS,
  FACET_FIELDS,
  directMatchField,
  parseTypeValue,
  TAXONOMY_VOCABULARY_MAP,
  buildTierRanges,
  buildTierFilter,
  resolveFacetsLayout,
} from './constants';

/**
 * Query_string Boolean operators. Elasticsearch only treats them as
 * operators when uppercase.
 */
const BOOLEAN_OPERATORS = ['AND', 'OR', 'NOT'];

/**
 * Build a complete Elasticsearch query from state and config.
 *
 * Uses post_filter pattern for disjunctive faceting:
 * - Facet filters are applied via post_filter (after aggregations)
 * - This allows each facet dropdown to show ALL available options
 * - Non-facet filters (status, customFilters) remain in the main query
 *
 * @param {Object} params - Query parameters
 * @param {string} params.query - Search query string
 * @param {Object} params.facets - Active facet filters { [key]: [values] }
 * @param {Object} params.facetOperators - Operator per facet { [key]: 'OR' | 'AND' }
 * @param {Object} params.directFacets - Facet keys requiring directly assigned terms
 * @param {Object} params.customFacets - Custom facet selections { [facetId]: [indices] }
 * @param {string} params.sortBy - Sort order: 'relevance', 'newest', 'oldest',
 *   'eventDateAsc' or 'eventDateDesc'
 * @param {number} params.page - Current page number (1-based)
 * @param {Object} config - Widget configuration
 * @param {Object} [options]
 * @param {boolean} [options.highlight=true] - Request title and body
 *   highlights. They are only displayed by the no-teaser fallback, so the
 *   widget turns them on only once it has seen a hit without a teaser.
 * @returns {Object} Elasticsearch query body
 */
export function buildQuery(
  {
    query,
    facets,
    facetOperators,
    directFacets,
    customFacets,
    sortBy,
    page = 1,
  },
  config,
  { highlight: wantHighlight = true } = {}
) {
  const scoring = config.scoring || SCORING_CONFIG;
  const highlight = config.highlight || HIGHLIGHT_CONFIG;
  const resultsPerPage = config.resultsPerPage || 50;
  const facetCountToShow = config.facetCountToShow || 500;
  const facetFields = config.facetFields || FACET_FIELDS;

  const indexField = key =>
    (directFacets?.[key] &&
      facets?.[key]?.length &&
      directMatchField(config, key)) ||
    key;

  // Calculate the 'from' offset for pagination (0-based)
  const from = (page - 1) * resultsPerPage;

  // Build the main query (excludes facet filters for disjunctive faceting)
  const mainQuery = buildMainQuery(query, scoring, config);
  // Result tabs scope both hits and facet counts; dropdowns remain disjunctive.
  mainQuery.function_score.query.bool.filter.push(
    ...buildCustomFacetFilters(
      tabSelections(config.customFacets, customFacets),
      { customFacets: (config.customFacets || []).filter(isTabFacet) }
    )
  );

  // Build post_filter with all facet filters (applied after aggregations).
  // The facet UI being hidden only means no *user-driven* selections will
  // appear; programmatic default filters (defaultFilters, config-modifier
  // injected) still arrive as facet/customFacet state and must reach
  // Elasticsearch. So build the post_filter whenever the facet UI is shown OR
  // there are active values to apply. See unisdr/undrr-mangrove#1031.
  const facetsActive = resolveFacetsLayout(config) !== false;
  const hasActiveFacets =
    (facets &&
      Object.values(facets).some(v => Array.isArray(v) && v.length > 0)) ||
    (customFacets &&
      Object.values(customFacets).some(v => Array.isArray(v) && v.length > 0));
  const postFilter =
    facetsActive || hasActiveFacets
      ? buildPostFilter(
          facets,
          facetOperators,
          customFacets,
          config,
          indexField
        )
      : null;

  const isCardMode =
    config.displayMode === 'card' || config.displayMode === 'card-book';
  const summaryHidden = config.visibleTeaserFields?.summary === false;

  const result = {
    from,
    size: resultsPerPage,
    sort: buildSort(sortBy),
    query: mainQuery,
    // Only the fields the widget renders; `body` alone is most of a hit.
    _source: { includes: config.sourceFields || SOURCE_FIELDS },
  };

  // Skip highlights in card mode when summary is hidden: card teasers use
  // pre-rendered HTML and don't show body text, so highlight fragments are
  // wasted response payload.
  if (wantHighlight && !(isCardMode && summaryHidden)) {
    result.highlight = buildHighlight(highlight);
  }

  // Skip aggregations when facets are hidden: avoids unnecessary server work
  // and response payload for syndication embeds that only show result cards.
  if (facetsActive || config.sharedControls?.id) {
    result.aggs = buildAggregations(
      facetFields,
      facetCountToShow,
      config,
      indexField
    );
  }

  // Only add post_filter if there are active facet filters
  if (postFilter) {
    result.post_filter = postFilter;
  }

  return result;
}

/**
 * Build sort configuration.
 * @param {string} sortBy - Sort order
 * @returns {Array} Elasticsearch sort array
 */
export function buildSort(sortBy) {
  switch (sortBy) {
    case 'newest':
      return [{ published_at: { order: 'desc' } }];
    case 'oldest':
      return [{ published_at: { order: 'asc' } }];
    case 'eventDateAsc':
    case 'eventDateDesc':
      // Results without an event date (non-events in a mixed listing) sort
      // last in both directions. unmapped_type keeps the sort valid on an
      // index that doesn't have event_start yet, before a reindex.
      // Date-only events share a start time (12:00 UTC) and non-events all
      // tie as missing, so publish date and then nid break ties: from/size
      // paging needs a total order, or pages repeat and skip results.
      return [
        {
          event_start: {
            order: sortBy === 'eventDateAsc' ? 'asc' : 'desc',
            missing: '_last',
            unmapped_type: 'date',
          },
        },
        {
          published_at: {
            order: 'desc',
            missing: '_last',
            unmapped_type: 'date',
          },
        },
        { nid: { order: 'desc', missing: '_last', unmapped_type: 'long' } },
      ];
    case 'relevance':
    default:
      return [{ _score: { order: 'desc' } }];
  }
}

/**
 * Build the main query structure with function_score.
 * Excludes facet filters (those go in post_filter for disjunctive faceting).
 * @private
 */
function buildMainQuery(searchQuery, scoring, config) {
  const boolQuery = {
    must: buildMustClause(searchQuery, scoring, config),
    filter: buildBaseFilters(config),
  };

  // Add phrase boosting for relevance
  const should = buildPhraseBoosting(searchQuery, scoring);
  if (should.length > 0) {
    boolQuery.should = should;
  }

  return {
    function_score: {
      query: { bool: boolQuery },
      functions: buildScoringFunctions(scoring),
      score_mode: 'multiply',
      boost_mode: 'multiply',
    },
  };
}

/**
 * Build base filters that are NOT facet filters.
 * These stay in the main query (not moved to post_filter).
 * @private
 */
function buildBaseFilters(config) {
  const filters = [];

  // Filter by published status for nodes.
  // Taxonomy terms don't have a `status` field in the index (it's node-only),
  // so we must also allow documents where status doesn't exist, otherwise
  // all taxonomy term results would be silently excluded.
  filters.push({
    bool: {
      should: [
        { term: { status: 'true' } },
        { bool: { must_not: { exists: { field: 'status' } } } },
      ],
      minimum_should_match: 1,
    },
  });

  // Add custom filters from config (e.g., ["type:news", "year:[2020 TO 2024]"])
  const customFilterStrings = config.customFilters || [];
  for (const filterString of customFilterStrings) {
    if (filterString && filterString.trim()) {
      filters.push({
        query_string: {
          query: filterString.trim(),
        },
      });
    }
  }

  // Require image: only return results that have an image (has_image indexed field)
  if (config.requireImage) {
    filters.push({ term: { has_image: 'true' } });
  }

  // Interestingness and longevity tier filters: restrict results by editorial
  // weight or content freshness category. Tier boundaries are derived from
  // SCORING_CONFIG (which also drives relevance scoring), so the same tier
  // names work for both ranking and filtering without duplicating definitions.
  // buildTierFilter returns ES range queries (single or bool.should of ranges).
  const scoring = config.scoring || SCORING_CONFIG;
  const interestingnessFilter = buildTierFilter(
    'field_meta_interestingness',
    config.interestingnessTiers,
    buildTierRanges(scoring.interestingness)
  );
  if (interestingnessFilter) {
    filters.push(interestingnessFilter);
  }

  // Longevity tier filter: restrict by content freshness category
  const longevityFilter = buildTierFilter(
    'field_meta_longevity',
    config.longevityTiers,
    buildTierRanges(scoring.longevity)
  );
  if (longevityFilter) {
    filters.push(longevityFilter);
  }

  return filters;
}

/**
 * Accept only supported indexed date fields, keeping query and counts aligned.
 * @param {Object} config
 * @returns {string}
 * @private
 */
function resolveYearField(config) {
  return ['event_start', 'display_date'].includes(config.yearField)
    ? config.yearField
    : 'published_at';
}

/**
 * Range clause matching one calendar year (UTC) of the configured date field.
 * @param {number} year
 * @param {string} yearField
 * @returns {Object}
 * @private
 */
function buildYearRange(year, yearField) {
  return {
    range: {
      [yearField]: {
        gte: `${String(year).padStart(4, '0')}-01-01T00:00:00Z`,
        lt: `${String(year + 1).padStart(4, '0')}-01-01T00:00:00Z`,
      },
    },
  };
}

/**
 * Build post_filter containing all facet filters.
 * Applied after aggregations for disjunctive faceting.
 * @private
 */
function buildPostFilter(
  facets,
  facetOperators,
  customFacets,
  config,
  indexField
) {
  const filters = [];

  // Add custom facet filters (editor-defined dropdowns)
  const customFacetFilters = buildCustomFacetFilters(customFacets, {
    ...config,
    customFacets: (config.customFacets || []).filter(
      facet => !isTabFacet(facet)
    ),
  });
  filters.push(...customFacetFilters);

  // Get custom facet IDs to skip them in regular facet processing
  const customFacetConfigs = config.customFacets || [];
  const customFacetIds = new Set(customFacetConfigs.map(f => f.id));

  // Add standard facet filters
  for (const [key, values] of Object.entries(facets)) {
    if (!values || values.length === 0) continue;
    if (customFacetIds.has(key)) continue; // Custom facets handled separately

    const operator = facetOperators[key] || 'OR';

    // Year: a calendar-year range on the configured date field (UTC,
    // as the index stores it). Plain ranges, so server rendering accepts
    // them, and much cheaper than the painless script they replace.
    if (key === 'year') {
      const ranges = values
        .map(y => parseInt(y, 10))
        .filter(Number.isFinite)
        .map(year => buildYearRange(year, resolveYearField(config)));
      if (ranges.length === 0) continue;
      if (ranges.length === 1) {
        filters.push(ranges[0]);
      } else if (operator === 'AND') {
        // AND across years can't match (a document has one date
        // year); kept for completeness, it returns no results.
        filters.push({ bool: { must: ranges } });
      } else {
        filters.push({ bool: { should: ranges, minimum_should_match: 1 } });
      }
      continue;
    }

    // Type facet: values may include subtypes with namespaced keys
    // e.g., "news" (content type) or "field_news_type:751" (subtype)
    // We need to split and route to correct ES fields
    if (key === 'type') {
      // Group values by their target ES field
      const fieldGroups = {};
      for (const value of values) {
        const parsed = parseTypeValue(value);
        if (!fieldGroups[parsed.field]) {
          fieldGroups[parsed.field] = [];
        }
        fieldGroups[parsed.field].push(parsed.value);
      }

      // Build filters for each field group
      const typeFilters = [];
      for (const [field, fieldValues] of Object.entries(fieldGroups)) {
        if (fieldValues.length === 1) {
          typeFilters.push({ term: { [field]: fieldValues[0] } });
        } else {
          typeFilters.push({ terms: { [field]: fieldValues } });
        }
      }

      // Combine with OR (any selected type matches)
      if (typeFilters.length === 1) {
        filters.push(typeFilters[0]);
      } else if (typeFilters.length > 1) {
        filters.push({
          bool: {
            should: typeFilters,
            minimum_should_match: 1,
          },
        });
      }
      continue;
    }

    // Standard facet filters
    const field = indexField(key);
    if (values.length === 1) {
      // Single value - always use term query
      filters.push({
        term: { [field]: values[0] },
      });
    } else if (operator === 'AND') {
      // AND: must match ALL selected values
      filters.push({
        bool: {
          must: values.map(v => ({ term: { [field]: v } })),
        },
      });
    } else {
      // OR: match ANY selected value (default behavior)
      filters.push({
        terms: { [field]: values },
      });
    }
  }

  // Return null if no filters, otherwise wrap in bool.must
  if (filters.length === 0) {
    return null;
  }

  if (filters.length === 1) {
    return filters[0];
  }

  return {
    bool: {
      must: filters,
    },
  };
}

/**
 * Build the must clause for the query.
 * Includes queryAppend (hidden terms added to all searches). queryAppend is a
 * requirement, not a bias: every result must match it.
 * Removes stop words from the query for more consistent results.
 * @private
 */
function buildMustClause(searchQuery, scoring, config) {
  const queryAppend = (config.queryAppend || '').trim();
  const stopWords = scoring.stopWords || [];

  // Sanitize query to prevent Elasticsearch errors (unclosed quotes, trailing operators)
  const sanitizedQuery = sanitizeQuery(searchQuery || '');

  const fieldWeights = scoring.fieldWeights;

  // For empty queries, use wildcard "*" to match all documents
  // Note: match_all doesn't work with the UNDRR search endpoint proxy
  if (!sanitizedQuery && !queryAppend) {
    return {
      query_string: {
        query: '*',
        analyze_wildcard: true,
      },
    };
  }

  // Remove stop words for more consistent matching
  // e.g., "The Draft Articles on the Protection" and "Draft Articles on Protection"
  // will both search for the same core terms.
  // The reader query and queryAppend are processed separately so that syntax
  // in one (field:value, quotes) doesn't switch off processing for the other.
  const prepare = query => addFuzziness(removeStopWords(query, stopWords));
  const readerPart = sanitizedQuery ? prepare(sanitizedQuery) : '';
  const appendPart = queryAppend ? prepare(queryAppend) : '';

  // Group both sides so an OR in the reader's query can't loosen the
  // queryAppend requirement, e.g. "a OR b field_theme:339".
  const combinedQuery =
    readerPart && appendPart
      ? `(${readerPart}) AND (${appendPart})`
      : readerPart || appendPart;

  return {
    query_string: {
      query: combinedQuery,
      fields: Object.entries(fieldWeights).map(
        ([field, weight]) => `${field}^${weight}`
      ),
      default_operator: 'AND',
      analyze_wildcard: true,
    },
  };
}

/**
 * Sanitize a query string to prevent Elasticsearch errors.
 * Handles common issues like unclosed quotes and trailing operators.
 *
 * @param {string} query - Raw query string
 * @returns {string} Sanitized query string
 */
function sanitizeQuery(query) {
  if (!query) return query;

  let sanitized = query.trim();

  // Balance unclosed quotes by removing the lone quote or closing it
  const quoteCount = (sanitized.match(/"/g) || []).length;
  if (quoteCount % 2 !== 0) {
    // Odd number of quotes - remove the last one to prevent syntax error
    const lastQuoteIndex = sanitized.lastIndexOf('"');
    sanitized =
      sanitized.slice(0, lastQuoteIndex) + sanitized.slice(lastQuoteIndex + 1);
  }

  // Remove trailing boolean operators (AND, OR, NOT) that would cause errors
  sanitized = sanitized.replace(/\s+(AND|OR|NOT)\s*$/i, '');

  // Remove leading AND/OR, which are invalid at the start. Keep an uppercase
  // leading NOT: "NOT earthquake" is a valid exclusion.
  sanitized = sanitized.replace(/^\s*(AND|OR)\s+/i, '');
  sanitized = sanitized.replace(/^\s*(?!NOT\s)not\s+/i, '');

  // Remove standalone boolean operators
  if (/^(AND|OR|NOT)$/i.test(sanitized.trim())) {
    return '';
  }

  // Remove trailing special characters that cause issues
  sanitized = sanitized.replace(/[\-\+]+$/, '');

  return sanitized.trim();
}

/**
 * Remove common stop words from query for better phrase matching.
 * e.g., Draft Articles on the Protection → Draft Articles Protection
 *
 * IMPORTANT: If the query contains quotes (explicit phrase search),
 * stop words are NOT removed to preserve user intent.
 * e.g., "The Draft Articles" stays as "The Draft Articles"
 *
 * @param {string} query - Search query
 * @param {Array<string>} stopWords - List of stop words to remove
 * @returns {string} Query with stop words removed (unless quoted)
 */
function removeStopWords(query, stopWords = []) {
  if (!stopWords || stopWords.length === 0 || !query) {
    return query;
  }

  // If query contains quotes, user wants exact phrase - don't remove stop words
  if (query.includes('"')) {
    return query;
  }

  // If query contains special characters (field:value syntax, grouping, etc.),
  // don't remove stop words - OR/AND/NOT may be intentional Boolean operators
  const specialCharacters = /[:~^/+\-!(){}[\]~*?:\\&|<>=@]/;
  if (specialCharacters.test(query)) {
    return query;
  }

  // Uppercase AND/OR/NOT are query_string operators; lowercase "and"/"or"
  // are ordinary words and can still be dropped as stop words.
  const words = query.split(/\s+/);
  const filtered = tidyOperators(
    words.filter(
      word =>
        BOOLEAN_OPERATORS.includes(word) ||
        !stopWords.includes(word.toLowerCase())
    )
  );
  // Return original if all words were stop words
  return filtered.length > 0 ? filtered.join(' ') : query;
}

/**
 * Drop operators left dangling after stop word removal, so that
 * "earthquake OR the" doesn't become the invalid "earthquake OR".
 * Keeps "AND NOT" / "OR NOT" and a leading "NOT", which are valid.
 *
 * @param {Array<string>} tokens - Query tokens
 * @returns {Array<string>} Tokens without dangling operators
 */
function tidyOperators(tokens) {
  const result = [];
  tokens.forEach(token => {
    if (!BOOLEAN_OPERATORS.includes(token)) {
      result.push(token);
      return;
    }
    const previous = result[result.length - 1];
    // A leading NOT is valid ("NOT earthquake" excludes earthquake); a
    // leading AND or OR is not.
    if (previous === undefined) {
      if (token === 'NOT') result.push(token);
      return;
    }
    if (BOOLEAN_OPERATORS.includes(previous)) {
      if (token !== 'NOT' || previous === 'NOT') return;
    }
    result.push(token);
  });
  while (BOOLEAN_OPERATORS.includes(result[result.length - 1])) {
    result.pop();
  }
  return result;
}

/**
 * Add fuzziness to search query for typo tolerance.
 * Boolean operators (AND, OR, NOT) are left as they are.
 * @param {string} query - Search query
 * @param {number} fuzzinessLevel - Fuzziness level (default: 1)
 * @returns {string} Query with fuzziness
 */
function addFuzziness(query, fuzzinessLevel = 1) {
  // Don't add fuzziness to quoted phrases (user wants exact match)
  if (query.includes('"')) {
    return query;
  }

  // Don't add fuzziness to queries with other special characters
  const specialCharacters = /[:~^/+\-!(){}[\]~*?:\\&|<>=@]/;
  if (specialCharacters.test(query)) {
    return query;
  }

  const terms = query.split(/\s+/);
  return terms
    .map(term =>
      BOOLEAN_OPERATORS.includes(term) ? term : `${term}~${fuzzinessLevel}`
    )
    .join(' ');
}

/**
 * Build phrase boosting clauses for relevance.
 * Improves relevance when search terms appear together in order.
 * Uses three tiers of matching (all with stop words removed):
 * - match: partial word matching
 * - exactPhrase: slop 0, words must be in exact order
 * - nearPhrase: slop 2, allows minor word order variations
 *
 * @param {string} searchQuery - The search query
 * @param {Object} scoring - Scoring configuration
 * @returns {Array} Array of should clauses for phrase boosting
 * @private
 */
function buildPhraseBoosting(searchQuery, scoring) {
  const should = [];

  if (!searchQuery || searchQuery.trim().length === 0) {
    return should;
  }

  const phraseBoosts = scoring.phraseBoosts || {};
  const nearPhraseSlop = scoring.nearPhraseSlop ?? 2;
  const stopWords = scoring.stopWords || [];

  // Sanitize, strip quotes, then remove stop words
  const sanitizedQuery = sanitizeQuery(searchQuery);
  const unquotedQuery = stripQuotes(sanitizedQuery);
  // Operators aren't content: boosting "disaster NOT earthquake" as a phrase
  // would reward the excluded word.
  const cleanedQuery = removeStopWords(unquotedQuery, stopWords)
    .split(/\s+/)
    .filter(word => !BOOLEAN_OPERATORS.includes(word))
    .join(' ');

  // Skip if query is empty after sanitization
  if (!cleanedQuery || cleanedQuery.trim().length === 0) {
    return should;
  }

  // Helper to add phrase boost clauses for a field
  const addPhraseBoosts = (field, config) => {
    if (!config) return;

    // Partial match (cleaned query)
    if (config.match) {
      should.push({
        match: {
          [field]: {
            query: cleanedQuery,
            boost: config.match,
          },
        },
      });
    }

    // Exact phrase (slop: 0, cleaned query)
    if (config.exactPhrase) {
      should.push({
        match_phrase: {
          [field]: {
            query: cleanedQuery,
            slop: 0,
            boost: config.exactPhrase,
          },
        },
      });
    }

    // Near-exact phrase (slop: 2, cleaned query)
    if (config.nearPhrase) {
      should.push({
        match_phrase: {
          [field]: {
            query: cleanedQuery,
            slop: nearPhraseSlop,
            boost: config.nearPhrase,
          },
        },
      });
    }
  };

  // Add phrase boosts for each configured field
  addPhraseBoosts('teaser', phraseBoosts.teaser);
  addPhraseBoosts('title', phraseBoosts.title);
  addPhraseBoosts('body', phraseBoosts.body);
  addPhraseBoosts('saa_field_attachment', phraseBoosts.saa_field_attachment);

  return should;
}

/**
 * Build filter clauses from custom facet selections.
 * Custom facets store option indices in state; we look up query strings from config.
 * @private
 */
function buildCustomFacetFilters(customFacets, config) {
  const filters = [];
  const customFacetConfigs = config.customFacets || [];

  if (customFacetConfigs.length === 0 || !customFacets) return filters;

  // Check each custom facet for selections
  for (const customFacet of customFacetConfigs) {
    const selectedIndices = customFacets[customFacet.id];
    if (!selectedIndices || selectedIndices.length === 0) continue;

    // Get query strings for selected options
    const queries = [];
    for (const indexStr of selectedIndices) {
      const index = parseInt(indexStr, 10);
      const option = customFacet.options?.[index];
      if (option && option.query && option.query.trim()) {
        queries.push(option.query.trim());
      }
    }

    if (queries.length === 0) continue;

    // For single selection, use simple query_string
    if (queries.length === 1) {
      filters.push({
        query_string: {
          query: queries[0],
        },
      });
    } else {
      // Multiple selections - use bool should (OR)
      filters.push({
        bool: {
          should: queries.map(q => ({
            query_string: { query: q },
          })),
          minimum_should_match: 1,
        },
      });
    }
  }

  return filters;
}

/**
 * Strip quotes from a query string.
 * @param {string} query - Query that may contain quotes
 * @returns {string} Query with quotes removed
 */
function stripQuotes(query) {
  return query ? query.replace(/"/g, '') : query;
}

/**
 * Build scoring functions for relevance tuning.
 * @private
 */
function buildScoringFunctions(scoring) {
  return [
    buildContentTypeBoost(scoring),
    buildTerminologyBoost(scoring),
    buildRecencyBoost(scoring),
    buildInterestingnessBoost(scoring),
  ];
}

/**
 * Build content type boost function (boost landing pages).
 * @private
 */
function buildContentTypeBoost(scoring) {
  const landingWeight = scoring.contentTypeBoosts?.landing || 5.0;
  return {
    filter: {
      terms: {
        type: ['landing'],
      },
    },
    weight: landingWeight,
  };
}

/**
 * Build terminology boost function.
 * @private
 */
function buildTerminologyBoost(scoring) {
  const terminologyWeight = scoring.contentTypeBoosts?.terminology || 1.5;
  return {
    filter: {
      terms: {
        type: ['terminology'],
      },
    },
    weight: terminologyWeight,
  };
}

/**
 * Build recency boost with longevity-based decay.
 * Documents with higher longevity values decay slower.
 * @private
 */
function buildRecencyBoost(scoring) {
  const longevity = scoring.longevity;
  const defaultLongevity = scoring.defaultLongevity;

  return {
    script_score: {
      script: {
        source: `
          double baseScale = 5000; // Default decay ~15 years

          double longevity = (doc.containsKey('field_meta_longevity') && doc['field_meta_longevity'].size() > 0)
                              ? doc['field_meta_longevity'].value
                              : params.defaultLongevity;

          if (longevity <= params.today) baseScale = params.todayScale;
          else if (longevity <= params.days) baseScale = params.daysScale;
          else if (longevity <= params.week) baseScale = params.weekScale;
          else if (longevity <= params.month) baseScale = params.monthScale;
          else if (longevity <= params.year) baseScale = params.yearScale;
          else if (longevity <= params.longtime) baseScale = params.longtimeScale;
          else baseScale = params.alwaysScale;

          if (!doc.containsKey('published_at') || doc['published_at'].empty) return 1.0;
          return Math.exp((doc['published_at'].value.toInstant().toEpochMilli() - params.now) / (baseScale * 86400000));
        `,
        params: {
          now: Date.now(),
          defaultLongevity,
          today: longevity.today.max,
          todayScale: longevity.today.scale,
          days: longevity.days.max,
          daysScale: longevity.days.scale,
          week: longevity.week.max,
          weekScale: longevity.week.scale,
          month: longevity.month.max,
          monthScale: longevity.month.scale,
          year: longevity.year.max,
          yearScale: longevity.year.scale,
          longtime: longevity.longtime.max,
          longtimeScale: longevity.longtime.scale,
          alwaysScale: longevity.always.scale,
        },
      },
    },
  };
}

/**
 * Build interestingness boost.
 * Documents with higher interestingness values rank higher.
 * @private
 */
function buildInterestingnessBoost(scoring) {
  const interest = scoring.interestingness;

  return {
    script_score: {
      script: {
        source: `
          double interestingness = 1.0; // default
          if (doc.containsKey('field_meta_interestingness') && doc['field_meta_interestingness'].size() > 0) {
            double value = doc['field_meta_interestingness'].value;
            if (value <= params.demoted) interestingness = params.demotedWeight;
            else if (value <= params.deferred) interestingness = params.deferredWeight;
            else if (value <= params.average) interestingness = params.averageWeight;
            else if (value <= params.promoted) interestingness = params.promotedWeight;
            else interestingness = params.announcedWeight;
          }
          return interestingness;
        `,
        params: {
          demoted: interest.demoted.max,
          demotedWeight: interest.demoted.weight,
          deferred: interest.deferred.max,
          deferredWeight: interest.deferred.weight,
          average: interest.average.max,
          averageWeight: interest.average.weight,
          promoted: interest.promoted.max,
          promotedWeight: interest.promoted.weight,
          announcedWeight: interest.announced.weight,
        },
      },
    },
  };
}

/**
 * Build highlight configuration.
 * @private
 */
function buildHighlight(highlight) {
  return {
    order: 'desc',
    number_of_fragments: highlight.numberOfFragments,
    fragment_size: highlight.fragmentSize,
    fields: {
      body: {
        pre_tags: highlight.preTags,
        post_tags: highlight.postTags,
      },
      title: { number_of_fragments: 0 },
    },
  };
}

/**
 * Build aggregations for facets.
 * Uses simple aggregations scoped to the main query.
 * Selected values are preserved in dropdowns via the UI component.
 * @private
 */
function buildAggregations(facetFields, facetCount, config, indexField) {
  const aggs = {};

  // Standard field aggregations
  for (const field of facetFields) {
    if (field.key === 'year') continue; // Year handled separately

    aggs[field.key] = {
      terms: {
        field: indexField(field.key),
        size: facetCount,
      },
    };
  }

  // Vocabulary aggregation for taxonomy term results.
  // This runs alongside the `type` aggregation (which is node-only).
  // The `vid` field only exists on taxonomy term documents.
  if (!aggs.vid) {
    aggs.vid = {
      terms: {
        field: 'vid',
        size: facetCount,
      },
    };
  }

  // Year aggregation: one bucket per calendar year (UTC) of the configured date field.
  // `yyyy` puts the year in key_as_string; normaliseAggregations in
  // SearchContext makes it the bucket key.
  aggs.year = {
    date_histogram: {
      field: resolveYearField(config),
      calendar_interval: 'year',
      format: 'yyyy',
      min_doc_count: 1,
    },
  };

  return aggs;
}

/**
 * Extract buckets from aggregation response.
 * Handles both old format (aggs.field.buckets) and new global+filter format
 * (aggs.field.filtered.values.buckets).
 *
 * @param {Object} aggregations - Elasticsearch aggregations response
 * @param {string} fieldKey - The field key to extract buckets for
 * @returns {Array} Array of bucket objects with key and doc_count
 */
export function getAggregationBuckets(aggregations, fieldKey) {
  if (!aggregations || !aggregations[fieldKey]) {
    return [];
  }

  const agg = aggregations[fieldKey];

  // New format: global + filter structure
  if (agg.filtered?.values?.buckets) {
    return agg.filtered.values.buckets;
  }

  // Old format: direct buckets
  if (agg.buckets) {
    return agg.buckets;
  }

  return [];
}

export default buildQuery;
