import { parseChangelog } from '../scripts/ai-manifest/parse-changelog.js';

// Share the manifest's release rules. Keep the original Markdown so that
// headings, code samples and links render exactly as in the full changelog.
export function latestRelease(markdown) {
  for (const section of markdown.split(/^## /m).slice(1)) {
    const notes = `## ${section.trim()}`;
    const [release] = parseChangelog(notes);
    if (!release || release.isPrerelease) continue;

    // Only the introductory paragraph belongs on the landing page. In a
    // release without bullets, the manifest summary can include code samples.
    const summary = notes
      .split(/^### /m, 1)[0]
      .split(/\n\s*\n/)
      .slice(1)
      .find(text => !text.includes('[GitHub Release]') && !/^[-*] /.test(text));
    return { version: release.version, summary, notes };
  }
  throw new Error('No dated stable release in CHANGELOG.md');
}
