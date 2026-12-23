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
 * The identity a serve-storybook server reports.
 *
 * @typedef {object} ServerIdentity
 * @property {string} root - The directory it serves, as a real path.
 * @property {string} checkout - The checkout its serve-storybook.mjs belongs
 *   to, as a real path.
 */

/**
 * Ask a serve-storybook server which checkout it belongs to and which
 * directory it serves.
 *
 * @param {string} base - The server's base URL.
 * @returns {Promise<ServerIdentity>} The server's identity.
 * @throws {Error} When nothing answers, or the answer is not serve-storybook's.
 */
export async function serverIdentity(base) {
  const identityUrl = new URL(IDENTITY_PATH, `${base.replace(/\/$/, '')}/`);
  let response;
  try {
    response = await fetch(identityUrl);
  } catch (error) {
    throw new Error(
      `nothing answered at ${base} (${error.cause?.code || error.message}).`
    );
  }
  if (!response.ok) {
    throw new Error(
      `${base} answered ${identityUrl.pathname} with HTTP ${response.status}, so ` +
        'it is not this version of scripts/serve-storybook.mjs.'
    );
  }
  let identity;
  try {
    identity = await response.json();
  } catch {
    identity = null;
  }
  if (typeof identity?.root !== 'string') {
    throw new Error(
      `${base} answered ${IDENTITY_PATH} without a served directory, so it ` +
        'is not this version of scripts/serve-storybook.mjs.'
    );
  }
  return identity;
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

  let identity = null;
  try {
    identity = await serverIdentity(fallback);
  } catch (error) {
    console.error(`${variable} is unset and ${error.message}`);
  }
  // Compare the checkout as well as the directory. A worktree under
  // .claude/worktrees/ sits inside the main checkout, so a prefix test on the
  // served directory alone accepts a worktree's server from the main one.
  const { root, checkout } = identity ?? {};
  if (
    checkout === repoRoot &&
    (root === repoRoot || root.startsWith(`${repoRoot}${path.sep}`))
  ) {
    return fallback;
  }
  if (identity) {
    console.error(
      `${variable} is unset and ${fallback} serves ${root} from the ` +
        `checkout at ${checkout ?? 'an unknown path'}, not this checkout ` +
        `(${repoRoot}).`
    );
  }
  console.error(
    'Run `node scripts/run-storybook-gates.mjs`, which serves this ' +
      `checkout's build on a free port, or set ${variable} to test another ` +
      'server on purpose.'
  );
  process.exit(1);
}
