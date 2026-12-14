import { directMatchField } from '../utils/constants';
import syndicationSearchWidgetFromElement from '../SyndicationSearchWidget.fromElement';

function makeContainer(attrs = {}) {
  const el = document.createElement('div');
  Object.entries(attrs).forEach(([key, value]) => {
    el.setAttribute(`data-${key}`, value);
  });
  return el;
}

describe('syndicationSearchWidgetFromElement', () => {
  it('returns empty config when no data attributes are set', () => {
    const { config } = syndicationSearchWidgetFromElement(makeContainer());
    expect(config).toEqual({});
  });

  it('reads the analytics region prefix', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'analytics-region-prefix': 'collection-related' })
    );
    expect(config.analyticsRegionPrefix).toBe('collection-related');
  });

  it('extracts simple string and number props', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({
        'search-endpoint': 'https://example.com/search',
        'taxonomy-endpoint': 'https://example.com/taxonomy',
        'results-per-page': '10',
        'debounce-delay': '500',
        'min-search-length': '2',
        'default-query': 'climate',
        'default-sort': 'newest',
        'year-field': 'display_date',
        'display-mode': 'card',
        'grid-columns': '3',
        'query-append': 'AND type:news',
      })
    );
    expect(config.searchEndpoint).toBe('https://example.com/search');
    expect(config.taxonomyEndpoint).toBe('https://example.com/taxonomy');
    expect(config.resultsPerPage).toBe(10);
    expect(config.debounceDelay).toBe(500);
    expect(config.minSearchLength).toBe(2);
    expect(config.defaultQuery).toBe('climate');
    expect(config.defaultSort).toBe('newest');
    expect(config.yearField).toBe('display_date');
    expect(config.displayMode).toBe('card');
    expect(config.gridColumns).toBe(3);
    expect(config.queryAppend).toBe('AND type:news');
  });

  it('extracts boolean props', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({
        'show-sort': 'false',
        'show-search-box': 'false',
        'show-facets': 'true',
        'show-active-filters': 'false',
        'show-pager': 'true',
        'show-search-metrics': 'true',
        'show-search-timer': 'true',
        'enable-hash-sync': 'false',
      })
    );
    expect(config.showSort).toBe(false);
    expect(config.showSearchBox).toBe(false);
    expect(config.showFacets).toBe(true);
    expect(config.showActiveFilters).toBe(false);
    expect(config.showPager).toBe(true);
    expect(config.showSearchMetrics).toBe(true);
    expect(config.showSearchTimer).toBe(true);
    expect(config.enableHashSync).toBe(false);
  });

  it('only includes boolean props when explicitly set', () => {
    const { config } = syndicationSearchWidgetFromElement(makeContainer());
    expect(config).not.toHaveProperty('showSearchBox');
    expect(config).not.toHaveProperty('showFacets');
    expect(config).not.toHaveProperty('showSort');
    expect(config).not.toHaveProperty('enableHashSync');
    expect(config).not.toHaveProperty('facets');
  });

  // enableHashSync is a tri-state: boolean true/false or the literal string
  // 'auto'. The Drupal wrapper auto-disables hash sync when multiple
  // widgets are mounted on the same page by checking
  // `config.enableHashSync === 'auto'`; collapsing 'auto' to a boolean
  // here would silently break that.
  describe('data-enable-hash-sync', () => {
    it('preserves the string "auto" as a string', () => {
      const { config } = syndicationSearchWidgetFromElement(
        makeContainer({ 'enable-hash-sync': 'auto' })
      );
      expect(config.enableHashSync).toBe('auto');
    });

    it('maps the string "true" to boolean true', () => {
      const { config } = syndicationSearchWidgetFromElement(
        makeContainer({ 'enable-hash-sync': 'true' })
      );
      expect(config.enableHashSync).toBe(true);
    });

    it('maps the string "false" to boolean false', () => {
      const { config } = syndicationSearchWidgetFromElement(
        makeContainer({ 'enable-hash-sync': 'false' })
      );
      expect(config.enableHashSync).toBe(false);
    });
  });

  describe('data-facets (union prop)', () => {
    it('extracts facets="sidebar"', () => {
      const { config } = syndicationSearchWidgetFromElement(
        makeContainer({ facets: 'sidebar' })
      );
      expect(config.facets).toBe('sidebar');
    });

    it('extracts facets="horizontal"', () => {
      const { config } = syndicationSearchWidgetFromElement(
        makeContainer({ facets: 'horizontal' })
      );
      expect(config.facets).toBe('horizontal');
    });

    it('maps the literal string "false" to boolean false', () => {
      const { config } = syndicationSearchWidgetFromElement(
        makeContainer({ facets: 'false' })
      );
      expect(config.facets).toBe(false);
    });
  });

  it('extracts facetsTarget selector', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'facets-target': '#left-rail' })
    );
    expect(config.facetsTarget).toBe('#left-rail');
  });

  it('extracts searchTarget selector', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'search-target': '#hero-search' })
    );
    expect(config.searchTarget).toBe('#hero-search');
  });

  it('parses JSON defaultFilters', () => {
    const filters = [{ key: '_language', value: 'fr' }];
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'default-filters': JSON.stringify(filters) })
    );
    expect(config.defaultFilters).toEqual(filters);
  });

  it('parses JSON allowedTypes', () => {
    const types = ['news', 'event'];
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'allowed-types': JSON.stringify(types) })
    );
    expect(config.allowedTypes).toEqual(types);
  });

  it('ignores malformed JSON gracefully', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({
        'default-filters': 'not-json',
        'allowed-types': '{broken',
      })
    );
    expect(config).not.toHaveProperty('defaultFilters');
    expect(config).not.toHaveProperty('allowedTypes');
  });

  it('extracts requireImage boolean', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'require-image': 'true' })
    );
    expect(config.requireImage).toBe(true);
  });

  it('sets requireImage to false when data attribute is "false"', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'require-image': 'false' })
    );
    expect(config.requireImage).toBe(false);
  });

  it('parses interestingnessTiers JSON array', () => {
    const tiers = ['promoted', 'announced'];
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'interestingness-tiers': JSON.stringify(tiers) })
    );
    expect(config.interestingnessTiers).toEqual(tiers);
  });

  it('parses longevityTiers JSON array', () => {
    const tiers = ['today', 'days'];
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'longevity-tiers': JSON.stringify(tiers) })
    );
    expect(config.longevityTiers).toEqual(tiers);
  });

  it('ignores malformed tier JSON gracefully', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({
        'interestingness-tiers': 'not-json',
        'longevity-tiers': '[broken',
      })
    );
    expect(config).not.toHaveProperty('interestingnessTiers');
    expect(config).not.toHaveProperty('longevityTiers');
  });

  it('parses JSON customFilters', () => {
    const filters = ['type:news', 'region:asia'];
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'custom-filters': JSON.stringify(filters) })
    );
    expect(config.customFilters).toEqual(filters);
  });

  it('parses JSON customFacets', () => {
    const facets = [{ field: 'region', label: 'Region' }];
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'custom-facets': JSON.stringify(facets) })
    );
    expect(config.customFacets).toEqual(facets);
  });

  it('parses JSON visibleTeaserFields', () => {
    const fields = ['title', 'date'];
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({ 'visible-teaser-fields': JSON.stringify(fields) })
    );
    expect(config.visibleTeaserFields).toEqual(fields);
  });

  it('ignores malformed JSON for customFilters, customFacets, visibleTeaserFields', () => {
    const { config } = syndicationSearchWidgetFromElement(
      makeContainer({
        'custom-filters': 'not-json',
        'custom-facets': '{broken',
        'visible-teaser-fields': '[bad',
      })
    );
    expect(config).not.toHaveProperty('customFilters');
    expect(config).not.toHaveProperty('customFacets');
    expect(config).not.toHaveProperty('visibleTeaserFields');
  });

  describe('data-labels', () => {
    it('returns labels object when valid JSON is provided', () => {
      const labelOverrides = {
        searchPlaceholder: 'Buscar…',
        submitSearchText: 'Buscar',
      };
      const result = syndicationSearchWidgetFromElement(
        makeContainer({ labels: JSON.stringify(labelOverrides) })
      );
      expect(result.labels).toEqual(labelOverrides);
    });

    it('returns { config, labels } shape when data-labels is present', () => {
      const result = syndicationSearchWidgetFromElement(
        makeContainer({ labels: '{"searchLabel":"Chercher"}' })
      );
      expect(result).toHaveProperty('config');
      expect(result).toHaveProperty('labels');
    });

    it('returns { config } only (no labels key) when data-labels is absent', () => {
      const result = syndicationSearchWidgetFromElement(makeContainer());
      expect(result).toHaveProperty('config');
      expect(result).not.toHaveProperty('labels');
    });

    it('silently ignores malformed data-labels JSON', () => {
      const result = syndicationSearchWidgetFromElement(
        makeContainer({ labels: '{broken json' })
      );
      expect(result).toHaveProperty('config');
      expect(result).not.toHaveProperty('labels');
    });
  });
});

