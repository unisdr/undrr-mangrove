#!/usr/bin/env node
/**
 * Assemble the publishable npm package directory from a built `dist/`.
 *
 * This is the single source of truth for what `@undrr/undrr-mangrove`
 * contains: `.github/workflows/npm-publish.yml` runs it before publishing,
 * and the break-glass local release in docs/RELEASES.md runs it too.
 *
 * The repo root is NOT the published package (its own `files` field covers
 * the sources, not the build output), so `npm pack` at the root is
 * misleading. See https://github.com/unisdr/undrr-mangrove/issues/871
 *
 * Usage:
 *   node scripts/assemble-npm-package.mjs [outDir] [--root <repoRoot>]
 *
 * outDir defaults to `npm-package` (relative to the repo root) and is
 * replaced on every run. Because it is deleted first, it must resolve to a
 * directory strictly inside the repo root, outside the repo's own source
 * directories, and be either absent, empty, or a previous package build
 * (a package.json named @undrr/undrr-mangrove and no .git).
 *
 * The published package has no root entry point, by decision
 * (unisdr/undrr-mangrove#1252). Consumers import the top-level subpath
 * directories: `@undrr/undrr-mangrove/components/IconCard.js`, `…/css/…`,
 * `…/scss/…`, `…/js/…`, `…/fonts/…`, `…/error-pages/…`, and `…/docs/…` for
 * the editorial manual and the llms-*.txt sub-manifests. See
 * buildPackageJson() for why there is no `main` and no `exports`.
 *
 * The `scss/` copy below keeps each file's path below `stories/`, so the SCSS
 * entry point is published at `scss/assets/scss/style.scss` — the doubled
 * segment is an artefact of that, but it is the supported public path and the
 * documentation names it (unisdr/undrr-mangrove#1266). Nothing is published
 * under `stories/`, `src/`, `dist/` or `tokens/`, whatever a doc may say;
 * `scripts/__tests__/docs-package-paths.test.js` enforces that against
 * `scripts/published-paths.cjs`, a fast model of this script's output.
 *
 * Intentional quirks, kept to match every published release:
 * - The whole of dist/ is copied to <outDir>/dist, but the generated
 *   `files` array excludes it, so it never reaches the tarball. The copy is
 *   there for anything that reads the assembled directory directly; changing
 *   `files` changes what is published.
 * - Development-only files (`__tests__/` and friends, `*.test.*`,
 *   `*.spec.*`) are left behind everywhere, because every copy below walks
 *   whole directories. See DEV_ONLY_GLOBS, which webpack.config.js applies to
 *   the same sources so the CDN `dist/` tree stays clean too.
 * - Top-level dotfiles of each copied directory are skipped, matching the
 *   shell glob (`cp -r dir/*`) the workflow used before this script. As with
 *   that glob, a source directory that exists but has nothing to copy fails.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PACKAGE_NAME = '@undrr/undrr-mangrove';

export const PACKAGE_FILES = [
  'components/**/*',
  'css/**/*',
  'js/**/*',
  'scss/**/*.scss',
  'error-pages/**/*',
  'fonts/**/*',
  'docs/**/*',
  'schemas/*.schema.json',
  // Second line of defence: even if a development-only file reaches the
  // assembled directory, npm leaves it out of the tarball.
  '!**/__tests__/**',
  '!**/__snapshots__/**',
  '!**/__mocks__/**',
  '!**/__fixtures__/**',
  '!**/*.test.*',
  '!**/*.spec.*',
];

// Development-only files that must never reach a consumer. Jest specs live
// beside the sources they test (`stories/assets/js/__tests__/`), and both the
// copies below and webpack's `stories/assets` -> `dist/assets` copy walk whole
// directories, so without this they travel into the npm tarball and into every
// versioned CDN folder. See issue unisdr/undrr-mangrove#1218.
const DEV_ONLY_DIRS = new Set([
  '__tests__',
  '__snapshots__',
  '__mocks__',
  '__fixtures__',
]);
// Any `name.test.ext` / `name.spec.ext`, whatever the extension, so this
// stays in step with the globs and the package.json negations below.
const DEV_ONLY_FILE = /\.(test|spec)\.[^.]+$/;

// Glob equivalents of `isDevOnly`, for consumers that filter by pattern
// rather than by path (webpack's CopyPlugin `globOptions.ignore`).
export const DEV_ONLY_GLOBS = [
  '**/__tests__/**',
  '**/__snapshots__/**',
  '**/__mocks__/**',
  '**/__fixtures__/**',
  '**/*.test.*',
  '**/*.spec.*',
];

/** True when `name` (a single path segment) is a development-only file or directory. */
export const isDevOnly = name =>
  DEV_ONLY_DIRS.has(name) || DEV_ONLY_FILE.test(name);

