/** @jest-environment node */
/**
 * The production browser gates must test this checkout's build. With several
 * checkouts on one machine, `yarn serve-storybook &` on port 6099 used to let
 * a gate test whichever checkout held the port. These tests hold the pieces
 * that prevent it: serve-storybook's identity response and free-port mode,
 * its EADDRINUSE message, the gates' default-URL check, and the runner's
 * argument handling.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const repoRoot = fs.realpathSync(path.resolve(__dirname, '..', '..'));
const serveScript = path.join(repoRoot, 'scripts', 'serve-storybook.mjs');
const runner = path.join(repoRoot, 'scripts', 'run-storybook-gates.mjs');
const helper = path.join(repoRoot, 'scripts', 'lib', 'storybook-gate-url.mjs');

const servers = [];

/**
 * Start serve-storybook and resolve with its base URL once it listens.
 *
 * @param {string} dir - Directory to serve.
 * @param {number|string} port - Port to ask for.
 * @returns {Promise<string>} The announced base URL.
 */
const serve = (dir, port = 0) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [serveScript, dir, String(port)], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    servers.push(child);
    let out = '';
    child.stdout.on('data', chunk => {
      out += chunk;
      const match = out.match(/ on (http:\/\/127\.0\.0\.1:\d+)/);
      if (match) resolve(match[1]);
    });
    child.once('exit', code => reject(new Error(`exited ${code}`)));
  });

/**
 * Run storybookGateUrl in a child process, as a gate does at startup.
 *
 * @param {string} fallback - The gate's default URL.
 * @param {object} [env] - Extra environment variables.
 * @returns {import('child_process').SpawnSyncReturns<string>}
 */
const resolveGateUrl = (fallback, env = {}) =>
  spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import { storybookGateUrl } from ${JSON.stringify(helper)};
       console.log(await storybookGateUrl('PROBE_STORYBOOK_URL', ${JSON.stringify(fallback)}));`,
    ],
    {
      encoding: 'utf8',
      env: { ...process.env, PROBE_STORYBOOK_URL: '', ...env },
    }
  );

let outside;
beforeEach(() => {
  outside = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), 'mangrove-serve-'))
  );
  fs.writeFileSync(path.join(outside, 'index.json'), '{}');
});

afterEach(() => {
  for (const child of servers.splice(0)) child.kill();
  fs.rmSync(outside, { recursive: true, force: true });
});

test('port 0 serves on a free port and reports the directory it serves', async () => {
  const base = await serve(outside);
  expect(base).not.toMatch(/:0$/);
  const response = await fetch(`${base}/__serve-storybook.json`);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({ root: outside });
});

test('a taken port fails loudly and names the way out', async () => {
  const base = await serve(outside);
  const port = new URL(base).port;
  const second = spawnSync(process.execPath, [serveScript, outside, port], {
    encoding: 'utf8',
  });
  expect(second.status).toBe(1);
  expect(second.stderr).toContain('EADDRINUSE');
  expect(second.stderr).toContain('run-storybook-gates.mjs');
});

test("a gate's default URL is refused when it serves another checkout", async () => {
  const base = await serve(outside);
  const result = resolveGateUrl(base);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(`serves ${outside}, which is not in`);
  expect(result.stdout).toBe('');
});

test("a gate's default URL is used when it serves this checkout", async () => {
  const base = await serve(path.join(repoRoot, 'scripts'));
  const result = resolveGateUrl(base);
  expect(result.stderr).toBe('');
  expect(result.stdout.trim()).toBe(base);
});

test("a gate's default URL is refused when nothing answers", async () => {
  const base = await serve(outside);
  for (const child of servers.splice(0)) {
    const exited = new Promise(resolve => child.once('exit', resolve));
    child.kill();
    await exited;
  }
  const result = resolveGateUrl(base);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('nothing answered');
});

test('an explicit URL is used as given, without asking the server', () => {
  const result = resolveGateUrl('http://127.0.0.1:1', {
    PROBE_STORYBOOK_URL: 'https://preview.example/storybook/',
  });
  expect(result.status).toBe(0);
  expect(result.stdout.trim()).toBe('https://preview.example/storybook/');
});

test('the runner rejects an unknown gate and a directory without a build', () => {
  const unknown = spawnSync(process.execPath, [runner, 'not-a-gate'], {
    encoding: 'utf8',
  });
  expect(unknown.status).toBe(2);
  expect(unknown.stderr).toContain('unknown gate "not-a-gate"');

  const missing = spawnSync(
    process.execPath,
    [runner, '--dir', path.join(outside, 'absent'), 'storybook-html'],
    { encoding: 'utf8' }
  );
  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain('index.json not found');
});

test('every gate the runner knows has a script that reads its URL variable', () => {
  const source = fs.readFileSync(runner, 'utf8');
  const gates = [
    ...source.matchAll(/^ {2}'([\w-]+)': '(\w+_STORYBOOK_URL)',$/gm),
  ];
  expect(gates.length).toBeGreaterThanOrEqual(10);
  for (const [, gate, variable] of gates) {
    const script = fs.readFileSync(
      path.join(repoRoot, 'scripts', `test-${gate}.mjs`),
      'utf8'
    );
    expect(script).toContain(`storybookGateUrl(`);
    expect(script).toContain(`'${variable}'`);
  }
});
