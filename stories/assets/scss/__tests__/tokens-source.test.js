/**
 * Design-token source contract.
 *
 * `tokens/*.tokens.json` is the single source every brand is built from;
 * `scripts/build-tokens.cjs` emits the Sass partials Mangrove's own stylesheet
 * compiles against. Three ways that can rot, all silent:
 *
 *   1. someone edits a generated partial, or edits a token source without
 *      rebuilding, so the working copy the SCSS compiles against and the source
 *      disagree. The partials are build output and are not committed, so this
 *      no longer guards a file in the repo; it guards the tree the rest of the
 *      suite — and `yarn storybook` — actually compiles. Jest's globalSetup
 *      writes them only when they are MISSING, precisely so a stale one still
 *      fails here instead of being repaired behind the developer's back;
 *   2. someone re-hardcodes a brand value into a hand-written Sass file,
 *      which is exactly how _theme-delta.scss came to hold a second,
 *      independent copy of the DELTA brand;
 *   3. the generated partials are build output and are not committed, so
 *      nothing in the repository records what the generator produces. On a
 *      fresh clone — every CI run — globalSetup writes the partials from
 *      `build()`, and comparing `build()` to them compares the generator to
 *      itself. tokens/output-baseline.json is the committed digest that makes
 *      "the generator's output moved" fail somewhere;
 *   4. the generator quietly produces wrong output instead of failing —
 *      the failure mode the whole architecture exists to prevent. The
 *      second half of this file mutation-tests each guard, because a guard
 *      nobody has watched fail is not a guard.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../../..');
const {
  build,
  buildTokensDictionary,
  TokenError,
  baselineOf,
  readBaseline,
} = require(path.join(ROOT, 'scripts/build-tokens.cjs'));

const BRANDS = [
  'mangrove',
  'preventionweb',
  'irp',
  'mcr',
  'delta',
  'delta-2027',
  'arise',
];

describe('design-token generator', () => {
  test('generated Sass partials are up to date with the token sources', () => {
    const stale = [];
    for (const [relative, expected] of build()) {
      const absolute = path.join(ROOT, relative);
      const actual = fs.existsSync(absolute)
        ? fs.readFileSync(absolute, 'utf8')
        : null;
      if (actual !== expected) stale.push(relative);
    }

    // Run `yarn build:tokens` to fix. (A partial that is absent entirely
    // cannot reach here: globalSetup generates missing ones before any suite
    // runs, so a fresh clone starts from an up-to-date tree.)
    expect(stale).toEqual([]);
  });

  test('emitted bytes match the committed baseline', () => {
    // The stale-partial test above cannot catch this. On a fresh clone the
    // partials are written from `build()` by globalSetup, so it compares the
    // generator to its own output. This compares it to a digest committed at
    // the time the output was last reviewed.
    const baseline = readBaseline();
    const actual = baselineOf(build());
    expect(actual.algorithm).toBe(baseline.algorithm);

    const moved = [];
    for (const name of new Set([
      ...Object.keys(baseline.files),
      ...Object.keys(actual.files),
    ])) {
      if (baseline.files[name] === actual.files[name]) continue;
      if (!baseline.files[name])
        moved.push(`${name} — emitted, not in the baseline`);
      else if (!actual.files[name])
        moved.push(`${name} — in the baseline, no longer emitted`);
      else moved.push(`${name} — different bytes`);
    }

    const report = moved.length
      ? [
          'The generator no longer emits what tokens/output-baseline.json records:',
          ...moved.sort().map(line => `  ${line}`),
          '',
          'If a tokens/*.tokens.json change caused this, it is expected. Regenerate the',
          'partials and the baseline together, in that same commit:',
          '',
          '    yarn build:tokens',
          '    node scripts/build-tokens.cjs --baseline',
          '',
          'and review the resulting diff of stories/assets/scss/generated/.',
          '',
          'If nothing in tokens/ changed, then scripts/build-tokens.cjs changed',
          'what it produces — that is the regression this test exists to catch.',
        ].join('\n')
      : '';
    expect(report).toBe('');
  });

  test('emits one partial per distributed brand', () => {
    expect([...build().keys()].sort()).toEqual(
      BRANDS.map(
        brand => `stories/assets/scss/generated/_tokens-${brand}.scss`
      ).sort()
    );
  });

  test('generated partials warn against hand-editing and name the command', () => {
    for (const [relative, contents] of build()) {
      expect(contents).toContain('GENERATED FILE — DO NOT EDIT.');
      expect(contents).toContain('Regenerate: yarn build:tokens');
      expect(fs.readFileSync(path.join(ROOT, relative), 'utf8')).toContain(
        'GENERATED FILE — DO NOT EDIT.'
      );
    }
  });

  test('writes are idempotent: a second build changes no bytes', () => {
    // Generated output sits inside webpack's watch scope. Rewriting identical
    // bytes bumps mtime, rebuilds, and invalidates the chunk hash held by any
    // open Storybook tab.
    const first = build();
    const second = build();
    for (const [relative, contents] of first) {
      expect(second.get(relative)).toBe(contents);
    }
  });

  test('$description reasoning survives into the generated files', () => {
    // These record real decisions — a hover step that is deliberately lighter
    // than its base, and a deliberate WCAG divergence. Losing them would make
    // the next reader "fix" them.
    const delta = build().get(
      'stories/assets/scss/generated/_tokens-delta.scss'
    );
    expect(delta).toContain('LIGHTER than the base colour');
    expect(delta).toContain('#006968 is 6.52:1');
  });

  test('every brand emits each token in the same shape as the base', () => {
    // One stylesheet serves every brand, so a component paints a token the
    // same way whichever theme is active. If the base emits channels and a
    // brand emits a complete colour, rgb(var(--x)) becomes rgb(rgb(...)) and
    // the browser drops the declaration; the reverse drops var(--x) used as a
    // colour. DELTA did the first with --mg-color-hero--tertiary, so
    // .mg-cta--tertiary and the tertiary HubHeader lost their dark surface and
    // kept their white text (#1606). Aliases are followed through the brand's
    // own overrides, because a var() is only as good as what it points at.
    const declarations = contents => {
      const out = {};
      const code = contents.replace(/\/\/[^\n]*/g, '');
      for (const m of code.matchAll(/^\s+(--mg-[a-z0-9-]+): (.+);$/gm))
        out[m[1]] = m[2];
      return out;
    };
    const shape = (value, tokens, seen = new Set()) => {
      const alias = value.match(/^var\((--mg-[a-z0-9-]+)\)$/);
      if (alias) {
        if (seen.has(alias[1]) || !(alias[1] in tokens)) return 'unresolved';
        seen.add(alias[1]);
        return shape(tokens[alias[1]], tokens, seen);
      }
      if (/^\d+ \d+ \d+$/.test(value)) return 'channels';
      // `none` and `transparent` are complete values too: tab.scss paints
      // var(--mg-color-tabbar-background) through the `background` shorthand.
      if (
        /^(?:rgb|rgba|hsl|oklch|oklab|lab|lch|color-mix|color)\(|^#|^(?:none|transparent|currentcolor)$/i.test(
          value
        )
      )
        return 'colour';
      return 'other';
    };

    // Known mismatches, each a live bug waiting on a decision. An entry here
    // must still mismatch, so fixing one fails this test until it is removed.
    const KNOWN = new Set();

    const partials = build();
    const base = declarations(
      partials.get('stories/assets/scss/generated/_tokens-mangrove.scss')
    );
    const mismatches = [];
    for (const [file, contents] of partials) {
      const brand = path.basename(file).match(/^_tokens-(.+)\.scss$/)[1];
      if (brand === 'mangrove') continue;
      const own = declarations(contents);
      const merged = { ...base, ...own };
      for (const name of Object.keys(own)) {
        if (!(name in base)) continue;
        const expected = shape(base[name], base);
        const actual = shape(own[name], merged);
        if (expected !== actual)
          mismatches.push(
            `${brand} ${name}: ${own[name]} is ${actual}, base is ${expected}`
          );
      }
    }

    const key = line => line.slice(0, line.indexOf(':'));
    expect(mismatches.filter(line => !KNOWN.has(key(line)))).toEqual([]);
    expect([...KNOWN].filter(k => !mismatches.some(l => key(l) === k))).toEqual(
      []
    );
  });

  test('no hand-written Sass re-hardcodes a generated brand value', () => {
    const literals = [];
    for (const contents of build().values()) {
      for (const match of contents.matchAll(
        /^(?:\$|\s+--)[a-z0-9_-]+: (.+);$/gim
      )) {
        // Channel triplets and rgb() values are distinctive enough to match
        // literally; a bare "1rem" would not be.
        if (/^\d+ \d+ \d+$|^rgb\(\d/.test(match[1])) literals.push(match[1]);
      }
    }
    expect(literals.length).toBeGreaterThan(10);

    // Scoped to the hand-written theme files, which are where the duplication
    // actually happened: _theme-delta.scss held an independent copy of the
    // DELTA brand alongside the generated one. (_tokens-data-viz.scss does
    // re-state neutral and DELTA channel values; that palette is a separate
    // concern and is not migrated here.)
    const hardcoded = [];
    const guarded = [
      ...['preventionweb', 'irp', 'mcr', 'delta', 'delta-2027', 'arise'].map(
        brand => `stories/assets/scss/_theme-${brand}.scss`
      ),
      'stories/assets/scss/_tokens-tabs.scss',
      'stories/assets/scss/_variables.scss',
    ];
    for (const relative of guarded) {
      const contents = fs.readFileSync(path.join(ROOT, relative), 'utf8');
      for (const value of literals) {
        // Anchored: a bare substring search matches "0 0 0" inside a
        // box-shadow offset list and reports a duplication that is not one.
        const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (
          new RegExp(`(?::\\s*|\\(\\s*)${escaped}\\s*(?:[;)]|/)`).test(contents)
        ) {
          hardcoded.push(`${relative}: ${value}`);
        }
      }
    }

    expect(hardcoded).toEqual([]);
  });
});

