/** @jest-environment node */
const fs = require('node:fs');
const path = require('node:path');

const site = ['docs-build-temp', '_site'].find(dir =>
  fs.existsSync(path.join(dir, 'index.json'))
);
const read = file => fs.readFileSync(path.join(site, file), 'utf8');

(site ? test : test.skip)('Delta 2027 links resolve from each manifest', () => {
  const { version, urls } = JSON.parse(read('llms.json'));
  const { library } = JSON.parse(read('ai-components/index.json'));
  const theme = urls.css['delta-2027'];
  const nested = library.quickstart.cssThemes['delta-2027'];
  const guide = read('llms.txt');
  expect(guide).toContain(theme);
  if (Number.parseInt(version, 10) >= 3 && !version.includes('-')) {
    expect(theme).toBe(
      `https://assets.undrr.org/mangrove/${version}/css/style-delta-2027.css`
    );
    expect(nested).toBe(theme);
    expect(guide).toContain('/main/tokens/mangrove.tokens.json');
  } else {
    expect(theme).toBe('./css/style-delta-2027.css');
    expect(path.join('ai-components', nested)).toBe(path.normalize(theme));
    expect(read(theme)).toContain('.mg-theme-delta-2027');
    expect(guide).not.toContain('/main/tokens/mangrove.tokens.json');
  }
});
