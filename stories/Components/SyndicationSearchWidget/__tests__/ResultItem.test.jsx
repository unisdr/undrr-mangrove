/**
 * @file ResultItem.test.jsx
 * @description Tests for the ResultItem component and swapCardVariant helper.
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import {
  ResultItem,
  swapCardVariant,
  stripHiddenTeaserFields,
} from '../components/ResultItem';

// Sample teaser HTML mimicking Elasticsearch output
const TEASER_HC = [
  '<div class="mg-card mg-card__hc mg-card-book__hc">',
  '<div class="mg-card__visual"><a href="/node/1"><img src="/image.jpg" alt="Cover" /></a></div>',
  '<div class="mg-card__content">',
  '<div class="field field--name-node-title"><a href="/node/1">Title</a></div>',
  '<div class="mg-card__date">15 Jun 2024</div>',
  '<div class="mg-card__description">Description summary text</div>',
  '</div>',
  '</div>',
].join('');

const TEASER_VC = [
  '<div class="mg-card mg-card__vc">',
  '<div class="field field--name-node-title"><a href="/node/2">Title</a></div>',
  '</div>',
].join('');

// Sample ES hit for testing
const createHit = (overrides = {}) => ({
  _id: 'test-1',
  _score: 8.5,
  _source: {
    nid: '123',
    title: 'Climate Change Report',
    url: '/node/123',
    type: 'publication',
    field_domain_access: ['www_undrr_org'],
    published_at: '2024-06-15T10:00:00Z',
    teaser: TEASER_HC,
    ...overrides,
  },
  highlight: {},
});

describe('swapCardVariant', () => {
  it('returns html unchanged for list mode', () => {
    expect(swapCardVariant(TEASER_HC, 'list')).toBe(TEASER_HC);
  });

  it('returns null/undefined unchanged', () => {
    expect(swapCardVariant(null, 'card')).toBeNull();
    expect(swapCardVariant(undefined, 'card')).toBeUndefined();
  });

  it('swaps hc classes to vc for card mode', () => {
    const result = swapCardVariant(TEASER_HC, 'card');
    expect(result).toContain('mg-card__vc');
    expect(result).not.toContain('mg-card__hc');
    expect(result).not.toContain('mg-card-book__hc');
  });

  it('swaps vc class to vc + book for card-book mode', () => {
    const result = swapCardVariant(TEASER_VC, 'card-book');
    expect(result).toContain('mg-card__vc');
    expect(result).toContain('mg-card__book');
    expect(result).not.toContain('mg-card__hc');
  });

  it('swaps hc classes to vc + book for card-book mode', () => {
    const result = swapCardVariant(TEASER_HC, 'card-book');
    expect(result).toContain('mg-card__vc');
    expect(result).toContain('mg-card__book');
    expect(result).not.toContain('mg-card__hc');
    expect(result).not.toContain('mg-card-book__hc');
  });

  it('preserves non-variant classes', () => {
    const result = swapCardVariant(TEASER_HC, 'card');
    expect(result).toContain('mg-card');
  });

  it('preserves supplied artwork URLs for card-book mode', () => {
    const html =
      '<img src="https://www.undrr.org/sites/default/files/styles/landscape_16_9/public/2023-06/photo.jpg?itok=abc">';
    const result = swapCardVariant(html, 'card-book');
    expect(result).toContain(
      '/styles/landscape_16_9/public/2023-06/photo.jpg?itok=abc'
    );
    expect(result).not.toContain('/styles/por/public/');
  });

  it('rewrites Drupal image style to landscape for card mode', () => {
    const html =
      '<img src="https://www.undrr.org/sites/default/files/styles/por/public/2023-06/photo.jpg?itok=abc">';
    const result = swapCardVariant(html, 'card');
    expect(result).toContain('/styles/landscape_16_9/public/');
    expect(result).not.toContain('/styles/por/');
  });
});

describe('stripHiddenTeaserFields', () => {
  it('returns html unchanged when visibleTeaserFields is null or empty', () => {
    expect(stripHiddenTeaserFields(TEASER_HC, null)).toBe(TEASER_HC);
    expect(stripHiddenTeaserFields(TEASER_HC, {})).toBe(TEASER_HC);
  });

  it('removes elements matching hidden field selectors', () => {
    const result = stripHiddenTeaserFields(TEASER_HC, {
      image: false,
      summary: false,
    });
    expect(result).not.toContain('mg-card__visual');
    expect(result).not.toContain('mg-card__description');
    expect(result).toContain('mg-card__date');
  });
});

describe('ResultItem', () => {
  it.each(['list', 'card', 'card-book'])(
    'renders the card directly inside the article in %s mode',
    displayMode => {
      render(<ResultItem hit={createHit()} displayMode={displayMode} />);

      const article = screen.getByRole('article');
      expect(article).toHaveAttribute('data-result-type', 'publication');
      expect(article.children).toHaveLength(1);
      expect(article.firstElementChild).toHaveClass('mg-card');
    }
  );

  it('preserves the scoring panel alongside teaser HTML when metrics are enabled', () => {
    render(<ResultItem hit={createHit()} showMetrics />);

    const article = screen.getByRole('article');
    expect(
      article.querySelector('.mg-search__result-metrics')
    ).toBeInTheDocument();
    expect(article.querySelector('.mg-card')).toBeInTheDocument();
    expect(screen.getByText('Title')).toHaveAttribute(
      'href',
      'https://www.undrr.org/node/1'
    );
  });

  it('renders teaser HTML with card class swap for card mode', () => {
    render(<ResultItem hit={createHit()} displayMode="card" />);

    const wrapper = screen.getByRole('article');
    const inner = wrapper.querySelector('[class*="mg-card"]');
    expect(inner.className).toContain('mg-card__vc');
    expect(inner.className).not.toContain('mg-card__hc');
  });

  it('renders teaser HTML with vertical book classes for card-book mode', () => {
    render(<ResultItem hit={createHit()} displayMode="card-book" />);

    const wrapper = screen.getByRole('article');
    const inner = wrapper.querySelector('[class*="mg-card"]');
    expect(inner.className).toContain('mg-card__vc');
    expect(inner.className).toContain('mg-card__book');
    expect(inner.className).not.toContain('mg-card__hc');
  });

  it('leaves teaser HTML unchanged for list mode', () => {
    render(<ResultItem hit={createHit()} displayMode="list" />);

    const wrapper = screen.getByRole('article');
    const inner = wrapper.querySelector('[class*="mg-card"]');
    // Original teaser has hc classes, should remain
    expect(inner.className).toContain('mg-card__hc');
    expect(inner.className).toContain('mg-card-book__hc');
  });

  it('defaults to list display mode', () => {
    render(<ResultItem hit={createHit()} />);

    const wrapper = screen.getByRole('article');
    const inner = wrapper.querySelector('[class*="mg-card"]');
    // Default list mode: original teaser classes preserved
    expect(inner.className).toContain('mg-card__hc');
  });

  it('resolves ARISE teaser links and images against the public domain', () => {
    const hit = createHit({
      field_domain_access: ['ariseglobalnetwork_org'],
      teaser:
        '<a href="/node/106255?lang=en">Guidelines</a>' +
        '<img src="/sites/default/files/cover.jpg?itok=abc" alt="Cover" />',
    });
    render(<ResultItem hit={hit} displayMode="card" />);

    expect(screen.getByRole('link', { name: 'Guidelines' })).toHaveAttribute(
      'href',
      'https://www.ariseglobalnetwork.org/node/106255?lang=en'
    );
    expect(screen.getByRole('img', { name: 'Cover' })).toHaveAttribute(
      'src',
      'https://www.ariseglobalnetwork.org/sites/default/files/cover.jpg?itok=abc'
    );
  });

  it('injects domain label into teaser HTML', () => {
    render(<ResultItem hit={createHit()} />);

    expect(screen.getByText('www.undrr.org')).toBeInTheDocument();
  });

  it('strips hidden fields programmatically from teaser HTML when visibleTeaserFields is passed', () => {
    render(
      <ResultItem
        hit={createHit()}
        visibleTeaserFields={{ image: false, summary: false, date: false }}
      />
    );

    const wrapper = screen.getByRole('article');
    expect(wrapper.querySelector('.mg-card__visual')).toBeNull();
    expect(wrapper.querySelector('.mg-card__description')).toBeNull();
    expect(wrapper.querySelector('.mg-card__date')).toBeNull();
  });

  it('renders fallback mode respecting visibleTeaserFields', () => {
    const hitWithoutTeaser = createHit({
      teaser: null,
      published_at: '2024-06-15T10:00:00Z',
    });

    render(
      <ResultItem
        hit={hitWithoutTeaser}
        visibleTeaserFields={{ date: false, siteName: false }}
      />
    );

    expect(screen.queryByText('15 Jun 2024')).toBeNull();
    expect(screen.queryByText('UNDRR.org')).toBeNull();
  });

  describe('fallback date', () => {
    // 2025-11-12T12:00:00Z and 2025-11-14T12:00:00Z: Search API indexes
    // date-only values at 12:00 UTC, as Unix seconds wrapped in an array.
    const NOV_12 = 1762948800;
    const NOV_14 = 1763121600;

    const renderFallback = (overrides, yearField = 'published_at') => {
      const { container } = render(
        <ResultItem
          hit={createHit({ teaser: null, ...overrides })}
          yearField={yearField}
        />
      );
      return container.querySelector('time.mg-search__result-date');
    };

    it('reads published_at as Unix seconds in an array', () => {
      const time = renderFallback({ published_at: [1718445600] });
      expect(time).toHaveTextContent('Jun 15, 2024');
      expect(time).toHaveAttribute('dateTime', '2024-06-15T10:00:00.000Z');
    });

    it('shows the event start date for a one-day event', () => {
      const time = renderFallback({
        type: ['event'],
        published_at: [1718445600],
        event_start: [NOV_12],
        event_end: [NOV_12],
      });
      expect(time).toHaveTextContent('Nov 12, 2025');
      expect(time).toHaveAttribute('dateTime', '2025-11-12');
    });

    it('shows a start to end range when the event spans several days', () => {
      const time = renderFallback({
        type: 'conference_event',
        published_at: [1718445600],
        event_start: [NOV_12],
        event_end: [NOV_14],
      });
      expect(time.textContent).toMatch(/Nov 12\s*–\s*14, 2025/);
      expect(time).toHaveAttribute('dateTime', '2025-11-12');
    });

    it('falls back to published_at for an event without event_start', () => {
      const time = renderFallback({
        type: 'event',
        published_at: [1718445600],
      });
      expect(time).toHaveTextContent('Jun 15, 2024');
    });

    it('ignores event dates on other content types', () => {
      const time = renderFallback({
        type: 'news',
        published_at: [1718445600],
        event_start: [NOV_12],
      });
      expect(time).toHaveTextContent('Jun 15, 2024');
    });

    it('omits the date when published_at is unusable', () => {
      expect(renderFallback({ published_at: ['not a date'] })).toBeNull();
    });

    it("shows a publication's editorial year without inventing a January 1 date", () => {
      const time = renderFallback(
        {
          display_date: ['2020-01-01T12:00:00Z'],
          display_date_precision: ['year'],
          published_at: '2026-05-01T10:00:00Z',
        },
        'display_date'
      );
      expect(time).toHaveTextContent(/^2020$/);
      expect(time).toHaveAttribute('dateTime', '2020');
    });

    it('shows the release date supplied for news rather than its CMS timestamp', () => {
      const time = renderFallback(
        {
          type: 'news',
          display_date: ['2020-12-31T12:00:00Z'],
          display_date_precision: ['day'],
          published_at: '2026-05-01T10:00:00Z',
        },
        'display_date'
      );
      expect(time).toHaveTextContent('Dec 31, 2020');
      expect(time).toHaveAttribute('dateTime', '2020-12-31');
    });

    it('keeps the indexed reader-facing date as the start of an event range', () => {
      const time = renderFallback(
        {
          type: 'event',
          display_date: [NOV_12],
          event_end: [NOV_14],
        },
        'display_date'
      );
      expect(time.textContent).toMatch(/Nov 12\s*–\s*14, 2025/);
    });

    it('keeps both ends of a public event range before 1970', () => {
      const time = renderFallback(
        {
          type: 'event',
          display_date: [Date.parse('1965-01-01T12:00:00Z') / 1000],
          display_date_precision: ['day'],
          event_end: [Date.parse('1965-01-03T12:00:00Z') / 1000],
        },
        'display_date'
      );
      expect(time.textContent).toMatch(/Jan 1\s*–\s*3, 1965/);
      expect(time).toHaveAttribute('dateTime', '1965-01-01');
    });

    it.each(['publication', 'news', 'event'])(
      'leaves an absent public date absent for %s',
      type => {
        expect(
          renderFallback(
            {
              type,
              display_date: undefined,
              event_start: [NOV_12],
              published_at: [1718445600],
            },
            'display_date'
          )
        ).toBeNull();
      }
    );

    it('renders historical publication years returned as negative Unix seconds', () => {
      const time = renderFallback(
        {
          display_date: [-315576000],
          display_date_precision: ['year'],
        },
        'display_date'
      );
      expect(time).toHaveTextContent(/^1960$/);
      expect(time).toHaveAttribute('dateTime', '1960');
    });
  });

  it('resolves ARISE teaser links and images on the canonical domain', () => {
    const ariseTeaser = [
      '<div class="mg-card mg-card__hc">',
      '<div class="field field--name-node-title"><a href="/node/106255?source=arise">ARISE update</a></div>',
      '<div class="mg-card__visual"><img src="/sites/default/files/styles/teaser/public/2026-10/arise.jpg?itok=abc123" alt="ARISE" /></div>',
      '</div>',
    ].join('');

    render(
      <ResultItem
        hit={createHit({
          type: 'news',
          url: '/node/106255?source=arise',
          field_domain_access: ['ariseglobalnetwork_org'],
          teaser: ariseTeaser,
        })}
      />
    );

    expect(screen.getByRole('link', { name: 'ARISE update' })).toHaveAttribute(
      'href',
      'https://www.ariseglobalnetwork.org/node/106255?source=arise'
    );
    expect(screen.getByRole('img', { name: 'ARISE' })).toHaveAttribute(
      'src',
      'https://www.ariseglobalnetwork.org/sites/default/files/styles/teaser/public/2026-10/arise.jpg?itok=abc123'
    );
  });

  it('renders error state when domain is missing', () => {
    render(<ResultItem hit={createHit({ field_domain_access: undefined })} />);

    expect(screen.getByText(/currently unavailable/)).toBeInTheDocument();
  });

  it('routes organization results through PreventionWeb regardless of field_domain_access', () => {
    // Organizations are indexed against every domain; field_domain_access[0]
    // is arbitrary (often alphabetically first, e.g. AFRP). Organizations are
    // served authoritatively only through PreventionWeb. See undrr/web-backlog#2906.
    const orgTeaser = [
      '<div class="mg-card mg-card__hc">',
      '<div class="field field--name-node-title"><a href="/node/456">Org</a></div>',
      '</div>',
    ].join('');
    render(
      <ResultItem
        hit={createHit({
          type: 'organization',
          field_domain_access: ['afrp_undrr_org'],
          teaser: orgTeaser,
        })}
      />
    );

    const link = screen.getByRole('link', { name: 'Org' });
    expect(link.getAttribute('href')).toBe(
      'https://www.preventionweb.net/node/456'
    );
  });
});
