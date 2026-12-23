#!/usr/bin/env node
/**
 * Serve this checkout's production Storybook on a free port, run the
 * production browser gates against it, and stop the server afterwards.
 *
 * Usage: node scripts/run-storybook-gates.mjs [--dir <build>] [gate ...]
 *
 *   --dir   Built Storybook to serve. Default: docs-build-temp, which
 *           `yarn build` writes. CI passes _site.
 *   gate    One or more gate names, with or without the `test:` prefix of
 *           their Yarn script, e.g. `storybook-html` or
 *           `test:storybook-html`. Default: every gate, in CI order.
 *
 * Why this exists: with `yarn serve-storybook &` on the fixed port 6099, a
 * second checkout's server exits with EADDRINUSE behind the `&`, a readiness
 * check succeeds against the first checkout's server, and the gates test that
 * build instead. This script asks for a free port, confirms that the server
 * answering is the one it started and that it serves the requested
 * directory, then sets every gate's `*_STORYBOOK_URL` to it.
 *
 * Gates run one at a time and the first failure stops the run, as in CI.
 * Each gate keeps its own assertions and deadline.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { repoRoot, serverIdentity } from './lib/storybook-gate-url.mjs';

/** Gates in the order CI runs them: Yarn script suffix → URL variable. */
const GATES = {
  'storybook-themes': 'THEME_STORYBOOK_URL',
  'storybook-html': 'HTML_STORYBOOK_URL',
  'storybook-direction': 'DIRECTION_STORYBOOK_URL',
  'tabs-sticky-browser': 'TABS_STORYBOOK_URL',
  'dialog-browser': 'DIALOG_STORYBOOK_URL',
  'content-card-browser': 'TEASER_STORYBOOK_URL',
  'content-teaser-browser': 'TEASER_STORYBOOK_URL',
  'search-selection-browser': 'SEARCH_STORYBOOK_URL',
  'motion-browser': 'MOTION_STORYBOOK_URL',
  'rich-content-browser': 'CONTENT_STORYBOOK_URL',
};

const usage = () => {
  console.error(
    'Usage: node scripts/run-storybook-gates.mjs [--dir <build>] [gate ...]\n' +
      `Gates: ${Object.keys(GATES).join(', ')}`
  );
  process.exit(2);
};

let dir = 'docs-build-temp';
const requested = [];
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--dir') {
    dir = args[(i += 1)];
    if (!dir) usage();
  } else if (args[i].startsWith('--')) {
    usage();
  } else {
    const name = args[i].replace(/^test:/, '');
    if (!GATES[name]) {
      console.error(`run-storybook-gates: unknown gate "${args[i]}"`);
      usage();
    }
    requested.push(name);
  }
}
const gates = requested.length ? requested : Object.keys(GATES);

const root = path.resolve(repoRoot, dir);
if (!fs.existsSync(path.join(root, 'index.json'))) {
  console.error(
    `run-storybook-gates: ${root}/index.json not found. Run \`yarn build\` ` +
      'first, or pass --dir with a built Storybook.'
  );
  process.exit(1);
}

let child = null;
const server = spawn(
  process.execPath,
  [path.join(repoRoot, 'scripts', 'serve-storybook.mjs'), root, '0'],
  {
    cwd: repoRoot,
    env: { ...process.env, SERVE_STORYBOOK_EXIT_WITH_STDIN: '1' },
    // The open stdin pipe ties the server's life to this process: see
    // serve-storybook.mjs.
    stdio: ['pipe', 'pipe', 'inherit'],
  }
);
const serverExit = new Promise(resolve => server.once('exit', resolve));
// Last resort for an uncaught error or a bare process.exit(): signal the
// server and any running gate synchronously on the way out.
process.once('exit', () => {
  child?.kill('SIGTERM');
  if (server.exitCode === null && server.signalCode === null) {
    server.kill('SIGTERM');
  }
});

/**
 * Stop the server and any running gate, then exit.
 *
 * @param {number} code - The exit status.
 * @returns {Promise<never>}
 */
const finish = async code => {
  child?.kill('SIGTERM');
  if (server.exitCode === null && server.signalCode === null) {
    server.kill('SIGTERM');
    await serverExit;
  }
  process.exit(code);
};
process.once('SIGINT', () => finish(130));
process.once('SIGTERM', () => finish(143));
process.once('SIGHUP', () => finish(129));

// The server prints its startup line once it is listening, so there is
// nothing to poll: either that line arrives or the server exits first.
const base = await new Promise(resolve => {
  const lines = readline.createInterface({ input: server.stdout });
  let found = null;
  lines.on('line', line => {
    console.log(line);
    const match = !found && line.match(/ on (http:\/\/127\.0\.0\.1:\d+)$/);
    if (match) {
      found = match[1];
      resolve(found);
    }
  });
  server.once('exit', () => {
    if (!found) resolve(null);
  });
});
if (!base) {
  console.error('run-storybook-gates: serve-storybook exited before listening');
  await finish(1);
}

try {
  const { root: served, checkout } = await serverIdentity(base);
  if (served !== fs.realpathSync(root) || checkout !== repoRoot) {
    throw new Error(
      `${base} serves ${served} from ${checkout}, not ${root} from ${repoRoot}.`
    );
  }
  const index = await fetch(new URL('index.json', `${base}/`));
  if (!index.ok) {
    throw new Error(`${base}/index.json answered HTTP ${index.status}.`);
  }
} catch (error) {
  console.error(`run-storybook-gates: ${error.message}`);
  await finish(1);
}

const env = { ...process.env };
for (const variable of new Set(Object.values(GATES))) env[variable] = base;

for (const gate of gates) {
  console.log(`\nrun-storybook-gates: ${gate} against ${base}`);
  child = spawn(
    process.execPath,
    [path.join(repoRoot, 'scripts', `test-${gate}.mjs`)],
    { cwd: repoRoot, env, stdio: 'inherit' }
  );
  const [code, signal] = await new Promise(resolve =>
    child.once('exit', (exitCode, exitSignal) =>
      resolve([exitCode, exitSignal])
    )
  );
  child = null;
  if (code !== 0) {
    console.error(
      `run-storybook-gates: ${gate} failed (${signal || `exit ${code}`})`
    );
    await finish(code || 1);
  }
}

console.log(`\nrun-storybook-gates: ${gates.length} gate(s) passed`);
await finish(0);