/**
 * Mutation tests for the loud-failure guards. Each writes a deliberately
 * broken token source into a temporary directory and asserts the generator
 * refuses it rather than emitting something plausible-looking.
 */
describe('the generator fails loudly', () => {
  let dir;

  const BASE = `
$brand: { id: mangrove, base: true, title: Base, selector: ':root' }
color:
  $type: color
  neutral-0: { $value: '#ffffff' }
  interactive: { $value: '{color.neutral-0}' }
`;
  const DEFAULT_BRAND = `
$brand: { id: undrr, output: mangrove, default: true, title: UNDRR, selector: ':root' }
color:
  $type: color
  blue-900: { $value: '#004f91' }
  interactive: { $value: '{color.blue-900}' }
`;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mg-tokens-'));
    fs.writeFileSync(path.join(dir, 'mangrove.yaml'), BASE);
    fs.writeFileSync(path.join(dir, 'undrr.yaml'), DEFAULT_BRAND);
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  const write = (name, body) => fs.writeFileSync(path.join(dir, name), body);
  const run = () => () => build({ tokensDir: dir, legacyYaml: true });

  test('the fixture itself builds, so every failure below is the mutation', () => {
    expect(run()).not.toThrow();
  });

  test('a YAML source outside the legacy fixtures', () => {
    // A theme file merged forward from 2.x arrives as YAML. Without this
    // guard it would build cleanly and emit the inherited values instead of
    // its own.
    expect(() => build({ tokensDir: dir })).toThrow(
      /tokens\/mangrove\.yaml, tokens\/undrr\.yaml: YAML token sources are not supported in Mangrove 3/
    );
    expect(() => build({ tokensDir: dir })).toThrow(TokenError);
  });

  test('unknown reference', () => {
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
color: { $type: color, tag: { $value: '{color.nope}' } }`
    );
    expect(run()).toThrow(/references unknown token "\{color\.nope\}"/);
    expect(run()).toThrow(TokenError);
  });

  test('circular reference', () => {
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
color:
  $type: color
  a: { $value: '{color.b}' }
  b: { $value: '{color.a}' }`
    );
    expect(run()).toThrow(/circular reference/);
  });

  test('duplicate output name across brands', () => {
    write(
      'x.yaml',
      `$brand: { id: x, output: shared, title: X, selector: '.x' }
color: { $type: color, tag: { $value: '{color.interactive}' } }`
    );
    write(
      'y.yaml',
      `$brand: { id: y, output: shared, title: Y, selector: '.y' }
color: { $type: color, tag: { $value: '{color.interactive}' } }`
    );
    expect(run()).toThrow(/two brands write the same output name "shared"/);
  });

  test('a $value with nothing after it', () => {
    // A YAML key with an empty value parses as null. It used to reach the
    // emitter and print the string "null" -- invalid CSS a browser drops in
    // silence, which is the failure mode this whole suite exists to prevent.
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
size: { $type: dimension, gap: { $value: } }`
    );
    expect(run()).toThrow(/\$value with nothing after it/);
  });

  test('unknown format', () => {
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
color: { $type: color, tag: { $value: '#ff0000', $format: srgb-hex } }`
    );
    expect(run()).toThrow(/unknown format "srgb-hex"/);
  });

  test('linking to a $private token, which has no custom property', () => {
    // The mistake that produces a dead var() chain: a brand primitive is not
    // emitted as a property, so it can only be resolved at build time.
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
brand: { $type: color, $private: true, primary: { $value: '#123456' } }
color: { $type: color, tag: { $value: '{brand.primary}' } }`
    );
    expect(run()).toThrow(/is \$private and has no custom property/);
  });

  test('a colour that cannot be expressed in the shape it is emitted in', () => {
    // The value-type trap, caught at the source. A named colour, an oklch()
    // value or a finished rgb() cannot be channels; a triplet in a colour
    // position is invalid CSS and is discarded silently.
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
color: { $type: color, tag: { $value: 'papayawhip' } }`
    );
    expect(run()).toThrow(/is not sRGB channels/);
  });

  test('a hex colour that is not 6 digits', () => {
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
color: { $type: color, tag: { $value: '#f00' } }`
    );
    expect(run()).toThrow(/must be 6-digit hex/);
  });

  test('casting a non-colour token to rgb()', () => {
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
size: { $type: dimension, gap: { $value: '4px' } }
color: { $type: color, tag: { $value: '{rgb(size.gap)}' } }`
    );
    expect(run()).toThrow(/casts .* to rgb\(\) but its \$type is "dimension"/);
  });

  test('two tokens claiming the same custom property', () => {
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
color: { $type: color, tag: { $value: '#123456' } }
alias: { $type: color, dup: { $name: '--mg-color-tag', $value: '#654321' } }`
    );
    expect(run()).toThrow(/is emitted by both/);
  });

  test('a $brand block with no id', () => {
    write('x.yaml', 'color: { $type: color, tag: { $value: "#123456" } }');
    expect(run()).toThrow(/missing \$brand\.id/);
  });

  test('an extends chain naming a brand that does not exist', () => {
    write(
      'x.yaml',
      `$brand: { id: x, extends: ghost, title: X, selector: '.x' }
color: { $type: color, tag: { $value: '{color.interactive}' } }`
    );
    expect(run()).toThrow(/\$brand\.extends "ghost" is not a known brand/);
  });

  test('an override that re-values a rem token as a link', () => {
    // The shape an override inherits is enforced, not quietly abandoned.
    // tokens/delta.yaml did exactly this: it re-valued a `$format: rem`
    // token as `{width.600}`, and because the missing $format silently
    // reverted the token to `literal` the generator emitted a var() chain
    // where the base declared a rem conversion. Now it says so.
    write(
      'mangrove.yaml',
      `${BASE}
size:
  $type: dimension
  $format: rem
  wide: { $value: 600 }
  gap: { $value: 8 }`
    );
    write(
      'x.yaml',
      `$brand: { id: x, title: X, selector: '.x' }
size: { $type: dimension, gap: { $value: '{size.wide}' } }`
    );
    expect(run()).toThrow(/format "rem" needs a number/);
  });
});

/**
 * An override states a new VALUE. Everything else the base declared about the
 * token — the shape it is emitted in, the property it is emitted as, whether
 * it is emitted at all — carries, because `flatten` writes every key and a
 * key the override did not state used to arrive at `mergeLayers` as
 * `undefined` and delete the base's. Same fixture style as the suite above:
 * a deliberately minimal source tree, built through the real generator.
 */
describe('an override inherits the shape it does not restate', () => {
  let dir;

  const BASE = `
$brand: { id: mangrove, base: true, title: Base, selector: ':root' }
color:
  $type: color
  neutral-0: { $value: '#ffffff' }
  interactive: { $value: '{color.neutral-0}' }
  # A colour consumed inside a \`border:\` shorthand, so it must be emitted
  # as a finished colour. A bare triplet there is invalid CSS and is dropped
  # silently — the .mg-button-outline bug, documented in tokens/mangrove.yaml.
  button-border: { $value: '#004f91', $format: srgb-rgb-function }
  # A property whose name consumers hardcode, so it cannot follow the id.
  legacy: { $name: '--mg-legacy-alias', $value: '#112233' }
brand:
  $type: color
  $private: true
  primary: { $value: '#abcdef' }
`;
  const DEFAULT_BRAND = `
$brand: { id: undrr, output: mangrove, default: true, title: UNDRR, selector: ':root' }
color: { $type: color, blue-900: { $value: '#004f91' } }
`;
  // Every token here is re-valued and NOTHING else is restated.
  const SUB_BRAND = `
$brand: { id: sub, title: Sub, selector: '.mg-theme-sub' }
color:
  $type: color
  button-border: { $value: '#ff0000' }
  legacy: { $value: '#445566' }
brand:
  $type: color
  primary: { $value: '#000000' }
`;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mg-tokens-'));
    fs.writeFileSync(path.join(dir, 'mangrove.yaml'), BASE);
    fs.writeFileSync(path.join(dir, 'undrr.yaml'), DEFAULT_BRAND);
    fs.writeFileSync(path.join(dir, 'sub.yaml'), SUB_BRAND);
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  const sub = () =>
    build({ tokensDir: dir, legacyYaml: true }).get(
      'stories/assets/scss/generated/_tokens-sub.scss'
    );

  test('the fixture builds and the base emits each token as declared', () => {
    const base = build({ tokensDir: dir, legacyYaml: true }).get(
      'stories/assets/scss/generated/_tokens-mangrove.scss'
    );
    expect(base).toContain('--mg-color-button-border: rgb(0 79 145);');
    expect(base).toContain('--mg-legacy-alias: 17 34 51;');
    expect(base).not.toContain('--mg-brand-primary');
  });

  test('$format carries, so a re-valued colour keeps its emitted shape', () => {
    expect(sub()).toContain('--mg-color-button-border: rgb(255 0 0);');
    expect(sub()).not.toContain('--mg-color-button-border: 255 0 0;');
  });

  test('$name carries, so the override reaches the property consumers read', () => {
    expect(sub()).toContain('--mg-legacy-alias: 68 85 102;');
    // Writing --mg-color-legacy instead would leave --mg-legacy-alias at the
    // base value: the override would be a silent no-op.
    expect(sub()).not.toContain('--mg-color-legacy');
  });

  test('$private carries, so re-valuing a primitive does not publish it', () => {
    expect(sub()).not.toContain('--mg-brand-primary');
  });

  test('an override may still turn a private token public, by saying so', () => {
    // Inheritance must not become a trapdoor: a stated value wins, including
    // a stated `false`.
    fs.writeFileSync(
      path.join(dir, 'sub.yaml'),
      `${SUB_BRAND}\n`.replace(
        "  primary: { $value: '#000000' }",
        "  primary: { $private: false, $value: '#000000' }"
      )
    );
    expect(sub()).toContain('--mg-brand-primary: 0 0 0;');
  });
});

describe('buildTokensDictionary', () => {
  test('returns a valid machine-readable tokens schema with wrapping rules and per-brand values', () => {
    const dict = buildTokensDictionary();
    expect(dict).toBeDefined();
    expect(dict.$id).toBe('mangrove-design-tokens-dictionary');
    expect(dict.schemaVersion).toBe('1.0');
    expect(dict.totalTokens).toBeGreaterThan(150);
    expect(dict.wrappingRules).toBeDefined();
    expect(Array.isArray(dict.wrappingRules.exceptions)).toBe(true);
    expect(dict.wrappingRules.exceptions).toContain('--mg-border-color-button');
    expect(dict.wrappingRules.exceptions).toContain(
      '--mg-color-button-background'
    );

    const interactive = dict.tokens.find(
      t => t.name === '--mg-color-interactive'
    );
    expect(interactive).toBeDefined();
    expect(interactive.wrapInRgb).toBe(true);
    expect(interactive.format).toBe('srgb-channels');
    expect(interactive.values.undrr).toBeDefined();
    expect(interactive.values.preventionweb).toBeDefined();
  });

  test('every token has a valid format and consistent wrapInRgb flag', () => {
    const dict = buildTokensDictionary();
    const validFormats = new Set([
      'srgb-channels',
      'srgb-rgb-function',
      'literal',
      'rem',
      'font-family-stack',
    ]);
    for (const token of dict.tokens) {
      expect(token.name).toBeTruthy();
      expect(validFormats).toContain(token.format);
      if (token.type === 'color' && token.format === 'srgb-channels') {
        expect(token.wrapInRgb).toBe(true);
      }
      if (token.type === 'color' && token.format !== 'srgb-channels') {
        expect(token.wrapInRgb).toBe(false);
      }
    }
  });

  test('takes the count of SCSS-declared global properties from its caller, never a hand-typed one', () => {
    // llms.txt derives the same figure from the compiled bundles. Typed here
    // as well, the two would have gone out of step the first time a data-viz
    // colour was added, with nothing to notice.
    const { excludes } = buildTokensDictionary({
      globalPropertyCount: 7,
    }).scope;

    expect(excludes).toContain('7 properties that are global like a theme');
    expect(excludes).not.toMatch(/\b\d{2,} properties that are global/);
    expect(buildTokensDictionary().scope.excludes).toContain(
      'the properties that are global like a theme'
    );
  });
});
