/** @jest-environment node */
const fs = require('node:fs');
const path = require('node:path');
const { icons } = require('../../stories/Atom/Icons/Icons.json');

test('gallery icons have unique names and complete metadata', () => {
  expect(icons.length).toBeGreaterThan(0);
  expect(new Set(icons.map(icon => icon.name)).size).toBe(icons.length);
  for (const { name, label, source } of icons) {
    expect(name).toMatch(/\S/);
    expect(label).toMatch(/\S/);
    expect(source).toMatch(/\S/);
  }
});

// CI moves the production build to _site before Jest. A fresh checkout has neither.
const site = ['docs-build-temp', '_site'].find(dir =>
  fs.existsSync(path.join(dir, 'index.json'))
);
const read = file => fs.readFileSync(path.join(site, file), 'utf8');

(site ? test : test.skip)(
  'icon discovery links lead to the complete static inventory',
  () => {
    const { urls } = JSON.parse(read('llms.json'));
    const index = JSON.parse(read('ai-components/index.json'));
    const file = 'ai-components/components-icons.json';
    expect(urls.icons).toBe(new URL(file, urls.storybook).href);
    expect(index.library.iconsUrl).toBe(urls.icons);
    expect(
      index.components.find(entry => entry.id === 'components-icons').detailsUrl
    ).toBe(urls.icons);
    expect(read('llms.txt')).toContain(urls.icons);
    expect(JSON.parse(read(file)).availableIcons).toEqual(icons);
  }
);
