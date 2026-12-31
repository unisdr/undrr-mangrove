/** @jest-environment node */
const pkg = require('../../package.json');
const {
  lowestReactVersion,
  packagedComponent,
} = require('../lib/react-range.cjs');

describe('lowestReactVersion', () => {
  test('reads the lowest version from this package', () => {
    // The bundles include React 19's JSX runtime (unisdr/undrr-mangrove#1638).
    expect(lowestReactVersion(pkg.peerDependencies)).toBe('19.0.0');
  });

  test('rejects different react and react-dom ranges', () => {
    expect(() =>
      lowestReactVersion({ react: '>=19.0.0', 'react-dom': '>=18.0.0' })
    ).toThrow('must match');
  });

  test.each(['^19.0.0', '>=18.0.0 <20', '*', undefined])(
    'rejects a range it cannot test: %s',
    range => {
      expect(() =>
        lowestReactVersion({ react: range, 'react-dom': range })
      ).toThrow('Expected a React peer range');
    }
  );

  test('rejects a missing peerDependencies object', () => {
    expect(() => lowestReactVersion(undefined)).toThrow(
      'Expected a React peer range'
    );
  });
});

describe('packagedComponent', () => {
  const Component = () => null;
  const Other = () => null;

  test('prefers the export the bundle is named after', () => {
    expect(packagedComponent('Tree', { default: Other, Tree: Component })).toBe(
      Component
    );
  });

  test('falls back to the default export, then to a component export', () => {
    expect(packagedComponent('Tree', { default: Component })).toBe(Component);
    expect(
      packagedComponent('Breadcrumbs', { Breadcrumbcomponent: Component })
    ).toBe(Component);
  });

  test('accepts memo and forwardRef components', () => {
    const memo = { $$typeof: Symbol.for('react.memo') };
    expect(packagedComponent('Gallery', { Gallery: memo })).toBe(memo);
  });

  test('ignores helpers and constants', () => {
    expect(
      packagedComponent('Helpers', { getLabels: () => ({}), LABELS: {} })
    ).toBeUndefined();
  });
});