test('reads only an explicit valid shared-controls group from JSON', () => {
  const element = document.createElement('div');
  element.dataset.sharedControls = JSON.stringify({
    id: '#shared-filters',
    visibleFilters: { year: true },
  });
  expect(
    syndicationSearchWidgetFromElement(element).config.sharedControls
  ).toEqual({ id: '#shared-filters', visibleFilters: { year: true } });
  element.dataset.sharedControls = '{invalid';
  expect(syndicationSearchWidgetFromElement(element).config).not.toHaveProperty(
    'sharedControls'
  );
  element.dataset.sharedControls = JSON.stringify({ id: 42 });
  expect(syndicationSearchWidgetFromElement(element).config).not.toHaveProperty(
    'sharedControls'
  );
});

test('reads opt-in export settings without requiring a Drupal endpoint change', () => {
  expect(
    syndicationSearchWidgetFromElement(
      makeContainer({
        'show-export': 'true',
        'export-default-count': '10',
        'export-contact-url': '/contact',
        'export-endpoint': '/search-endpoint',
      })
    ).config
  ).toEqual({
    showExport: true,
    exportDefaultCount: 10,
    exportContactUrl: '/contact',
    exportEndpoint: '/search-endpoint',
  });
  expect(
    syndicationSearchWidgetFromElement(
      makeContainer({ 'show-export': 'false' })
    ).config.showExport
  ).toBe(false);
});

