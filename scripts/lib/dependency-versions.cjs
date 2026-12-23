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
 * @param {Record<string, string>} resolutions - package.json `resolutions`.
 * @param {Record<string, {version?: string}>} lock - The parsed yarn.lock.
 * @returns {string[]} One message per patch that no lockfile entry uses.
 */
function checkPatchResolutions(resolutions = {}, lock = {}) {
  const descriptors = new Set(
    Object.keys(lock).flatMap(key => key.split(/,\s*/))
  );
  const errors = [];
  for (const [from, to] of Object.entries(resolutions)) {
    if (typeof to !== 'string' || !to.startsWith('patch:')) continue;
    const name = from.match(/^(@[^/]+\/[^@]+|[^@]+)/)?.[1];
    if (!name || descriptors.has(`${name}@${to}`)) continue;
    const locked = Object.entries(lock)
      .filter(([key]) =>
        key.split(/,\s*/).some(descriptor => descriptor.startsWith(`${name}@`))
      )
      .map(([, record]) => record?.version)
      .filter(Boolean);
    const patch = to.split('#')[1] || to;
    errors.push(
      `${from}: the patch ${patch} is no longer applied; ${name} is locked at ${[...new Set(locked)].sort().join(', ') || 'no version'}. Port the patch to that version or remove it deliberately.`
    );
  }
  return errors;
}

module.exports = { checkDependencyVersions, checkPatchResolutions };
