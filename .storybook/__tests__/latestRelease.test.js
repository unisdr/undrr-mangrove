import { latestRelease } from '../latestRelease.js';

it('shows only the latest dated stable notes and preserves the upgrade example', () => {
  const changelog = `# Changelog

## Unreleased

Planned changes.

## 3.0.0, unreleased

Future release.

## 3.0.0-rc.1, 2026-03-02

Preview.

## 2.4.0, 2026-03-01

See the [GitHub Release](https://github.com/example/repo/releases/tag/v2.4.0).

Try the new styles.

### CDN

\`\`\`css
@import 'style.css';
\`\`\`

## 2.3.0, 2026-02-01

Previous release.`;
  const release = latestRelease(changelog);
  expect(release.version).toBe('2.4.0');
  expect(release.summary).toBe('Try the new styles.');
  expect(release.notes).toMatch(/^## 2.4.0, 2026-03-01/);
  expect(release.notes).toContain("@import 'style.css';");
  expect(release.notes).not.toContain('Previous release');
});

it('accepts earlier release heading formats supported by the manifest', () => {
  const notes = '## [2.4.0] — 2026-03-01\n\nUpdate your theme.';
  expect(latestRelease(notes)).toEqual({
    version: '2.4.0',
    summary: 'Update your theme.',
    notes,
  });
});
