/**
 * Every var(--mg-*) Mangrove reads must be defined.
 *
 * A reference to a custom property that nothing defines is not an error in
 * CSS: the declaration is dropped (or its fallback used) and the build stays
 * green. That is how `var(--mg-font-size-200)`, `--mg-color-background` and
 * `--mg-radius-default` shipped unnoticed before the type scale became public.
 * See unisdr/undrr-mangrove#1167.
 *
 * Checked two ways:
 *   1. Each compiled bundle only reads properties that bundle defines.
 *   2. JS, JSX and plain CSS under stories/ (inline styles, examples) only
 *      read properties some bundle defines.
 *
 * INPUT_HOOKS lists the properties that are deliberately undefined in the
 * stylesheet because a component prop, inline style or consuming page sets
 * them. Add to it only with a reason, and document the hook in the
 * component's MDX.
 */
const fs = require('fs');
const path = require('path');
const sass = require('sass');

const SCSS_DIR = path.resolve(__dirname, '..');
const STORIES_DIR = path.resolve(__dirname, '../../..');

const BUNDLES = [
  'style',
  'style-preventionweb',
  'style-irp',
  'style-mcr',
  'style-delta',
  'style-delta-2027',
  'style-arise',
  'style-all',
  'style-gutenberg',
];

const INPUT_HOOKS = {
  '--mg-grid-template': 'Explicit track list supplied on a custom grid',
  '--mg-tab-sticky-offset':
    'Consumer docking offset for the sticky Tab variant, with a 0px fallback',
  '--mg-tab-sticky-background':
    'Consumer complete-colour override for the sticky Tab rail, with a neutral-0 fallback',

  '--mg-on-this-page-nav-scroll-padding-base':
    "A site's own scroll padding, set on :root, that the On this page bar adds itself to",
  '--mg-on-this-page-nav-block-size':
    'On this page bar height, set on the root by on-this-page-nav.js while the bar is sticky',
  '--mg-card-border':
    'IconCard borderColor prop, set inline; .mg-card__icon--bordered falls back to rgb(var(--mg-color-interactive)) so the public class is never an invisible border',
  '--mg-card-icon-size': 'IconCard icon size override, set inline',
  '--mg-cta-bg': 'TextCta backgroundColor prop, set inline',
  '--mg-icon-bg': 'IconCard iconColor prop, set inline',
  '--mg-icon-fg': 'IconCard iconFgColor prop, set inline',
  '--mg-legend-tick-pos': 'Legend tick position, set inline per tick',
  '--mg-combobox-popover-max-block-size':
    'ComboBox list height, set inline by the component when the list extends a short box, with a 60vh fallback',
  '--mg-on-this-page-nav-offset':
    'Page-level docking offset for fixed headers, set by the consuming page',
  // Only the radius is genuinely undefined in the stylesheet. The height hook
  // is read with its default where it is used, but .mg-segmented-control--small
  // does declare it, so the bundle defines it and it needs no entry here —
  // listing it would claim a hook is undefined when it is not.
  '--mg-segmented-control-radius':
    'Segmented control end radius, set by a wrapper',
  // The switch reads each hook with its default where it is used, so a
  // wrapper or theme can set it; declaring it on .mg-switch would shadow that.
  // Geometry hooks. --mg-switch-size is the one a consumer usually sets; the
  // other three override a single derived part. .mg-switch--small sets
  // --mg-switch-size, which is why it is read but never declared at rest.
  '--mg-switch-size': 'Switch size hook, set by a wrapper or --small',
  '--mg-switch-thumb-size': 'Switch size hook, set by a wrapper',
  '--mg-switch-track-block-size': 'Switch size hook, set by a wrapper',
  '--mg-switch-track-border-color--error':
    'Switch theming hook, set by a wrapper',
  '--mg-switch-track-inline-size': 'Switch size hook, set by a wrapper',
  '--mg-switch-track-inset': 'Switch size hook, set by a wrapper',
  '--mg-switch-pending-ring-color': 'Switch theming hook, set by a wrapper',
  '--mg-switch-pending-ring-gap-color': 'Switch theming hook, set by a wrapper',
  '--mg-switch-thumb-background': 'Switch theming hook, set by a wrapper',
  '--mg-switch-track-background': 'Switch theming hook, set by a wrapper',
  '--mg-switch-track-background--checked':
    'Switch theming hook, set by a wrapper',
  '--mg-switch-track-overlay--disabled':
    'Switch theming hook, set by a wrapper',
  '--mg-switch-track-overlay--pending': 'Switch theming hook, set by a wrapper',
};

