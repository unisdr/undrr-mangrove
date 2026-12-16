// Storybook combines every component referenced by a file into one root
// import. Only the individual webpack entries ship, and a few are default-only.
const defaultOnly = new Set([
  'MegaMenu',
  'QuoteHighlight',
  'ScrollContainer',
  'ShareButtons',
  'UserFeedback',
]);
const bundles = new Map([
  ['Breadcrumbcomponent', 'Breadcrumbs'],
  ['TreeItem', 'Tree'],
  ['SearchWidget', 'SyndicationSearchWidget'],
]);

// The language decorator is absent from the copied JSX.
const localeDecorator =
  /^import \{ I18nProvider \} from 'react-aria-components';\n/m;
const rootImport =
  /^import\s*\{([^}]+)\}\s*from\s*['"]@undrr\/undrr-mangrove['"];?/m;

export function packageImports(
  code,
  entries = globalThis.MANGROVE_COMPONENT_ENTRIES
) {
  const match = rootImport.exec(code);
  if (!match) return code;

  if (!code.includes('<I18nProvider')) code = code.replace(localeDecorator, '');
  const body = code.replace(rootImport, '');
  const identifiers = new Set(body.match(/[\w$]+/g));
  const imports = [];
  if (/\buseState\(/.test(body) && !/^import .*\buseState\b/m.test(code)) {
    imports.push("import { useState } from 'react';");
  }
  for (const binding of match[1].split(',')) {
    const [name, local = name] = binding.trim().split(/\s+as\s+/);
    if (!name || !identifiers.has(local)) continue;

    const bundle = bundles.get(name) || name;
    if (!entries.includes(bundle)) {
      imports.push(
        `// ${local} is a local example, unavailable in the npm package.`
      );
      continue;
    }
    const specifier = defaultOnly.has(name) ? local : `{ ${binding.trim()} }`;
    imports.push(
      `import ${specifier} from '@undrr/undrr-mangrove/components/${bundle}.js';`
    );
  }
  return code.replace(rootImport, imports.join('\n'));
}