// [source relative to repo root, destination relative to outDir]
const DIST_COPIES = [
  ['dist', 'dist'],
  ['dist/assets/js', 'js'],
  ['dist/assets/css', 'css'],
  ['dist/assets/error-pages', 'error-pages'],
  ['dist/fonts', 'fonts'],
  ['dist/components', 'components'],
  // The editorial manual and the llms-*.txt sub-manifests, written by
  // scripts/copy-docs-to-dist.mjs (undrr/web-backlog#3109).
  ['dist/docs', 'docs'],
];

// Top-level names in the repo that must never be used as (or contain) the
// output directory, even though they are inside the repo root. Compared
// case-insensitively because macOS and Windows filesystems usually are.
const PROTECTED_DIRS = new Set(
  [
    '.git',
    '.github',
    '.storybook',
    '.yarn',
    'dist',
    'docs',
    'githooks',
    'node_modules',
    'schemas',
    'scripts',
    'src',
    'stories',
    'tokens',
  ].map(name => name.toLowerCase())
);

const isDir = p => fs.existsSync(p) && fs.statSync(p).isDirectory();

// Canonical path, following symlinks (and, with .native, normalising case on
// macOS) for the part of the path that exists.
function realish(p) {
  const missing = [];
  let current = p;
  for (;;) {
    try {
      return path.join(fs.realpathSync.native(current), ...missing.reverse());
    } catch (err) {
      if (err.code !== 'ENOENT' && err.code !== 'ENOTDIR') throw err;
      const parent = path.dirname(current);
      if (parent === current) return p;
      missing.push(path.basename(current));
      current = parent;
    }
  }
}

function isPreviousBuild(dir) {
  if (fs.existsSync(path.join(dir, '.git'))) return false;
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(dir, 'package.json'), 'utf8')
    );
    return pkg.name === PACKAGE_NAME;
  } catch {
    return false;
  }
}

/**
 * Throw unless `out` is safe to delete: strictly inside rootDir, not in a
 * protected repo directory, and absent, empty or a previous package build.
 */
export function assertSafeOutDir(rootDir, out) {
  const refuse = reason => {
    throw new Error(
      `Refusing to use ${out} as the output directory: ${reason}.`
    );
  };
  const realRoot = realish(rootDir);
  const realOut = realish(out);
  const rel = path.relative(realRoot, realOut);
  if (
    !rel ||
    rel === '..' ||
    rel.startsWith(`..${path.sep}`) ||
    path.isAbsolute(rel)
  ) {
    refuse(`it must be a directory inside ${realRoot}`);
  }
  const [first] = rel.split(path.sep);
  if (PROTECTED_DIRS.has(first.toLowerCase())) {
    refuse(`${first}/ is part of the repository`);
  }
  if (!fs.existsSync(out)) return;
  if (!fs.statSync(realOut).isDirectory()) refuse('it is not a directory');
  if (fs.readdirSync(realOut).length > 0 && !isPreviousBuild(realOut)) {
    refuse(
      `it is not empty and is not a previous ${PACKAGE_NAME} package build`
    );
  }
}

// Equivalent of `mkdir -p dest && cp -r src/* dest/`, including failing when
// the glob matches nothing.
function copyContents(src, dest) {
  const entries = fs.readdirSync(src).filter(entry => !entry.startsWith('.'));
  if (entries.length === 0) {
    throw new Error(`${src} exists but has no files to copy.`);
  }
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of entries) {
    if (isDevOnly(entry)) continue;
    fs.cpSync(path.join(src, entry), path.join(dest, entry), {
      recursive: true,
      verbatimSymlinks: true,
      filter: from => !isDevOnly(path.basename(from)),
    });
  }
}

function findScss(dir, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (isDevOnly(entry.name)) continue;
    if (entry.isDirectory()) findScss(full, found);
    else if (entry.isFile() && entry.name.endsWith('.scss')) found.push(full);
  }
  return found;
}

