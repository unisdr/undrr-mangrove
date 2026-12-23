/**
 * Resolve the Storybook URL a production browser gate should test, and make
 * sure a default URL reaches this checkout's build.
 *
 * Several checkouts of this repository often share one machine, and each can
 * run `yarn serve-storybook` on port 6099. Only the first gets the port; the
 * others exit with EADDRINUSE, which a backgrounded `&` hides. A gate using
 * the default URL then tests whichever checkout holds the port: it passes on
 * a build that is not the one under test, or times out when that checkout
 * rebuilds or stops its server.
 *
 * An explicit `*_STORYBOOK_URL` is used as given, because it may name a
 * development server or a preview deployment that has no identity response.
 * scripts/run-storybook-gates.mjs sets those variables after it has checked
 * the identity of the server it started.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Path of serve-storybook's identity response. No Storybook build writes it. */
export const IDENTITY_PATH = '/__serve-storybook.json';

/** The checkout this module belongs to, with symlinks resolved. */
export const repoRoot = fs.realpathSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
);

/**
 * Ask a serve-storybook server which directory it serves.
 *
 * @param {string} base - The server's base URL.
 * @returns {Promise<string>} The served directory, as a real path.
 * @throws {Error} When nothing answers, or the answer is not serve-storybook's.
 */
export async function servedRoot(base) {
  const identity = new URL(IDENTITY_PATH, `${base.replace(/\/$/, '')}/`);
  let response;
  try {
    response = await fetch(identity);
  } catch (error) {
    throw new Error(
      `nothing answered at ${base} (${error.cause?.code || error.message}).`
    );
  }
  if (!response.ok) {
    throw new Error(
      `${base} answered ${identity.pathname} with HTTP ${response.status}, so ` +
        'it is not this version of scripts/serve-storybook.mjs.'
    );
  }
  const { root } = await response.json();
  return root;
}

/**
 * Return the base URL for a gate, checking a default URL first.
 *
 * @param {string} variable - The environment variable that overrides the URL.
 * @param {string} [fallback] - The URL used when the variable is unset.
 * @returns {Promise<string>} The base URL to test.
 */
export async function storybookGateUrl(
  variable,
  fallback = 'http://127.0.0.1:6099'
) {
  if (process.env[variable]) return process.env[variable];

  let root;
  try {
    root = await servedRoot(fallback);
  } catch (error) {
    root = null;
    console.error(`${variable} is unset and ${error.message}`);
  }
  if (
    root &&
    (root === repoRoot || root.startsWith(`${repoRoot}${path.sep}`))
  ) {
    return fallback;
  }
  if (root) {
    console.error(
      `${variable} is unset and ${fallback} serves ${root}, which is not in ` +
        `this checkout (${repoRoot}).`
    );
  }
  console.error(
    'Run `node scripts/run-storybook-gates.mjs`, which serves this ' +
      `checkout's build on a free port, or set ${variable} to test another ` +
      'server on purpose.'
  );
  process.exit(1);
}
