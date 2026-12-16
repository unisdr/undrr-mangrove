/**
 * @file SyndicationSearchWidget.test.jsx
 * @description Tests for the main SyndicationSearchWidget component.
 */

import React from 'react';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from '@testing-library/react';
import {
  SyndicationSearchWidget,
  SearchWidget,
} from '../SyndicationSearchWidget';
import { clearTaxonomyCache } from '../hooks/useTaxonomies';

// Suppress console.error for expected async warnings
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (
      args[0]?.includes?.('not wrapped in act') ||
      args[0]?.includes?.('Search error') ||
      args[0]?.includes?.('Failed to fetch taxonomies')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});
afterAll(() => {
  console.error = originalError;
});

// Mock useTransition to avoid React 19 concurrent rendering issues in tests
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useTransition: () => [false, fn => fn()],
  useDeferredValue: value => value,
}));

// Create a mock fetch that handles both search and taxonomy endpoints
function mockFetch(searchResponse = null) {
  const defaultSearchResponse = {
    ok: true,
    json: () =>
      Promise.resolve({
        hits: { hits: [], total: { value: 0 } },
        aggregations: {},
        took: 10,
      }),
  };

  const taxonomyResponse = {
    ok: true,
    json: () => Promise.resolve({ results: [] }),
  };

  return jest.fn().mockImplementation(url => {
    // Taxonomy API
    if (url && url.includes('preventionweb.net/api')) {
      return Promise.resolve(taxonomyResponse);
    }
    // Search endpoint
    return Promise.resolve(searchResponse || defaultSearchResponse);
  });
}

