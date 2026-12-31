/** Lowest version in the React peer range, which must be a plain `>=x.y.z`. */
function lowestReactVersion(peerDependencies) {
  const { react, 'react-dom': reactDom } = peerDependencies ?? {};
  if (react !== reactDom)
    throw new Error(
      `The react (${react}) and react-dom (${reactDom}) peer ranges must match.`
    );
  const version = react?.match(/^>=(\d+\.\d+\.\d+)$/)?.[1];
  if (!version)
    throw new Error(
      `Expected a React peer range like >=19.0.0, found ${react}.`
    );
  return version;
}

const isComponent = value =>
  typeof value === 'function' || Boolean(value?.$$typeof);

/** The component a bundle is named after, or its only component export. */
function packagedComponent(name, module) {
  return [
    module[name],
    module.default,
    ...Object.entries(module)
      .filter(([key]) => /^[A-Z][a-z]/.test(key))
      .map(([, value]) => value),
  ].find(isComponent);
}

module.exports = { lowestReactVersion, packagedComponent };