test.each(['[]', '["title","theme_names"]', '{bad', 'null', '{}'])(
  'explicit export field attributes stay distinct from inheritance: %s',
  value => {
    const parsed = syndicationSearchWidgetFromElement(
      makeContainer({ 'export-fields': value })
    ).config;
    expect(parsed.exportFields).toEqual(
      value === '["title","theme_names"]' ? ['title', 'theme_names'] : []
    );
    expect(
      syndicationSearchWidgetFromElement(makeContainer()).config
    ).not.toHaveProperty('exportFields');
  }
);

it('reads the direct field mapping and ignores malformed data', () => {
  const mapping = { field_country_region: 'field_country_region_direct' };
  const parse = value =>
    syndicationSearchWidgetFromElement(
      makeContainer({ 'direct-match-fields': value })
    ).config;
  expect(parse(JSON.stringify(mapping)).directMatchFields).toEqual(mapping);
  for (const bad of ['{', '[]', 'null', '"field_country_region"']) {
    expect(parse(bad).directMatchFields).toBeUndefined();
  }
});

it('respects hidden taxonomy facets and isolates malformed visibility settings', () => {
  const parse = visibility =>
    syndicationSearchWidgetFromElement(
      makeContainer({
        'visible-filters': visibility,
        'direct-match-fields':
          '{"field_country_region":"field_country_region_direct"}',
      })
    ).config;
  const hidden = parse('{"field_country_region":false}');
  expect(hidden.visibleFilters).toEqual({ field_country_region: false });
  expect(directMatchField(hidden, 'field_country_region')).toBeNull();
  for (const bad of ['{', '[]', 'null', '"field_country_region"']) {
    const config = parse(bad);
    expect(config.visibleFilters).toBeUndefined();
    expect(directMatchField(config, 'field_country_region')).toBe(
      'field_country_region_direct'
    );
  }
});
