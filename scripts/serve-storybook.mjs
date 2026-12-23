/**
 * Serve the production Storybook for standalone browser regression gates
 * and manual delivery checks. Vitest story tests start their own browser
 * server and do not use this script.
 *
 * Usage: node scripts/serve-storybook.mjs [directory] [port]
 * The default port is 6099; 6006 belongs to the development Storybook.
 * Port 0 asks the operating system for a free port; the startup line names
 * the one it got. scripts/run-storybook-gates.mjs serves that way.
 * Fail on EADDRINUSE so a gate cannot silently test another checkout.
 *
 * GET /__serve-storybook.json answers with the directory being served, so a
 * gate can tell this checkout's server from another checkout's on the same
 * port. See scripts/lib/storybook-gate-url.mjs.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { IDENTITY_PATH, repoRoot } from './lib/storybook-gate-url.mjs';

const root = path.resolve(process.argv[2] || 'docs-build-temp');
const port = Number(process.argv[3] ?? 6099);

const contentTypes = {
  '.css': 'text/css',
  // Legacy webfont format. Served as application/octet-stream it still loads,
  // but the census of a real build output turned it up alongside .mp4, and a
  // wrong type is the kind of difference that only shows up in CI.
  '.eot': 'application/vnd.ms-fontobject',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  // A <video> element ignores a source served as application/octet-stream, so
  // a story asserting on playback would pass under `yarn storybook` — where
  // webpack-dev-server sets video/mp4 — and fail only here.
  '.mp4': 'video/mp4',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.scss': 'text/x-scss; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

if (!fs.existsSync(root)) {
  console.error(`serve-storybook: no such directory: ${root}`);
  process.exit(1);
}

/**
 * Send a short error response, and log it.
 *
 * Without the log, a request this server refuses is invisible: the only thing
 * it printed was its startup banner, so a CI failure caused here showed up as
 * unexplained test failures with nothing on the server side to read.
 *
 * @param {http.IncomingMessage} request - The request being answered.
 * @param {http.ServerResponse} response - The response to write.
 * @param {number} status - The HTTP status code.
 * @param {string} body - The response body.
 * @returns {void}
 */
const fail = (request, response, status, body) => {
  console.error(`serve-storybook: ${status} ${request.method} ${request.url}`);
  if (response.headersSent) {
    response.destroy();
    return;
  }
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(body);
};

const server = http.createServer((request, response) => {
  try {
    // `decodeURIComponent` throws URIError on a malformed percent-escape — a
    // request for `/%zz` is enough. Unhandled, that threw out of the handler
    // and took the whole process with it: the next request got ECONNREFUSED,
    // and in CI that cascaded into every remaining suite failing with no
    // explanation anywhere. See unisdr/undrr-mangrove#1244.
    const requested = decodeURIComponent(request.url.split('?')[0]);
    if (requested === IDENTITY_PATH) {
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      // realpath, so a symlinked checkout compares equal to its real path.
      // `checkout` is this script's own checkout: the served directory alone
      // cannot tell a worktree nested in a checkout from the checkout itself.
      response.end(
        JSON.stringify({ root: fs.realpathSync(root), checkout: repoRoot })
      );
      return;
    }
    let file = path.join(root, requested);

    // Keep `..` in a request path from reaching outside the served build.
    if (file !== root && !file.startsWith(`${root}${path.sep}`)) {
      fail(request, response, 403, 'Forbidden');
      return;
    }

    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      file = path.join(file, 'index.html');
    }

    if (!fs.existsSync(file)) {
      fail(request, response, 404, 'Not found');
      return;
    }

    response.writeHead(200, {
      'Content-Type':
        contentTypes[path.extname(file)] || 'application/octet-stream',
      // Without this the responses carry no validator of any kind — no ETag,
      // no Last-Modified, no Cache-Control — and Chromium is then free to
      // apply heuristic caching. Storybook's chunk filenames are not fully
      // content-hashed, so a rebuild into the same directory left the browser
      // mixing fresh chunks with stale ones and running a story that matches
      // no commit. That cost an afternoon before it was understood: the
      // symptom is an assertion failing against markup the source cannot
      // produce. Nothing here is worth caching — the whole point of this
      // server is to serve the build that was just made.
      'Cache-Control': 'no-store',
    });

    const stream = fs.createReadStream(file);
    stream.on('error', error => {
      console.error(`serve-storybook: 500 ${request.url} — ${error.message}`);
      response.destroy();
    });
    stream.pipe(response);
  } catch (error) {
    fail(request, response, 400, `Bad request: ${error.message}`);
  }
});

// Without this, a port already in use threw an unhandled EADDRINUSE and exited
// 1. CI backgrounds this script with `&`, so bash never sees that exit status:
// the next step's `curl --retry-connrefused` then spent thirty seconds retrying
// and reported a health-check timeout, naming the wrong cause.
//
// Exiting loudly is not enough on its own when something else already holds
// the port: a backgrounded `&` hides this message, and a readiness check then
// succeeds against the other server. With several checkouts on one machine
// that server is usually another checkout's Storybook, so the gates test the
// wrong build, and time out when that checkout rebuilds or stops its server.
server.on('error', error => {
  console.error(`serve-storybook: ${error.message}`);
  if (error.code === 'EADDRINUSE') {
    console.error(
      `serve-storybook: port ${port} is already in use, often by another ` +
        "checkout's serve-storybook. Stop that server, or run " +
        '`node scripts/run-storybook-gates.mjs`, which serves this ' +
        'checkout on a free port.'
    );
  }
  process.exit(1);
});

// A throw from outside the request handler — anything asynchronous — would
// otherwise also exit silently. Exiting is still the right move, because the
// server's state after one is unknown; the point is that it says so first.
process.on('uncaughtException', error => {
  console.error(`serve-storybook: fatal: ${error.stack || error.message}`);
  process.exit(1);
});

// scripts/run-storybook-gates.mjs keeps this server's stdin open and sets
// SERVE_STORYBOOK_EXIT_WITH_STDIN. If the runner dies without cleaning up,
// even from SIGKILL, the pipe closes and the server follows it instead of
// holding a port and a stale build for the rest of the session.
if (process.env.SERVE_STORYBOOK_EXIT_WITH_STDIN === '1') {
  process.stdin.on('end', () => process.exit(0));
  process.stdin.on('error', () => process.exit(0));
  process.stdin.resume();
}

server.listen(port, () => {
  // scripts/run-storybook-gates.mjs reads the port from this line.
  console.log(
    `serve-storybook: ${root} on http://127.0.0.1:${server.address().port}`
  );
});
