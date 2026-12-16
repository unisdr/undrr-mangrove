/**
 * @file SyndicationSearchWidget.hash.test.jsx
 * @description Integration tests: the full widget reading and writing
 * facets and sort order in the URL hash.
 */

import React from 'react';
import {
  render,
  screen,
  waitFor,
  act,
  fireEvent,
} from '@testing-library/react';
import { SyndicationSearchWidget } from '../SyndicationSearchWidget';
import { clearTaxonomyCache } from '../hooks/useTaxonomies';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useTransition: () => [false, fn => fn()],
  useDeferredValue: value => value,
}));

const TERMS = {
  results: [
    { id: '12', name: 'Flood' },
    { id: '34', name: 'Drought' },
  ],
  pager: { pages: 1 },
};

function mockFetch() {
  return jest.fn(url => {
    if (String(url).includes('/api/v1/taxonomy')) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve(TERMS) });
    }
    return Promise.resolve({
      ok: true,
      json: () =>
        Promise.resolve({
          hits: { hits: [], total: { value: 0 } },
          aggregations: {},
          took: 1,
        }),
    });
  });
}

/** Parsed body of the most recent search request. */
function lastSearchBody() {
  const calls = global.fetch.mock.calls.filter(
    ([url]) => !String(url).includes('/api/v1/taxonomy')
  );
  if (calls.length === 0) return null;
  return JSON.parse(calls[calls.length - 1][1].body);
}

const CONFIG = {
  enableHashSync: true,
  debounceDelay: 0,
  defaultFilters: [{ key: '_language', value: 'en' }],
};

const chipLabels = () =>
  Array.from(document.querySelectorAll('.mg-search__filter-chip-label')).map(
    el => el.textContent
  );

let pushSpy;
let consoleError;

beforeEach(() => {
  clearTaxonomyCache();
  global.fetch = mockFetch();
  window.history.replaceState(null, '', '/search');
  pushSpy = jest.spyOn(window.history, 'pushState');
  consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  pushSpy.mockRestore();
  consoleError.mockRestore();
  window.history.replaceState(null, '', '/');
});

