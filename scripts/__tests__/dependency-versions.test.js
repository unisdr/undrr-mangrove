/** @jest-environment node */
const {
  checkDependencyVersions,
  checkPatchResolutions,
} = require('../lib/dependency-versions.cjs');
const YAML = require('yaml');

function fixture(entries = {}) {
  return Object.fromEntries(
    Object.entries({
      react: ['19.3.1'],
      'react-dom': ['19.3.1'],
      storybook: ['10.6.3'],
      '@storybook/cli': ['10.6.3'],
      '@storybook/addon-vitest': ['10.6.3'],
      '@storybook/global': ['5.0.0'],
      '@storybook/icons': ['2.0.2'],
      ...entries,
    }).flatMap(([name, versions]) =>
      versions.map(version => [
        `${name}@npm:${version}`,
        { version, resolution: `${name}@npm:${version}` },
      ])
    )
  );
}

test('accepts aligned frameworks and independently versioned Storybook helpers', () => {
  expect(checkDependencyVersions(fixture())).toEqual([]);
});

test('rejects an old nested React copy even when the root version is current', () => {
  expect(
    checkDependencyVersions(fixture({ react: ['19.3.0', '19.3.1'] }))
  ).toContain('react: expected one locked version, found 19.3.0, 19.3.1.');
});

test('rejects different React and React DOM versions', () => {
  expect(
    checkDependencyVersions(fixture({ 'react-dom': ['19.3.0'] }))
  ).toContain('React (19.3.1) and React DOM (19.3.0) must match.');
});

test('rejects missing framework lockfile records', () => {
  expect(checkDependencyVersions(fixture({ storybook: [] }))).toContain(
    'storybook: expected one locked version, found none.'
  );
});

test('rejects the old Storybook core left by a nested CLI dependency', () => {
  expect(
    checkDependencyVersions(fixture({ storybook: ['10.6.1', '10.6.3'] }))
  ).toContain('storybook: expected one locked version, found 10.6.1, 10.6.3.');
});

test.each([
  '@storybook/cli',
  '@storybook/addon-vitest',
  'eslint-plugin-storybook',
])('rejects %s out of alignment with the core', name => {
  expect(
    checkDependencyVersions(fixture({ [name]: ['10.6.1', '10.6.3'] }))
  ).toContain(`${name}: locked 10.6.1, 10.6.3; align with storybook 10.6.3.`);
});

