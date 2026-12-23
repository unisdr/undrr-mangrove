/** Validate framework versions in the parsed Yarn lockfile, including nested copies. */
function checkDependencyVersions(lock) {
  const versions = new Map();
  for (const record of Object.values(lock)) {
    const name = record?.resolution?.match(/^(@[^/]+\/[^@]+|[^@]+)@/)?.[1];
    if (!name || typeof record.version !== 'string') continue;
    if (!versions.has(name)) versions.set(name, new Set());
    versions.get(name).add(record.version);
  }

  const errors = [];
  const singleVersion = name => {
    const found = [...(versions.get(name) || [])].sort();
    if (found.length !== 1) {
      errors.push(
        `${name}: expected one locked version, found ${found.join(', ') || 'none'}.`
      );
      return undefined;
    }
    return found[0];
  };

  const react = singleVersion('react');
  const reactDom = singleVersion('react-dom');
  if (react && reactDom && react !== reactDom)
    errors.push(`React (${react}) and React DOM (${reactDom}) must match.`);

  const storybook = singleVersion('storybook');
  // These two support packages have independent release/version schedules.
  const independentPackages = new Set([
    '@storybook/global',
    '@storybook/icons',
  ]);
  if (storybook) {
    for (const [name, found] of versions) {
      if (
        !independentPackages.has(name) &&
        (name.startsWith('@storybook/') ||
          name === 'create-storybook' ||
          name === 'eslint-plugin-storybook') &&
        [...found].some(version => version !== storybook)
      ) {
        errors.push(
          `${name}: locked ${[...found].sort().join(', ')}; align with storybook ${storybook}.`
        );
      }
    }
  }
  return errors;
}

/**
 * Check that every `patch:` resolution in package.json is still applied.
 *
 * A resolution key names an exact descriptor, such as `storybook@npm:11.0.3`.
 * When a dependency update moves the package to another version, nothing
 * requests that descriptor any more: Yarn installs the new version unpatched
 * without a warning. The Storybook bookmarked-controls patches were lost this
 * way in #1602, which surfaced only as a browser gate timeout after a full
 * build.
 *
 * A patch counts as applied when a lockfile entry for the same package
 * resolves through the same patch file. Matching on the `resolution` field
 * rather than the lockfile key keeps this independent of how the resolution
 * was spelled (encoded or not, with or without `npm:`, relative or `~/` path)
 * and of the key or glob form used on the left of the resolution.
 *
 * @param {Record<string, string>} resolutions - package.json `resolutions`.
 * @param {Record<string, {version?: string, resolution?: string}>} lock - The
 *   parsed yarn.lock.
 * @returns {string[]} One message per patch that no lockfile entry uses.
 */
function checkPatchResolutions(resolutions = {}, lock = {}) {
  // `patch:<name>@<source>#<patch files>`; the name may be scoped.
  const parse = descriptor =>
    descriptor.match(/^patch:(@[^/@]+\/[^@]+|[^@]+)@[^#]*#(.+)$/);
  // Yarn keeps the patch path but may append `::version=...&hash=...` and, for a
  // path relative to the project, `::locator=...`. It also URL-encodes `:` and
  // `@` inside the descriptor, and may or may not re-encode what the
  // resolution spelled out. Compare the decoded patch path only.
  const patchPath = files => {
    const path = files.split('::')[0];
    try {
      return decodeURIComponent(path);
    } catch {
      return path;
    }
  };
  const lockName = record =>
    record?.resolution?.match(/^(@[^/@]+\/[^@]+|[^@]+)@/)?.[1];

  const applied = new Set();
  const lockedVersions = new Map();
  for (const record of Object.values(lock)) {
    const name = lockName(record);
    if (!name) continue;
    if (typeof record.version === 'string') {
      if (!lockedVersions.has(name)) lockedVersions.set(name, new Set());
      lockedVersions.get(name).add(record.version);
    }
    const resolved = record.resolution.slice(name.length + 1);
    const patch = resolved.startsWith('patch:') && parse(resolved);
    if (patch && patch[1] === name)
      applied.add(`${name}#${patchPath(patch[2])}`);
  }

  const errors = [];
  for (const [from, to] of Object.entries(resolutions)) {
    if (typeof to !== 'string' || !to.startsWith('patch:')) continue;
    const patch = parse(to);
    if (!patch) {
      errors.push(`${from}: cannot read the patch descriptor ${to}.`);
      continue;
    }
    const [, name, files] = patch;
    if (applied.has(`${name}#${patchPath(files)}`)) continue;
    const locked = [...(lockedVersions.get(name) || [])].sort();
    errors.push(
      `${from}: the patch ${patchPath(files)} is no longer applied; ${name} is locked at ${locked.join(', ') || 'no version'}. Port the patch to that version or remove it deliberately.`
    );
  }
  return errors;
}

module.exports = { checkDependencyVersions, checkPatchResolutions };