describe('SyndicationSearchWidget URL hash state', () => {
  it('applies filters and sort from the hash, not the defaults', async () => {
    window.history.replaceState(
      null,
      '',
      '/search#sort=newest&f.field_hazard=12&f.field_hazard=34&f.foo=bar'
    );
    render(<SyndicationSearchWidget config={CONFIG} />);

    await waitFor(() =>
      expect(chipLabels()).toEqual(expect.arrayContaining(['Flood', 'Drought']))
    );
    // The hash replaced defaultFilters, so there is no language filter
    await waitFor(() => expect(lastSearchBody()).not.toBeNull());
    const body = lastSearchBody();
    // The hash replaced defaultFilters: hazard only, no language filter,
    // and the unknown f.foo key never reached the query
    expect(body.post_filter).toEqual({
      terms: { field_hazard: ['12', '34'] },
    });
    expect(JSON.stringify(body)).not.toContain('foo');
    expect(body.sort).toEqual([{ published_at: { order: 'desc' } }]);
    expect(pushSpy).not.toHaveBeenCalled();
  });

  it('pushes a hash entry when a filter changes, and back restores it', async () => {
    window.history.replaceState(
      null,
      '',
      '/search#f.field_hazard=12&f.field_hazard=34'
    );
    render(<SyndicationSearchWidget config={CONFIG} />);
    await waitFor(() =>
      expect(chipLabels()).toEqual(expect.arrayContaining(['Flood', 'Drought']))
    );

    fireEvent.click(
      screen.getByRole('button', { name: /Remove filter: Hazard is Flood/ })
    );
    expect(pushSpy).toHaveBeenCalledTimes(1);
    expect(window.location.hash).toBe('#f.field_hazard=34');
    await waitFor(() => expect(chipLabels()).toEqual(['Drought']));

    await act(async () => {
      window.history.back();
    });
    await waitFor(() =>
      expect(chipLabels()).toEqual(expect.arrayContaining(['Flood', 'Drought']))
    );
    expect(window.location.hash).toBe('#f.field_hazard=12&f.field_hazard=34');
    expect(pushSpy).toHaveBeenCalledTimes(1);
  });

  it('loads a query containing a literal % without throwing', async () => {
    window.history.replaceState(null, '', '/search#query=100%25%20renewable');
    render(<SyndicationSearchWidget config={CONFIG} />);
    await waitFor(() =>
      expect(screen.getByRole('searchbox')).toHaveValue('100% renewable')
    );
  });

  it('uses the defaults, not the load-time hash, when re-initialised later', async () => {
    window.history.replaceState(
      null,
      '',
      '/search#f.field_hazard=12&f.field_hazard=34'
    );
    const { rerender } = render(<SyndicationSearchWidget config={CONFIG} />);
    await waitFor(() =>
      expect(chipLabels()).toEqual(expect.arrayContaining(['Flood', 'Drought']))
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Remove filter: Hazard is Flood/ })
    );
    await waitFor(() => expect(chipLabels()).toEqual(['Drought']));

    // A new defaultFilters identity re-runs INITIALIZE
    rerender(
      <SyndicationSearchWidget
        config={{ ...CONFIG, defaultFilters: [...CONFIG.defaultFilters] }}
      />
    );
    await waitFor(() => expect(chipLabels()).toEqual([]));
    await waitFor(() =>
      expect(lastSearchBody().post_filter).toEqual({
        term: { _language: 'en' },
      })
    );
  });

  it('keeps shared-link event sorts available after choosing a different sort', async () => {
    window.history.replaceState(null, '', '/search#sort=eventDateAsc');
    render(<SyndicationSearchWidget config={CONFIG} />);
    await waitFor(() =>
      expect(lastSearchBody()?.sort[0]).toHaveProperty('event_start')
    );

    fireEvent.click(screen.getByRole('button', { name: 'Sort' }));
    fireEvent.click(screen.getByRole('option', { name: 'Newest' }));
    await waitFor(() =>
      expect(lastSearchBody()?.sort).toEqual([
        { published_at: { order: 'desc' } },
      ])
    );
    expect(window.location.hash).toContain('sort=newest');

    fireEvent.click(screen.getByRole('button', { name: 'Sort' }));
    expect(
      screen.getByRole('option', { name: 'Event date (earliest first)' })
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('option', { name: 'Event date (latest first)' })
    );
    await waitFor(() =>
      expect(lastSearchBody()?.sort[0].event_start.order).toBe('desc')
    );
    expect(window.location.hash).toContain('sort=eventDateDesc');
  });
});

it('groups a URL-restored subtype missing from the response beside its parent', async () => {
  const baseFetch = mockFetch();
  global.fetch = jest.fn(url =>
    String(url).includes('/api/v1/taxonomy')
      ? baseFetch(url)
      : Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              hits: { hits: [], total: { value: 10 } },
              aggregations: {
                type: {
                  buckets: [
                    { key: 'news', doc_count: 10 },
                    { key: 'publication', doc_count: 5 },
                  ],
                },
                field_news_type: { buckets: [{ key: '751', doc_count: 8 }] },
              },
            }),
        })
  );
  window.history.replaceState(
    null,
    '',
    '/search#query=climate&f.type=field_news_type%3A754'
  );
  render(<SyndicationSearchWidget config={CONFIG} />);
  await waitFor(() => expect(chipLabels()).toContain('News: Feature'));
  const trigger = document.querySelector('[data-facet-key="type"] button');
  fireEvent.click(trigger);
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(4));
  expect(
    Array.from(
      document.querySelectorAll('[role="option"] .mg-select__option-label')
    ).map(el => el.textContent)
  ).toEqual(['News', 'Update', 'News: Feature', 'Publication']);
  const restored = screen.getByRole('option', { name: /News: Feature/ });
  expect(restored).toHaveAttribute('aria-selected', 'true');
  expect(restored).toHaveClass('mg-select__option--subtype');
  fireEvent.click(restored);
  expect(chipLabels()).not.toContain('News: Feature');
});

