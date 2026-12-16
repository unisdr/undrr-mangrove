import { packageImports } from '../docsImports';
import { componentEntryNames } from '../../scripts/published-paths.cjs';

const entries = componentEntryNames();

test('uses published bundles, aliases and default-only exports for the current story', () => {
  const source = `import {
  TreeItem,
  MegaMenu as Menu,
  Breadcrumbcomponent,
  Drawer,
  Example,
} from '@undrr/undrr-mangrove';

const DrawerDemo = () => <Menu><TreeItem /><Breadcrumbcomponent /><Example /></Menu>;`;
  expect(packageImports(source, entries))
    .toBe(`import { TreeItem } from '@undrr/undrr-mangrove/components/Tree.js';
import Menu from '@undrr/undrr-mangrove/components/MegaMenu.js';
import { Breadcrumbcomponent } from '@undrr/undrr-mangrove/components/Breadcrumbs.js';
// Example is a local example, unavailable in the npm package.

const DrawerDemo = () => <Menu><TreeItem /><Breadcrumbcomponent /><Example /></Menu>;`);
});

test('preserves explicit imports and JSX without inferred root imports', () => {
  const source =
    "import { Drawer } from '@undrr/undrr-mangrove/components/Drawer.js';\n<Drawer />";
  expect(packageImports(source, entries)).toBe(source);
});