/**
 * Build the package.json that ships in the tarball.
 *
 * Deliberately has **no `main` and no `exports`**, so the package has no root
 * entry point at all (unisdr/undrr-mangrove#1252).
 *
 * - `main: "dist/index.js"` named a file no published tarball has ever
 *   contained: `files` excludes dist/, so every version to date failed a bare
 *   `import '@undrr/undrr-mangrove'` with ERR_MODULE_NOT_FOUND. Removing it
 *   retires a promise that was never kept; it breaks nothing, because nothing
 *   worked. Pointing it at a real file instead was rejected: the only
 *   candidate is a barrel over `components/`, and `components/ShowMore.js`
 *   and `components/Tab.js` touch `document` at module scope, so a root that
 *   re-exported them would throw on import in Node and SSR while looking
 *   supported — a worse failure than an honest one.
 * - No `exports` map either. `exports: {".": …}` without `"./*": "./*"`
 *   alongside makes every working subpath fail with
 *   ERR_PACKAGE_PATH_NOT_EXPORTED — the one change here that would genuinely
 *   break consumers. Do not add one without that wildcard.
 * - Without `main`, Node falls back to a root `index.js`, which the tarball
 *   does not ship either, so the root still fails — with "Cannot find module
 *   …/index.js" rather than a path nobody recognises. Shipping a stub that
 *   throws a friendlier message was considered and rejected: it resolves, so
 *   bundlers would build successfully and fail in the browser instead of at
 *   build time.
 */
export function buildPackageJson(pkg) {
  return {
    name: pkg.name,
    version: pkg.version,
    description: pkg.description,
    files: PACKAGE_FILES,
    repository: pkg.repository,
    // Without these npm derives both from `repository`, and its package page
    // links a README and an issue queue on unisdr/undrr-mangrove, which
    // anonymous readers get a 404 from (undrr/web-backlog#3109).
    ...(pkg.homepage && { homepage: pkg.homepage }),
    ...(pkg.bugs && { bugs: pkg.bugs }),
    keywords: pkg.keywords,
    author: pkg.author,
    license: pkg.license,
    // Component dependencies are optional at the package level because a
    // CSS-only or vanilla JS consumer does not load the React entries.
    peerDependencies: pkg.peerDependencies,
    peerDependenciesMeta: pkg.peerDependenciesMeta,
  };
}

export function assemble({
  root = process.cwd(),
  outDir = 'npm-package',
} = {}) {
  const rootDir = path.resolve(root);
  const out = path.resolve(rootDir, outDir);
  const dist = path.join(rootDir, 'dist');

  if (!isDir(dist)) {
    throw new Error(
      `No dist/ directory found in ${rootDir}. Run \`yarn build\` first.`
    );
  }
  assertSafeOutDir(rootDir, out);

  fs.rmSync(out, { recursive: true, force: true });

  for (const [src, dest] of DIST_COPIES) {
    const srcDir = path.join(rootDir, src);
    if (isDir(srcDir)) copyContents(srcDir, path.join(out, dest));
  }

  // Schema proposals publish their compiled JSON alongside existing subpaths.
  // Preserve main's package layout: do not reintroduce the removed root entry
  // or an exports map that hides components, stylesheets and vanilla modules.
  const schemaSource = path.join(rootDir, 'schemas');
  if (isDir(schemaSource)) {
    const schemaDist = path.join(schemaSource, 'dist');
    if (!isDir(schemaDist)) {
      throw new Error(
        'schemas/dist/ is missing. Run `yarn build:schemas` first.'
      );
    }
    const schemaFiles = fs
      .readdirSync(schemaDist)
      .filter(file => file.endsWith('.schema.json'));
    if (!schemaFiles.length) {
      throw new Error('schemas/dist/ has no compiled JSON schemas.');
    }
    fs.mkdirSync(path.join(out, 'schemas'), { recursive: true });
    for (const file of schemaFiles) {
      fs.copyFileSync(
        path.join(schemaDist, file),
        path.join(out, 'schemas', file)
      );
    }
  }

  const storiesDir = path.join(rootDir, 'stories');
  fs.mkdirSync(path.join(out, 'scss'), { recursive: true });
  if (isDir(storiesDir)) {
    for (const file of findScss(storiesDir)) {
      const dest = path.join(out, 'scss', path.relative(storiesDir, file));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(file, dest);
    }
  }

  fs.copyFileSync(path.join(rootDir, 'README.md'), path.join(out, 'README.md'));
  const license = path.join(rootDir, 'LICENSE');
  if (fs.existsSync(license)) {
    fs.copyFileSync(license, path.join(out, 'LICENSE'));
  } else {
    console.warn('No LICENSE file found');
  }

  const pkg = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8')
  );
  fs.writeFileSync(
    path.join(out, 'package.json'),
    JSON.stringify(buildPackageJson(pkg), null, 2)
  );

  return out;
}

export function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--root' || arg.startsWith('--root=')) {
      const value = arg === '--root' ? argv[(i += 1)] : arg.slice(7);
      if (!value || value.startsWith('-')) {
        throw new Error('--root needs a directory path');
      }
      opts.root = value;
    } else if (!arg.startsWith('-') && !opts.outDir) opts.outDir = arg;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const out = assemble(parseArgs(process.argv.slice(2)));
    console.log(
      `Assembled npm package in ${path.relative(process.cwd(), out) || '.'}`
    );
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