const withoutComments = css => css.replace(/\/\*[\s\S]*?\*\//g, '');

const definedIn = css =>
  new Set(
    [...css.matchAll(/(--mg-[A-Za-z0-9_-]+)\s*:/g)].map(match => match[1])
  );

const readIn = text =>
  new Set(
    // Only complete literal names can be checked statically. A template such
    // as var(--mg-font-size-${scale}) is exercised by its browser play test.
    [...text.matchAll(/var\(\s*(--mg-[A-Za-z0-9_-]+)\s*(?=[,)])/g)].map(
      match => match[1]
    )
  );

const compiled = Object.fromEntries(
  BUNDLES.map(entry => [
    entry,
    withoutComments(
      sass.compile(path.join(SCSS_DIR, `${entry}.scss`), {
        loadPaths: [SCSS_DIR],
        silenceDeprecations: ['import'],
        logger: sass.Logger.silent,
      }).css
    ),
  ])
);

const undefinedRefs = (reads, defined) =>
  [...reads]
    .filter(name => !defined.has(name) && !(name in INPUT_HOOKS))
    .sort();

describe('custom properties read by Mangrove are defined', () => {
  test('literal references include fallbacks but not interpolated fragments', () => {
    expect([
      ...readIn(
        'var(--mg-known) var(--mg-missing, red) var(--mg-font-size-${scale})'
      ),
    ]).toEqual(['--mg-known', '--mg-missing']);
  });
  test.each(BUNDLES)('%s.css reads no undefined --mg-* property', entry => {
    const css = compiled[entry];
    expect(undefinedRefs(readIn(css), definedIn(css))).toEqual([]);
  });

  const field = withoutComments(
    sass.compile(path.join(SCSS_DIR, 'combo-box.scss')).css
  );

  test('ComboBox styles are opt-in and use Mangrove control roles', () => {
    for (const css of Object.values(compiled)) {
      expect(css).not.toMatch(/\.react-aria-|--mg-aria-|\.mg-combobox/);
    }
    expect(field).toMatch(/\.mg-combobox__option\b/);
    expect(field).toContain('var(--mg-control-option-selected)');
    expect(field).not.toMatch(/\.react-aria-|--mg-aria-/);
  });

  test.each(['style-all', 'style-delta-2027'])(
    '%s resolves each Delta 2027 control colour at its own theme boundary',
    entry => {
      const block = compiled[entry].match(
        /\.mg-theme-delta-2027\s*\{([^}]*)\}/
      )[1];
      const semanticRoles = {
        text: 'text-primary',
        'secondary-text': 'text-secondary',
        accent: 'action-default',
        surface: 'background-surface',
        'surface-focus': 'background-surface',
        border: 'border-control',
        'border-focus': 'focus-ring',
        'option-hover': 'background-inset',
        'option-selected': 'action-selected',
        error: 'status-critical-text',
      };
      for (const [control, role] of Object.entries(semanticRoles)) {
        expect(block).toContain(
          `--mg-control-${control}: var(--mg-semantic-${role})`
        );
        expect(block).toContain(`--mg-semantic-${role}:`);
      }
    }
  );

  test.each(['mangrove', 'preventionweb', 'irp', 'mcr', 'delta', 'arise'])(
    '%s standalone tokens resolve their own and ComboBox references',
    brand => {
      const css = withoutComments(
        sass.compile(path.join(SCSS_DIR, `tokens/${brand}.scss`)).css
      );
      expect(css).not.toContain('--mg-aria-');
      expect(css).toContain('--mg-control-option-selected:');
      expect(undefinedRefs(readIn(field), definedIn(css + field))).toEqual([]);
      const root = css.match(/:where\(:root\)\s*\{([^}]*)\}/)[1];
      const names = definedIn(root);
      expect([...readIn(css)].filter(name => !names.has(name))).toEqual([]);
      expect(css).not.toMatch(/@font-face|^\s*[a-z][a-z-]*:\s+/m);
      expect(root).toContain(
        '--mg-control-secondary-text: rgb(var(--mg-color-neutral-600))'
      );
      const theme = brand === 'mangrove' ? ':root' : `.mg-theme-${brand}`;
      const block = compiled['style-all']
        .split(`${theme} {`)
        .slice(1)
        .map(part => part.split('}')[0])
        .join('\n');
      const controls = [...names].filter(name =>
        name.startsWith('--mg-control-')
      );
      expect(controls).toHaveLength(10);
      // The standalone root declares base values before brand overrides.
      // Compare the winning declarations so a missing or swapped brand fails.
      const values = declarations =>
        new Map(
          [...declarations.matchAll(/(--mg-[\w-]+):\s*([^;]+);/g)].map(
            ([, name, value]) => [name, value]
          )
        );
      const standalone = values(root);
      const runtime = values(block);
      for (const name of [
        ...controls,
        '--mg-color-interactive',
        '--mg-color-form-focus',
      ]) {
        expect(standalone.has(name)).toBe(true);
        expect(standalone.get(name)).toBe(runtime.get(name));
      }
      expect(standalone.get('--mg-theme-loaded')).toBe(
        brand === 'mangrove' ? undefined : brand
      );
    }
  );

  test('stories JS, JSX and CSS read no undefined --mg-* property', () => {
    const allDefined = new Set(
      Object.values(compiled).flatMap(css => [...definedIn(css)])
    );
    const offenders = [];

    const walk = dir => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (['node_modules', '__tests__'].includes(entry.name)) continue;
          if (full === path.join(STORIES_DIR, 'assets', 'css')) continue;
          walk(full);
        } else if (/\.(jsx?|css)$/.test(entry.name)) {
          const text = fs.readFileSync(full, 'utf8');
          const missing = undefinedRefs(readIn(text), allDefined);
          if (missing.length) {
            offenders.push(`${path.relative(STORIES_DIR, full)}: ${missing}`);
          }
        }
      }
    };
    walk(STORIES_DIR);

    expect(offenders).toEqual([]);
  });

  test('every input hook is actually read somewhere', () => {
    // The opt-in ComboBox stylesheet is not in a bundle but reads a hook.
    const allRead = new Set(
      [...Object.values(compiled), field].flatMap(css => [...readIn(css)])
    );
    expect(Object.keys(INPUT_HOOKS).filter(name => !allRead.has(name))).toEqual(
      []
    );
  });
});