describe('checkPatchResolutions', () => {
  // Entries copied from main's yarn.lock (dependency lists trimmed) and from
  // #1602's yarn.lock, which dropped both patches. They are parsed the way
  // scripts/check-dependency-versions.mjs parses the real lockfile.
  const lockfile = body =>
    YAML.parse(`__metadata:\n  version: 8\n  cacheKey: 10c0\n\n${body}`);
  const storybookPatch =
    'patch:storybook@npm%3A11.0.3#~/.yarn/patches/storybook-npm-11.0.3-bookmarked-controls.patch';
  const reactPatch =
    'patch:@storybook/react@npm%3A11.0.3#~/.yarn/patches/@storybook-react-npm-11.0.3-bookmarked-controls.patch';
  const resolutions = {
    dompurify: '^3.5.1',
    'minimatch@^9.0.0': '^11.0.0',
    'storybook@npm:11.0.3': storybookPatch,
    '@storybook/react@npm:11.0.3': reactPatch,
  };
  const patched = lockfile(`
"@storybook/react@npm:11.0.3":
  version: 11.0.3
  resolution: "@storybook/react@npm:11.0.3"
  languageName: node
  linkType: hard

"@storybook/react@patch:@storybook/react@npm%3A11.0.3#~/.yarn/patches/@storybook-react-npm-11.0.3-bookmarked-controls.patch":
  version: 11.0.3
  resolution: "@storybook/react@patch:@storybook/react@npm%3A11.0.3#~/.yarn/patches/@storybook-react-npm-11.0.3-bookmarked-controls.patch::version=11.0.3&hash=00ae7a"
  languageName: node
  linkType: hard

"resolve@patch:resolve@npm%3A^1.19.0#optional!builtin<compat/resolve>, resolve@patch:resolve@npm%3A^1.22.4#optional!builtin<compat/resolve>":
  version: 1.22.11
  resolution: "resolve@patch:resolve@npm%3A1.22.11#optional!builtin<compat/resolve>::version=1.22.11&hash=9bd1a5"
  languageName: node
  linkType: hard

"storybook@npm:11.0.3":
  version: 11.0.3
  resolution: "storybook@npm:11.0.3"
  languageName: node
  linkType: hard

"storybook@patch:storybook@npm%3A11.0.3#~/.yarn/patches/storybook-npm-11.0.3-bookmarked-controls.patch":
  version: 11.0.3
  resolution: "storybook@patch:storybook@npm%3A11.0.3#~/.yarn/patches/storybook-npm-11.0.3-bookmarked-controls.patch::version=11.0.3&hash=971c1d"
  languageName: node
  linkType: hard
`);

  test('accepts the patches that main applies', () => {
    expect(checkPatchResolutions(resolutions, patched)).toEqual([]);
  });

  test('rejects the patches that #1602 dropped, naming the locked version', () => {
    const dropped = lockfile(`
"@storybook/react@npm:11.0.6":
  version: 11.0.6
  resolution: "@storybook/react@npm:11.0.6"
  languageName: node
  linkType: hard

"storybook@npm:11.0.6":
  version: 11.0.6
  resolution: "storybook@npm:11.0.6"
  languageName: node
  linkType: hard
`);
    expect(checkPatchResolutions(resolutions, dropped)).toEqual([
      'storybook@npm:11.0.3: the patch ~/.yarn/patches/storybook-npm-11.0.3-bookmarked-controls.patch is no longer applied; storybook is locked at 11.0.6. Port the patch to that version or remove it deliberately.',
      '@storybook/react@npm:11.0.3: the patch ~/.yarn/patches/@storybook-react-npm-11.0.3-bookmarked-controls.patch is no longer applied; @storybook/react is locked at 11.0.6. Port the patch to that version or remove it deliberately.',
    ]);
  });

  test('accepts a patch descriptor inside a combined lockfile key', () => {
    const combined = lockfile(`
"storybook@patch:storybook@npm%3A11.0.3#~/.yarn/patches/storybook-npm-11.0.3-bookmarked-controls.patch, storybook@patch:storybook@npm%3A^11.0.3#~/.yarn/patches/storybook-npm-11.0.3-bookmarked-controls.patch":
  version: 11.0.3
  resolution: "storybook@patch:storybook@npm%3A11.0.3#~/.yarn/patches/storybook-npm-11.0.3-bookmarked-controls.patch::version=11.0.3&hash=971c1d"
  languageName: node
  linkType: hard
`);
    expect(
      checkPatchResolutions(
        { 'storybook@npm:11.0.3': storybookPatch },
        combined
      )
    ).toEqual([]);
  });

  // Yarn 4.19 output for resolutions spelled in other valid ways: a path
  // relative to the project gains a `::locator=` suffix in the key, and an
  // unencoded or protocol-less source is encoded only in `resolution`.
  test.each([
    [
      'a relative patch path',
      { 'is-number@npm:7.0.0': 'patch:is-number@npm%3A7.0.0#patches/x.patch' },
      `"is-number@patch:is-number@npm%3A7.0.0#patches/x.patch::locator=exp%40workspace%3A.":
  version: 7.0.0
  resolution: "is-number@patch:is-number@npm%3A7.0.0#patches/x.patch::version=7.0.0&hash=e2e55c&locator=exp%40workspace%3A."`,
    ],
    [
      'an unencoded source and ./ path',
      { 'is-number@npm:7.0.0': 'patch:is-number@npm:7.0.0#./patches/x.patch' },
      `"is-number@patch:is-number@npm:7.0.0#./patches/x.patch::locator=exp%40workspace%3A.":
  version: 7.0.0
  resolution: "is-number@patch:is-number@npm%3A7.0.0#./patches/x.patch::version=7.0.0&hash=e2e55c&locator=exp%40workspace%3A."`,
    ],
    [
      'a source without npm:',
      { 'is-number@npm:7.0.0': 'patch:is-number@7.0.0#~/patches/x.patch' },
      `"is-number@patch:is-number@7.0.0#~/patches/x.patch":
  version: 7.0.0
  resolution: "is-number@patch:is-number@npm%3A7.0.0#~/patches/x.patch::version=7.0.0&hash=e2e55c"`,
    ],
    [
      'a bare or glob resolution key',
      {
        'is-number': 'patch:is-number@npm%3A7.0.0#~/patches/x.patch',
        '**/is-number': 'patch:is-number@npm%3A7.0.0#~/patches/x.patch',
      },
      `"is-number@patch:is-number@npm%3A7.0.0#~/patches/x.patch":
  version: 7.0.0
  resolution: "is-number@patch:is-number@npm%3A7.0.0#~/patches/x.patch::version=7.0.0&hash=e2e55c"`,
    ],
  ])('accepts %s', (_, patchResolutions, entry) => {
    expect(checkPatchResolutions(patchResolutions, lockfile(entry))).toEqual(
      []
    );
  });

  test('does not accept the same patch file applied to another package', () => {
    const other = lockfile(`
"storybook-other@patch:storybook-other@npm%3A11.0.3#~/.yarn/patches/storybook-npm-11.0.3-bookmarked-controls.patch":
  version: 11.0.3
  resolution: "storybook-other@patch:storybook-other@npm%3A11.0.3#~/.yarn/patches/storybook-npm-11.0.3-bookmarked-controls.patch::version=11.0.3&hash=1"
`);
    expect(
      checkPatchResolutions({ 'storybook@npm:11.0.3': storybookPatch }, other)
    ).toHaveLength(1);
  });

  test('reports a patch resolution it cannot read', () => {
    expect(
      checkPatchResolutions({ storybook: 'patch:storybook' }, patched)
    ).toEqual(['storybook: cannot read the patch descriptor patch:storybook.']);
  });
});