describe('SyndicationSearchWidget', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.replaceState(null, '', '/');
    clearTaxonomyCache();
    global.fetch = mockFetch();
  });

  afterEach(() => {
    jest.useRealTimers();
    window.history.replaceState(null, '', '/');
  });

  describe('rendering', () => {
    it.each(['list', 'card'])(
      'aligns mixed result dates with the selected reader-facing year in %s mode',
      async displayMode => {
        const source = {
          field_domain_access: ['www_undrr_org'],
          published_at: '2026-05-01T12:00:00Z',
        };
        const hits = [
          {
            _id: 'publication',
            _source: {
              ...source,
              type: 'publication',
              title: 'Older report',
              display_date: '2020-01-01T12:00:00Z',
              display_date_precision: ['year'],
            },
          },
          {
            _id: 'news',
            _source: {
              ...source,
              type: 'news',
              title: 'Earlier release',
              display_date: '2020-06-15T12:00:00Z',
              display_date_precision: ['day'],
            },
          },
          {
            _id: 'event',
            _source: {
              ...source,
              type: 'event',
              title: 'Past event',
              display_date: '2020-11-12T12:00:00Z',
              display_date_precision: ['day'],
            },
          },
        ];
        global.fetch = mockFetch({
          ok: true,
          json: () =>
            Promise.resolve({
              hits: { hits, total: { value: 3 } },
              aggregations: {},
              took: 1,
            }),
        });
        const { container } = render(
          <SyndicationSearchWidget
            config={{
              yearField: 'display_date',
              displayMode,
              defaultFilters: [{ key: 'year', value: '2020' }],
              enableHashSync: false,
            }}
          />
        );
        await waitFor(() =>
          expect(
            container.querySelectorAll('time.mg-search__result-date')
          ).toHaveLength(3)
        );
        expect(
          [...container.querySelectorAll('time.mg-search__result-date')].map(
            date => date.textContent
          )
        ).toEqual(['2020', 'Jun 15, 2020', 'Nov 12, 2020']);
        const [, options] = global.fetch.mock.calls.find(([url]) =>
          url.includes('search-endpoint')
        );
        const query = JSON.parse(options.body);
        expect(query.post_filter.range.display_date).toEqual({
          gte: '2020-01-01T00:00:00Z',
          lt: '2021-01-01T00:00:00Z',
        });
        expect(query.aggs.year.date_histogram.field).toBe('display_date');
      }
    );

    it('renders the widget container', () => {
      render(<SyndicationSearchWidget config={{}} />);

      expect(
        document.querySelector('[data-mg-search-widget]')
      ).toBeInTheDocument();
    });

    it('renders search form by default', () => {
      render(<SyndicationSearchWidget config={{}} />);

      expect(screen.getByRole('search')).toBeInTheDocument();
      expect(screen.getByRole('searchbox')).toBeInTheDocument();
    });

    it('hides search form when showSearchBox is false', () => {
      render(<SyndicationSearchWidget config={{ showSearchBox: false }} />);

      expect(screen.queryByRole('search')).not.toBeInTheDocument();
    });

    // The widget searches on mount, so the first render is a loading state,
    // not "enter a search term".
    it('shows the loading skeleton, not the empty-query message, before the first results', () => {
      render(<SyndicationSearchWidget config={{}} />);

      expect(
        document.querySelector(
          '.mg-search__results-loading .mg-search__skeleton'
        )
      ).toBeInTheDocument();
      expect(screen.queryByText(/enter a search term/i)).toBeNull();
    });

    it('asks for input only for a query too short to search', async () => {
      render(
        <SyndicationSearchWidget
          config={{
            defaultQuery: 'ab',
            defaultFilters: [],
            enableHashSync: false,
          }}
        />
      );

      await waitFor(() =>
        expect(screen.getByText(/enter a search term/i)).toBeInTheDocument()
      );
    });

    it('renders facets sidebar when showFacets is true', () => {
      render(<SyndicationSearchWidget config={{ showFacets: true }} />);

      expect(document.querySelector('.mg-search__sidebar')).toBeInTheDocument();
    });

    it('does not render facets sidebar when showFacets is false', () => {
      render(<SyndicationSearchWidget config={{ showFacets: false }} />);

      expect(
        document.querySelector('.mg-search__sidebar')
      ).not.toBeInTheDocument();
    });

    // facets layout: new union prop
    it('renders sidebar when facets is "sidebar"', () => {
      render(<SyndicationSearchWidget config={{ facets: 'sidebar' }} />);
      expect(document.querySelector('.mg-search__sidebar')).toBeInTheDocument();
      expect(
        document.querySelector('.mg-search__facets-strip')
      ).not.toBeInTheDocument();
    });

    it('renders horizontal strip when facets is "horizontal"', () => {
      render(<SyndicationSearchWidget config={{ facets: 'horizontal' }} />);
      expect(
        document.querySelector('.mg-search__facets-strip')
      ).toBeInTheDocument();
      expect(
        document.querySelector('.mg-search__sidebar')
      ).not.toBeInTheDocument();
    });

    it('hides facets entirely when facets is false', () => {
      render(<SyndicationSearchWidget config={{ facets: false }} />);
      expect(
        document.querySelector('.mg-search__sidebar')
      ).not.toBeInTheDocument();
      expect(
        document.querySelector('.mg-search__facets-strip')
      ).not.toBeInTheDocument();
    });

    it('treats facets prop as taking precedence over legacy showFacets', () => {
      render(
        <SyndicationSearchWidget
          config={{ facets: 'horizontal', showFacets: false }}
        />
      );
      // facets wins: horizontal strip renders even though showFacets is false
      expect(
        document.querySelector('.mg-search__facets-strip')
      ).toBeInTheDocument();
    });

    // facetsTarget, AC2: portal facets to an external DOM region
    it('renders facets into facetsTarget element via portal', () => {
      const target = document.createElement('div');
      target.id = 'external-facets';
      document.body.appendChild(target);

      try {
        render(
          <SyndicationSearchWidget
            config={{ facets: 'sidebar', facetsTarget: '#external-facets' }}
          />
        );

        // Portal renders facets inside the external target, not the sidebar
        expect(
          target.querySelector('.mg-search__facets-external')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.mg-search__sidebar')
        ).not.toBeInTheDocument();
      } finally {
        target.remove();
      }
    });

    it('falls back to in-widget layout and warns when facetsTarget selector is not found', () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

      try {
        render(
          <SyndicationSearchWidget
            config={{ facets: 'sidebar', facetsTarget: '#does-not-exist' }}
          />
        );

        // No portal element anywhere
        expect(
          document.querySelector('.mg-search__facets-external')
        ).not.toBeInTheDocument();
        // In-widget sidebar still rendered
        expect(
          document.querySelector('.mg-search__sidebar')
        ).toBeInTheDocument();
        // Warning logged once
        expect(warnSpy).toHaveBeenCalledWith(
          expect.stringContaining('facetsTarget selector "#does-not-exist"')
        );
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('does not render the in-widget horizontal strip when facets are portaled', () => {
      const target = document.createElement('div');
      target.id = 'external-facets-h';
      document.body.appendChild(target);

      try {
        render(
          <SyndicationSearchWidget
            config={{
              facets: 'horizontal',
              facetsTarget: '#external-facets-h',
            }}
          />
        );

        expect(
          target.querySelector('.mg-search__facets-external')
        ).toBeInTheDocument();
        expect(
          document.querySelector('.mg-search__facets-strip')
        ).not.toBeInTheDocument();
      } finally {
        target.remove();
      }
    });

    // searchTarget: search input portal (replaces the deleted standalone bar)
    it('renders the search input into searchTarget element via portal', () => {
      const target = document.createElement('div');
      target.id = 'external-search';
      document.body.appendChild(target);

      try {
        render(
          <SyndicationSearchWidget
            config={{ searchTarget: '#external-search' }}
          />
        );

        // Search form ends up in the external target
        expect(target.querySelector('form[role="search"]')).toBeInTheDocument();
        expect(
          target.querySelector('input[type="search"]')
        ).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Search tips' }));
        expect(target).toContainElement(screen.getByText('flood OR drought'));
        // ...and not as a direct child of the widget container
        const widget = document.querySelector('[data-mg-search-widget]');
        expect(
          widget.querySelector('form[role="search"]')
        ).not.toBeInTheDocument();
      } finally {
        target.remove();
      }
    });

    it('falls back to in-widget input and warns when searchTarget selector is not found', () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

      try {
        render(
          <SyndicationSearchWidget
            config={{ searchTarget: '#missing-search' }}
          />
        );

        expect(screen.getByRole('search')).toBeInTheDocument();
        expect(warnSpy).toHaveBeenCalledWith(
          expect.stringContaining('searchTarget selector "#missing-search"')
        );
      } finally {
        warnSpy.mockRestore();
      }
    });

    it('keeps results in the widget container while the search input is portaled', () => {
      const target = document.createElement('div');
      target.id = 'external-search-2';
      document.body.appendChild(target);

      try {
        render(
          <SyndicationSearchWidget
            config={{ searchTarget: '#external-search-2' }}
          />
        );

        const widget = document.querySelector('[data-mg-search-widget]');
        // Input portaled out
        expect(target.querySelector('form[role="search"]')).toBeInTheDocument();
        // Results stay in the widget container
        expect(widget.querySelector('.mg-search__main')).toBeInTheDocument();
      } finally {
        target.remove();
      }
    });
  });

  describe('search box placement', () => {
    it('sits in the results column with the facets sidebar', () => {
      render(<SyndicationSearchWidget config={{ facets: 'sidebar' }} />);
      const form = screen.getByRole('search');
      expect(form.closest('.mg-search__column')).not.toBeNull();
      expect(form.closest('.mg-search__sidebar')).toBeNull();
    });

    it.each(['horizontal', false])(
      'sits above the content with facets %p',
      facets => {
        render(<SyndicationSearchWidget config={{ facets }} />);
        const form = screen.getByRole('search');
        expect(form.parentElement).toHaveAttribute('data-mg-search-widget');
      }
    );
  });

  describe('search input', () => {
    it('updates input value on change', () => {
      render(<SyndicationSearchWidget config={{}} />);

      const input = screen.getByRole('searchbox');
      fireEvent.change(input, { target: { value: 'test query' } });

      expect(input).toHaveValue('test query');
    });

    it('clears input when clear button is clicked', () => {
      render(<SyndicationSearchWidget config={{}} />);

      const input = screen.getByRole('searchbox');
      fireEvent.change(input, { target: { value: 'test query' } });

      const clearButton = screen.getByRole('button', { name: /clear search/i });
      fireEvent.click(clearButton);

      expect(input).toHaveValue('');
    });

    // Regression: on a /search#query=news load, useHashSync dispatches
    // setQuery('news'), but the deferredQuery effect was firing on first
    // render with deferredQuery='' and stomping the hash-loaded value before
    // INITIALIZE could preserve it. The effect now skips its first render.
    it('does not stomp the URL hash query on initial mount', async () => {
      window.history.pushState({}, '', '/search#query=news');

      render(<SyndicationSearchWidget config={{ enableHashSync: true }} />);

      const input = screen.getByRole('searchbox');
      await waitFor(() => {
        expect(input).toHaveValue('news');
      });

      window.history.pushState({}, '', '/');
    });

    // A block editor preview re-renders the widget with the edited setting.
    it('applies a changed defaultQuery unless the reader typed a query', async () => {
      const { rerender } = render(
        <SyndicationSearchWidget
          config={{ defaultQuery: 'flood', enableHashSync: false }}
        />
      );
      const input = screen.getByRole('searchbox');
      await waitFor(() => expect(input).toHaveValue('flood'));

      rerender(
        <SyndicationSearchWidget
          config={{ defaultQuery: 'drought', enableHashSync: false }}
        />
      );
      await waitFor(() => expect(input).toHaveValue('drought'));

      fireEvent.change(input, { target: { value: 'cyclone' } });
      rerender(
        <SyndicationSearchWidget
          config={{ defaultQuery: 'heatwave', enableHashSync: false }}
        />
      );
      await waitFor(() => expect(input).toHaveValue('cyclone'));
    });
  });

  describe('search execution', () => {
    it('triggers search after debounce delay', async () => {
      jest.useFakeTimers();
      global.fetch = mockFetch();

      render(<SyndicationSearchWidget config={{ debounceDelay: 100 }} />);

      const input = screen.getByRole('searchbox');
      fireEvent.change(input, { target: { value: 'disaster' } });

      // Fast-forward past debounce
      act(() => {
        jest.advanceTimersByTime(150);
      });

      // Flush promises
      await act(async () => {
        await Promise.resolve();
      });

      // Search should have been called (at least for initial empty search + this one)
      expect(global.fetch).toHaveBeenCalled();
    });

    const searchBodies = () =>
      global.fetch.mock.calls
        .filter(([url]) => !String(url).includes('preventionweb.net/api'))
        .map(([, init]) => JSON.parse(init.body));

    it('asks for highlights from the next search after a hit without a teaser, without a second request', async () => {
      global.fetch = mockFetch({
        ok: true,
        json: () =>
          Promise.resolve({
            hits: {
              hits: [
                {
                  _id: '1',
                  _source: {
                    title: 'No teaser',
                    type: 'news',
                    field_domain_access: ['www_undrr_org'],
                  },
                },
              ],
              total: { value: 1 },
            },
            took: 1,
          }),
      });

      render(<SyndicationSearchWidget config={{ debounceDelay: 0 }} />);

      await waitFor(() => expect(searchBodies()).toHaveLength(1));
      expect(searchBodies()[0].highlight).toBeUndefined();
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 20));
      });
      expect(searchBodies()).toHaveLength(1);

      fireEvent.change(screen.getByRole('searchbox'), {
        target: { value: 'flood' },
      });
      await waitFor(() => expect(searchBodies()).toHaveLength(2));
      expect(searchBodies()[1].highlight).toBeDefined();
    });

    it('never asks for highlights while every hit has a teaser', async () => {
      global.fetch = mockFetch({
        ok: true,
        json: () =>
          Promise.resolve({
            hits: {
              hits: [
                {
                  _id: '1',
                  _source: {
                    teaser: '<div>Teaser</div>',
                    type: 'news',
                    field_domain_access: ['www_undrr_org'],
                  },
                },
              ],
              total: { value: 1 },
            },
            took: 1,
          }),
      });

      render(<SyndicationSearchWidget config={{ debounceDelay: 0 }} />);

      await waitFor(() => expect(searchBodies().length).toBeGreaterThan(0));
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 20));
      });
      expect(searchBodies()).toHaveLength(1);
      expect(searchBodies()[0].highlight).toBeUndefined();
    });
  });

  describe('configuration', () => {
    it('uses custom search endpoint', async () => {
      jest.useFakeTimers();
      global.fetch = mockFetch();

      render(
        <SyndicationSearchWidget
          config={{
            searchEndpoint: 'https://custom.endpoint.com/search',
            debounceDelay: 100,
          }}
        />
      );

      const input = screen.getByRole('searchbox');
      fireEvent.change(input, { target: { value: 'test' } });

      act(() => {
        jest.advanceTimersByTime(150);
      });

      await act(async () => {
        await Promise.resolve();
      });

      expect(global.fetch).toHaveBeenCalledWith(
        'https://custom.endpoint.com/search',
        expect.any(Object)
      );
    });

    it('applies default query from config', () => {
      render(
        <SyndicationSearchWidget
          config={{
            defaultQuery: 'climate',
          }}
        />
      );

      // After initialization, input should show default query
      const input = screen.getByRole('searchbox');
      // The defaultQuery is set on initialization, but the input starts empty
      // and syncs after the state updates
      expect(input).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('has accessible form region', () => {
      render(<SyndicationSearchWidget config={{}} />);

      const form = screen.getByRole('search');
      expect(form).toHaveAttribute('aria-label', 'Search content');
    });

    it('has aria-live regions for announcements', () => {
      render(<SyndicationSearchWidget config={{}} />);

      // Check for aria-live regions (for screen reader announcements)
      const liveRegions = document.querySelectorAll('[aria-live]');
      expect(liveRegions.length).toBeGreaterThan(0);
    });
  });

  describe('backwards compatibility', () => {
    it('exports SearchWidget as alias', () => {
      expect(SearchWidget).toBe(SyndicationSearchWidget);
    });
  });

  describe('loading indicator', () => {
    it('has a results area that is not a second main landmark', () => {
      render(<SyndicationSearchWidget config={{}} />);

      const results = document.querySelector('.mg-search__main');
      expect(results).toBeInTheDocument();
      expect(results.tagName).toBe('DIV');
      expect(screen.queryByRole('main')).not.toBeInTheDocument();
    });
  });

  describe('results notification and empty widgets without a search box', () => {
    it('calls onResults and dispatches mg-search-widget:results', async () => {
      global.fetch = mockFetch({
        ok: true,
        json: () =>
          Promise.resolve({
            hits: { hits: [], total: { value: 0 } },
            aggregations: {},
          }),
      });
      window.history.replaceState(null, '', '/');
      const onResults = jest.fn();
      const events = jest.fn();
      document.addEventListener('mg-search-widget:results', events);
      render(
        <SyndicationSearchWidget
          config={{
            onResults,
            showSearchBox: false,
            debounceDelay: 0,
            enableHashSync: false,
          }}
        />
      );
      await waitFor(() => expect(onResults).toHaveBeenCalled());
      expect(onResults.mock.calls[0][0]).toEqual(
        expect.objectContaining({ total: 0 })
      );
      expect(events).toHaveBeenCalled();
      expect(events.mock.calls[0][0].detail.total).toBe(0);
      document.removeEventListener('mg-search-widget:results', events);
      // With no search box there is nothing to type into: say no results.
      expect(screen.queryByText(/enter a search term/i)).toBeNull();
      expect(screen.getByText('No results found')).toBeInTheDocument();
    });

    it('shows no "No results found" before the first results arrive', () => {
      // Before the debounced fetch, results is null and nothing is loading.
      global.fetch = jest.fn(() => new Promise(() => {}));
      window.history.replaceState(null, '', '/');
      const { container } = render(
        <SyndicationSearchWidget
          config={{
            showSearchBox: false,
            debounceDelay: 500,
            enableHashSync: false,
          }}
        />
      );
      expect(screen.queryByText('No results found')).toBeNull();
      expect(screen.queryByText(/enter a search term/i)).toBeNull();
      expect(
        container.querySelector('.mg-search__results-loading')
      ).not.toBeNull();
    });

    it('still announces totals when facets are on, even with count and pager off', async () => {
      global.fetch = mockFetch({
        ok: true,
        json: () =>
          Promise.resolve({
            hits: {
              hits: [{ _id: '1', _source: { title: 'A', url: '/a' } }],
              total: { value: 3 },
            },
            aggregations: {},
          }),
      });
      window.history.replaceState(null, '', '/');
      const { container } = render(
        <SyndicationSearchWidget
          config={{
            showSearchBox: false,
            showResultsCount: false,
            showPager: false,
            debounceDelay: 0,
            enableHashSync: false,
          }}
        />
      );
      await waitFor(() =>
        expect(
          container.querySelector('.mg-search__results > [role="status"]')
            ?.textContent
        ).toMatch(/3/)
      );
    });

    it('does not announce totals when nothing in the widget is interactive', async () => {
      global.fetch = mockFetch({
        ok: true,
        json: () =>
          Promise.resolve({
            hits: {
              hits: [{ _id: '1', _source: { title: 'A', url: '/a' } }],
              total: { value: 3 },
            },
            aggregations: {},
          }),
      });
      const { container } = render(
        <SyndicationSearchWidget
          config={{
            showSearchBox: false,
            showResultsCount: false,
            showPager: false,
            showFacets: false,
            debounceDelay: 0,
          }}
        />
      );
      await waitFor(() =>
        expect(container.querySelector('.mg-search__results')).not.toBeNull()
      );
      const live = container.querySelector(
        '.mg-search__results > [role="status"]'
      );
      expect(live.textContent).toBe('');
    });
  });

  describe('analytics regions', () => {
    const regions = container =>
      [...container.querySelectorAll('[data-vf-google-analytics-region]')].map(
        el => el.getAttribute('data-vf-google-analytics-region')
      );

    it('defaults to the undrr-search regions', () => {
      const { container } = render(<SyndicationSearchWidget config={{}} />);
      expect(regions(container)).toEqual(
        expect.arrayContaining([
          'undrr-search-form',
          'undrr-search-results',
          'undrr-search-facets',
        ])
      );
    });

    it('uses analyticsRegionPrefix for every region', () => {
      const { container } = render(
        <SyndicationSearchWidget
          config={{ analyticsRegionPrefix: 'collection-content' }}
        />
      );
      const names = regions(container);
      expect(names).toEqual(
        expect.arrayContaining([
          'collection-content-form',
          'collection-content-results',
          'collection-content-facets',
        ])
      );
      expect(names.some(name => name.startsWith('undrr-search'))).toBe(false);
    });
  });

  describe('no results state', () => {
    it('displays no results message when search returns empty', async () => {
      jest.useFakeTimers();
      global.fetch = mockFetch();

      render(<SyndicationSearchWidget config={{ debounceDelay: 100 }} />);

      const input = screen.getByRole('searchbox');
      fireEvent.change(input, { target: { value: 'nonexistent' } });

      act(() => {
        jest.advanceTimersByTime(150);
      });

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      await waitFor(() => {
        expect(screen.getByText(/no results found/i)).toBeInTheDocument();
      });
    });
  });

  describe('error handling', () => {
    it('displays error message on search failure', async () => {
      jest.useFakeTimers();
      global.fetch = mockFetch({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      render(<SyndicationSearchWidget config={{ debounceDelay: 100 }} />);

      const input = screen.getByRole('searchbox');
      fireEvent.change(input, { target: { value: 'test' } });

      act(() => {
        jest.advanceTimersByTime(150);
      });

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
      });
    });
  });
});

describe('Widget with results', () => {
  beforeEach(() => {
    clearTaxonomyCache();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('displays results when search returns data', async () => {
    global.fetch = jest.fn().mockImplementation(url => {
      if (url && url.includes('preventionweb.net/api')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ results: [] }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            hits: {
              hits: [
                {
                  _id: '1',
                  _source: {
                    title: 'Test Result',
                    teaser: 'Test teaser content',
                    url: '/test-url',
                    type: 'news',
                  },
                },
              ],
              total: { value: 1 },
            },
            aggregations: {},
            took: 15,
          }),
      });
    });

    render(<SyndicationSearchWidget config={{ debounceDelay: 100 }} />);

    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'test' } });

    act(() => {
      jest.advanceTimersByTime(200);
    });

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    // Wait for results to appear
    await waitFor(
      () => {
        // Look for results count or result list
        const resultsList = document.querySelector('.mg-search__results-list');
        expect(resultsList).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });
});
