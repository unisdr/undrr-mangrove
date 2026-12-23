/**
 * Shared chart roles: --mg-semantic-chart-category-1..3 and
 * --mg-semantic-chart-magnitude-1..5 must exist in every theme bundle.
 *
 * Applications chart against these names so the same code works in each
 * theme. Before 3.0 only Delta 2027 defined them, so a chart written for
 * Delta 2027 lost its colours everywhere else. _tokens-data-viz.scss now
 * gives every bundle Mangrove defaults on :root, and Delta 2027 keeps its own
 * values in its theme block.
 */
const path = require('path');
const sass = require('sass');

const SCSS_DIR = path.resolve(__dirname, '..');
const BUNDLES = [
  'style',
  'style-preventionweb',
  'style-irp',
  'style-mcr',
  'style-delta',
  'style-delta-2027',
  'style-arise',
  'style-all',
];
const ROLES = [
  ...[1, 2, 3].map(i => `category-${i}`),
  ...[1, 2, 3, 4, 5].map(i => `magnitude-${i}`),
];

const compiled = new Map();
function css(entry) {
  if (!compiled.has(entry)) {
    compiled.set(
      entry,
      sass.compile(path.join(SCSS_DIR, `${entry}.scss`), {
        loadPaths: [SCSS_DIR],
        silenceDeprecations: ['import'],
        logger: sass.Logger.silent,
      }).css
    );
  }
  return compiled.get(entry);
}

// The :root rule that declares the shared roles, not the first :root rule in
// the bundle.
function rootBlock(text) {
  const blocks = [...text.matchAll(/(?<![\w-]):root\s*\{([^}]*)\}/g)].map(
    match => match[1]
  );
  return blocks.find(block => block.includes('--mg-semantic-chart-')) || '';
}

describe('shared chart roles', () => {
  test.each(BUNDLES)('%s defines every role on :root', entry => {
    const block = rootBlock(css(entry));
    for (const role of ROLES) {
      expect(block).toMatch(
        new RegExp(`--mg-semantic-chart-${role}:\\s*rgb\\(var\\(--mg-dataviz-`)
      );
    }
  });

  test('the defaults point at the categorical slots and the blue ramp in order', () => {
    const block = rootBlock(css('style'));
    for (const i of [1, 2, 3]) {
      expect(block).toContain(
        `--mg-semantic-chart-category-${i}: rgb(var(--mg-dataviz-categorical-${i}))`
      );
    }
    for (const i of [1, 2, 3, 4, 5]) {
      expect(block).toContain(
        `--mg-semantic-chart-magnitude-${i}: rgb(var(--mg-dataviz-sequential-blue-${i}))`
      );
    }
  });

  test.each(['style-delta-2027', 'style-all'])(
    '%s keeps Delta 2027 values in its theme block',
    entry => {
      const block = css(entry).match(/\.mg-theme-delta-2027\s*\{([^}]*)\}/)[1];
      for (const role of ROLES) {
        expect(block).toMatch(
          new RegExp(`--mg-semantic-chart-${role}:\\s*rgb\\(\\d+ \\d+ \\d+\\)`)
        );
      }
    }
  );
});
