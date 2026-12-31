#!/usr/bin/env node
/**
 * Render every packaged React component on the lowest React version that
 * package.json allows.
 *
 *   yarn test:react-range [--react <version>]
 *
 * The bundles in dist/components include React's JSX runtime, so they can
 * need a newer React than the source does. Jest and Storybook use the source
 * and the locked React version, and cannot catch that. This installs the
 * lowest `react` and `react-dom` in the peer range into a temporary directory,
 * copies the built bundles beside them and mounts each component in jsdom.
 *
 * Run `yarn build` first. Needs access to the npm registry.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const require = createRequire(import.meta.url);
const {
  lowestReactVersion,
  packagedComponent,
} = require('./lib/react-range.cjs');
// jsdom comes with the Jest environment; resolve it from there.
const { JSDOM } = createRequire(require.resolve('jest-environment-jsdom'))(
  'jsdom'
);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json')));
const { values: options } = parseArgs({
  options: { react: { type: 'string' } },
});

// Bundles that export helpers and no React component.
const NOT_COMPONENTS = new Set(['DrupalContentPatterns.js', 'hydrate.js']);

const card = [{ title: 'Title', summaryText: 'Summary', link: '/a' }];
const content = { type: 'article', title: 'Title', link: '/a' };
// Props for components that cannot render without any. The rest get none.
const PROPS = {
  BookCard: { data: card },
  Breadcrumbs: { data: [{ text: 'Home' }, { text: 'Page' }] },
  ContentCard: { content },
  ContentTeaser: { content },
  FormAction: {
    control: ['input', { id: 'control' }],
    action: ['button', { type: 'button' }, 'Go'],
  },
  FormErrorSummary: { errors: [{ id: 'field', message: 'Enter a value' }] },
  Gallery: { media: [{ id: 'one', src: '/one.jpg', alt: 'One' }] },
  Hero: { data: card },
  HorizontalBookCard: { data: card },
  HorizontalCard: { data: card },
  IconCard: { data: card },
  MegaMenu: { sections: [{ title: 'Section', items: [{ title: 'Item' }] }] },
  QuoteHighlight: { quote: 'Quote' },
  SegmentedControl: {
    legend: 'Legend',
    name: 'segment',
    options: [
      { label: 'One', value: '1' },
      { label: 'Two', value: '2' },
    ],
  },
  ShowMore: {
    data: [{ collapsable_wrapper_class: 'wrapper', collapsable_text: 'Text' }],
  },
  Tab: { tabdata: [{ text: 'Tab', text_id: 'tab', data: 'Panel' }] },
  VerticalCard: { data: card },
};

function installReact(dir, version) {
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ private: true, type: 'module' })
  );
  const ariaComponents = pkg.devDependencies['react-aria-components'];
  execFileSync(
    process.platform === 'win32' ? 'npm.cmd' : 'npm',
    [
      'install',
      '--prefer-offline',
      '--no-audit',
      '--no-fund',
      '--ignore-scripts',
      '--loglevel=error',
      `react@${version}`,
      `react-dom@${version}`,
      `react-aria-components@${ariaComponents}`,
    ],
    {
      cwd: dir,
      stdio: ['ignore', 'ignore', 'inherit'],
      shell: process.platform === 'win32',
    }
  );
}

/** Give the bundles a browser environment, without network access. */
function installDom() {
  const { window } = new JSDOM('<!doctype html><html lang="en"><body>', {
    url: 'https://example.org/',
    pretendToBeVisual: true,
  });
  window.matchMedia ??= () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  for (const name of ['ResizeObserver', 'IntersectionObserver']) {
    window[name] ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  // jsdom has no CSS.escape. React Aria calls it on IDs React generated.
  window.CSS ??= { escape: value => String(value).replace(/[^\w-]/g, '\\$&') };
  window.fetch = () => new Promise(() => {});
  globalThis.window = window;
  for (const name of Object.getOwnPropertyNames(window)) {
    if (name in globalThis && name !== 'navigator' && name !== 'fetch')
      continue;
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value: window[name],
    });
  }
}

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

/** Mount an element and return an error message, or undefined on success. */
async function mountError({ createRoot, flushSync }, element) {
  const container = document.body.appendChild(document.createElement('div'));
  const errors = [];
  const onError = error => errors.push(error);
  // React 18 has no onUncaughtError and throws from flushSync instead.
  const reactRoot = createRoot(container, { onUncaughtError: onError });
  try {
    flushSync(() => reactRoot.render(element));
    await settle();
    if (!errors.length && !container.innerHTML) return 'rendered nothing';
  } catch (error) {
    onError(error);
  } finally {
    try {
      flushSync(() => reactRoot.unmount());
    } catch (error) {
      onError(error);
    }
    container.remove();
  }
  return errors.length
    ? String(errors[0]?.message ?? errors[0]).split('\n')[0]
    : undefined;
}

async function main() {
  const bundles = path.join(root, 'dist/components');
  if (!fs.existsSync(bundles))
    throw new Error('dist/components not found. Run `yarn build` first.');
  const version = options.react ?? lowestReactVersion(pkg.peerDependencies);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mangrove-react-range-'));
  try {
    installReact(dir, version);
    fs.cpSync(bundles, path.join(dir, 'components'), { recursive: true });
    installDom();

    const load = file => import(pathToFileURL(file).href);
    const dependency = name =>
      load(createRequire(path.join(dir, 'package.json')).resolve(name));
    const { default: React } = await dependency('react');
    const { default: client } = await dependency('react-dom/client');
    const { default: reactDom } = await dependency('react-dom');
    const renderer = {
      createRoot: client.createRoot,
      flushSync: reactDom.flushSync,
    };
    if (React.version !== version || reactDom.version !== version)
      throw new Error(
        `Expected React and ReactDOM ${version}, loaded ${React.version} and ${reactDom.version}.`
      );

    const files = fs
      .readdirSync(bundles)
      .filter(file => file.endsWith('.js') && !NOT_COMPONENTS.has(file))
      .sort();
    const failures = [];
    let rendered = 0;
    // React logs each failed render as well; the summary below is enough.
    const { error: logError, warn: logWarning } = console;
    console.error = () => {};
    console.warn = () => {};
    try {
      for (const file of files) {
        const name = path.basename(file, '.js');
        const props = { ...PROPS[name] };
        for (const key of ['control', 'action'])
          if (Array.isArray(props[key]))
            props[key] = React.createElement(...props[key]);
        try {
          const module = await load(path.join(dir, 'components', file));
          const component = packagedComponent(name, module);
          const error = component
            ? await mountError(renderer, React.createElement(component, props))
            : 'exports no component';
          if (error) failures.push(`${name}: ${error}`);
          else rendered += 1;
        } catch (error) {
          failures.push(
            `${name}: ${String(error?.message ?? error).split('\n')[0]}`
          );
        }
      }
    } finally {
      console.error = logError;
      console.warn = logWarning;
    }

    if (failures.length) {
      console.error(
        `${failures.length} of ${files.length} packaged components failed on React ${version}:\n` +
          failures.map(failure => `  ${failure}`).join('\n') +
          '\nIf a new component needs props, add them to PROPS in scripts/test-react-range.mjs.'
      );
      return 1;
    }
    console.log(
      `React range: all ${rendered} packaged components render on React ${version}.`
    );
    return 0;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// Bundles can leave timers running, so exit explicitly.
process.exit(await main());