describe('optional direct taxonomy matching', () => {
  const config = {
    ...CONFIG,
    directMatchFields: { field_hazard: 'field_hazard_direct' },
    customFilters: ['field_country_region:70'],
  };
  const toggle = () =>
    screen.getByRole('checkbox', { name: 'Include child terms' });

  it('switches the index field and counts, keeps fixed filters and restores via browser history', async () => {
    window.history.replaceState(null, '', '/search#page=2&f.field_hazard=12');
    render(<SyndicationSearchWidget config={config} />);
    await waitFor(() => expect(toggle()).toBeChecked());
    await waitFor(() => expect(lastSearchBody()?.from).toBeGreaterThan(0));
    fireEvent.click(toggle());
    await waitFor(() =>
      expect(lastSearchBody()?.post_filter).toEqual({
        term: { field_hazard_direct: '12' },
      })
    );
    const body = lastSearchBody();
    expect(body.from).toBe(0);
    expect(body.aggs.field_hazard.terms.field).toBe('field_hazard_direct');
    expect(body.query.function_score.query.bool.filter).toContainEqual({
      query_string: { query: 'field_country_region:70' },
    });
    expect(chipLabels()).toEqual(['Flood (Directly tagged only)']);
    expect(window.location.hash).toBe(
      '#f.field_hazard=12&direct.field_hazard=1'
    );
    await act(async () => window.history.back());
    await waitFor(() => expect(toggle()).toBeChecked());
    await waitFor(() =>
      expect(lastSearchBody()?.post_filter).toEqual({
        term: { field_hazard: '12' },
      })
    );
    expect(lastSearchBody().aggs.field_hazard.terms.field).toBe('field_hazard');
  });

  it('reapplies the direct mode on manual hash edits and drops it on clear all', async () => {
    render(<SyndicationSearchWidget config={config} />);
    await waitFor(() =>
      expect(lastSearchBody()?.post_filter).toEqual({
        term: { _language: 'en' },
      })
    );
    await act(async () => {
      window.location.hash =
        '#f.field_hazard=12&f.field_hazard=34&direct.field_hazard=1&op.field_hazard=AND';
    });
    await waitFor(() =>
      expect(lastSearchBody()?.post_filter).toEqual({
        bool: {
          must: [
            { term: { field_hazard_direct: '12' } },
            { term: { field_hazard_direct: '34' } },
          ],
        },
      })
    );
    expect(toggle()).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: /clear all/i }));
    await waitFor(() =>
      expect(lastSearchBody()?.post_filter).toEqual({
        term: { _language: 'en' },
      })
    );
    expect(window.location.hash).toBe('');
    expect(chipLabels()).toEqual([]);
  });

  it('accepts a direct link to selected defaults and clears the mode with the last chip', async () => {
    window.history.replaceState(
      null,
      '',
      '/search#f.field_hazard=12&direct.field_hazard=1'
    );
    render(
      <SyndicationSearchWidget
        config={{
          ...config,
          defaultFilters: [{ key: 'field_hazard', value: '12' }],
        }}
      />
    );
    const remove = await screen.findByRole('button', {
      name: /Flood \(Directly tagged only\)/,
    });
    expect(toggle()).not.toBeChecked();
    await waitFor(() =>
      expect(lastSearchBody()?.post_filter).toEqual({
        term: { field_hazard_direct: '12' },
      })
    );
    fireEvent.click(remove);
    await waitFor(() => expect(lastSearchBody()?.post_filter).toBeUndefined());
    expect(window.location.hash).toBe('');
    expect(chipLabels()).toEqual([]);
  });

  it.each([
    CONFIG,
    { ...config, visibleFilters: { field_hazard: false } },
    { ...config, facets: false },
  ])(
    'ignores a direct mode in the URL unless the host offers it',
    async settings => {
      window.history.replaceState(
        null,
        '',
        '/search#f.field_hazard=12&direct.field_hazard=1'
      );
      render(<SyndicationSearchWidget config={settings} />);
      await waitFor(() =>
        expect(lastSearchBody()?.post_filter).toEqual({
          term: { field_hazard: '12' },
        })
      );
      expect(
        screen.queryByRole('checkbox', { name: 'Include child terms' })
      ).toBeNull();
      expect(window.location.hash).toBe('#f.field_hazard=12');
    }
  );
});
