# Component guide

> Edits to this file show up on both [GitHub](https://github.com/PreventionWeb/undrr-mangrove/blob/main/docs/COMPONENT-GUIDE.md) and in [Storybook](https://mangrove.undrr.org/?path=/docs/contributing-build-a-component-step-by-step--docs).

A step-by-step tutorial for building a new component in Mangrove from scratch. For code standards (React patterns, BEM, PropTypes, JSDoc), see the [component standards](https://mangrove.undrr.org/?path=/docs/contributing-component-standards--docs) in Storybook.

For component motion, follow [Motion and animation](MOTION.md): purpose, timing tokens, reduced motion, progress indicators, forced colours and RTL.

For built-in interface copy, follow [UI translations](UI-TRANSLATIONS.md):
runtime `lang` selection, component-owned catalogues, explicit label overrides,
HTML language boundaries and hydration. Keep consumer content separate from
translated control labels, and exercise the runtime contract in locale stories.

## Decision tree: what files do I need?

```
Does the component need React?
│
├─ No (CSS/HTML only)
│   → JSX + SCSS + stories + tests + MDX + AI manifest entry
│
└─ Yes
    │
    ├─ npm only (consumed via
    │   `import { X } from '@undrr/undrr-mangrove/components/X.js'`)
    │   → All of the above + a webpack entry + add export to src/index.js
    │
    └─ Drupal integration (rendered into server HTML via data attributes)
        → All of the above + fromElement.js + hydrate.js + webpack entry
          + fromElement tests + AI manifest SAMPLE_PROPS (optional)
```

A webpack entry is what publishes a component. The build writes `dist/components/`; the npm tarball publishes those bundles
as `components/`, without `src/`. An export added to `src/index.js` alone
reaches no npm consumer — see unisdr/undrr-mangrove#1252.

## Reference component: Pager

The Pager component (`stories/Components/Pager/`) demonstrates every file a Drupal-integrated component needs:

```
stories/Components/Pager/
├── Pager.jsx                       # React component
├── Pager.stories.jsx               # Storybook stories (CSF3)
├── Pager.mdx                       # Documentation
├── pager.scss                      # Styles
├── Pager.fromElement.js            # Layer 2: DOM → props extraction
├── Pager.hydrate.js                # Barrel re-exporting component + fromElement
├── components/                     # Sub-components (PagerList, PagerRange, PagerJump)
└── __tests__/
    ├── Pager.test.jsx              # Component tests (jest-axe, RTL)
    └── Pager.fromElement.test.js   # Prop extraction tests
```

Refer to these files as you follow each step below.

## Step 1: Create the React component

Create `stories/Components/{Category}/{ComponentName}/{ComponentName}.jsx` as a functional component with hooks, destructured props with defaults, JSDoc, PropTypes, and BEM class names prefixed with `mg-`.

> **Accessibility first**: Before writing JSX, review the [accessibility requirements](ACCESSIBILITY.md) for semantic HTML, keyboard interaction patterns, and ARIA attributes. It's much easier to build in accessibility from the start than to add it later.

Document each JavaScript prop with a typed `@param` immediately above the component. Storybook uses these types for the props table and Controls. Keep PropTypes in sync for React 18 development warnings. For TypeScript, document the props type directly.

See `Pager.jsx` for a complete example and the [component standards](https://mangrove.undrr.org/?path=/docs/contributing-component-standards--docs) for the prop checks to run before submitting.

## Step 2: Create the SCSS file

Create `stories/Components/{Category}/{ComponentName}/component-name.scss` using SCSS variables from `_variables.scss` and BEM naming. For z-index: use `$mg-z-index-*` tokens for global stacking (fixed, sticky, portaled elements) and derive backdrops with `$token - 1` arithmetic; use raw values with comments for local stacking inside a component's own stacking context — see [Design decisions/Z-index layers](https://mangrove.undrr.org/?path=/docs/design-decisions-z-index-layers--docs). See the [component standards](https://mangrove.undrr.org/?path=/docs/contributing-component-standards--docs) for styling guidelines.

Every component stylesheet must begin with a docblock comment containing a concise 1–2 sentence description of what the component does and a link to its full `.mdx` documentation file on GitHub:

```scss
/**
 * Component Name (ComponentName)
 *
 * Brief 1-2 sentence description of the component purpose, layout, and behaviors.
 *
 * Full documentation:
 * https://github.com/PreventionWeb/undrr-mangrove/blob/main/stories/Components/{Category}/{ComponentName}/{ComponentName}.mdx
 */
```

**Then add the import to `stories/assets/scss/_components.scss`:**

```scss
@use "../../Components/{Category}/{ComponentName}/component-name";
```

This is required — without it, your styles won't be included in any theme's compiled CSS.

## Step 3: Write Storybook stories

Create `stories/Components/{Category}/{ComponentName}/{ComponentName}.stories.jsx` using CSF3 object syntax (not `Template.bind({})`). Set `component` in the default export for autodocs.

Use `{ args: {} }` for simple stories, `{ render: (args) => ... }` when you need custom JSX wrapping. See the [component standards](https://mangrove.undrr.org/?path=/docs/contributing-component-standards--docs) for story format details.

### Storybook ID derivation

The Storybook path becomes a kebab-case ID used in URLs and AI manifest references:

```
title: 'Components/Cards/Vertical card'  →  components-cards-vertical-card
```

## Step 4: Write tests

Create `stories/Components/{Category}/{ComponentName}/__tests__/{ComponentName}.test.jsx` with React Testing Library and `jest-axe` for accessibility. See [TESTING.md](TESTING.md) for patterns and `Pager.test.jsx` for a complete example.

## Step 5: Write MDX documentation

Create `stories/Components/{Category}/{ComponentName}/{ComponentName}.mdx` with overview, usage examples, props table, CSS class reference, and changelog. See `Pager.mdx` for the full structure and the [component standards](https://mangrove.undrr.org/?path=/docs/contributing-component-standards--docs) for documentation requirements.

Import Storybook doc blocks from `@storybook/addon-docs/blocks` (not `@storybook/blocks`, which was removed in Storybook 9):

```mdx
import { Meta, Canvas } from '@storybook/addon-docs/blocks';
```

### Write for two audiences

Component MDX docs serve two audiences:
- **Consumers** need quick integration details (what it does, working example, props).
- **Maintainers** need context (`why`, edge cases, limitations, history).

Put consumer content first and maintainer depth near the end. Use this order:
1. What it does (one sentence)
2. Live examples (`<Canvas>`)
3. How to use it (usage snippet + props table)
4. Behaviors and constraints
5. Accessibility
6. Implementation notes / known limitations (maintainer depth)
7. Server-rendered / CDN usage (if applicable)
8. Changelog

Keep CDN/server-rendered guidance near the end unless it is the primary
integration path, in which case move it up and note why.

Avoid implementation internals in usage/props sections; move those to maintainer
notes or code comments.

For contributor-only content within a section, use a labelled blockquote:

```mdx
> **Implementation note (for contributors):** Why this works the way it does.
```

For larger contributor-only content, use a dedicated section or multiple labeled
callouts. See [Writing guidelines — Callout labels](WRITING.md).

See [Writing guidelines — Write for two audiences](WRITING.md) for the full principle.


### Linking within Storybook docs

All MDX docs and embedded JSX stories render inside Storybook's **preview iframe** at `iframe.html`. Plain `<a href>` clicks navigate the iframe directly — stripping the Storybook UI shell, and root-relative `href`s also break on any copy of Storybook served from a subpath rather than a domain root.

**Use `<LinkTo>` for prose story links** — it sends a channel message to the Storybook manager and works on any deployment path:

```mdx
import LinkTo from '@storybook/addon-links/react';

See the <LinkTo kind="components-navigation-pager" story="docs">Pager</LinkTo> component.
```

**Use `linkTo` + `addons.getChannel()` for interactive navigation** (e.g., a card that navigates AND switches a global like the theme). Do NOT use Storybook hooks (`useGlobals`, `useArgs`) in regular React components — they only work inside story/decorator functions. Use `addons.getChannel().emit()` instead:

```jsx
import { linkTo } from '@storybook/addon-links';
import { addons } from 'storybook/preview-api';

function NavCard({ theme }) {
  function handleClick(e) {
    e.preventDefault();
    addons.getChannel().emit('updateGlobals', { globals: { theme } });
    linkTo('Brand/Brand identity', 'Docs')();
  }
  return <button onClick={handleClick}>Go</button>;
}
```

**Never hand-write `<a href="/?path=...">` or `<a href="?path=...">` in JSX.** A raw anchor navigates the iframe directly, because nothing intercepts the click.

**Markdown links to `?path=/docs/…` are fine, and are the right form in prose.** A markdown link in MDX — and in a `docs/*.md` file rendered through the `<Markdown>` block — compiles to Storybook's own `AnchorMdx`, which cancels the click and emits `NAVIGATE_URL` so the manager routes the page. `<LinkTo>` is still preferable when you know the story id, because it fails loudly on an unknown kind; use a markdown `?path=` link when you need a link inside a table cell, a heading, or plain Markdown that has no JSX.

Write it as `?path=/docs/…--docs` (query only), never `/docs/…--docs` — a leading slash is not a Storybook route and 404s on a built site. In a `docs/*.md` file that also renders on GitHub, keep the relative `FILE.md` link: `stories/Documentation/docsPageLinks.js` rewrites those to `?path=` links when the page is imported into Storybook. `scripts/__tests__/docs-links.test.js` enforces all of this.

**Add a review checklist reference** right after the `<Meta>` block. Copy the line as-is — the published Storybook URL is absolute because a relative path to a repo file 404s once the docs are built:

```mdx
<Meta of={ComponentNameStories} />

> If you are creating or modifying this component, see the [review checklist](https://mangrove.undrr.org/?path=/docs/contributing-build-a-component-review-checklist--docs) for Mangrove's component standards.

# Component name
```

## Step 6: Add hydration files (Drupal integration only)

If the component will render into server-generated HTML containers, create `fromElement.js`, `hydrate.js`, and `fromElement` tests. See [Adding hydration support](HYDRATION-AUTHORING.md) for the step-by-step walkthrough, `fromElement` patterns, barrel file format, and `Pager.fromElement.js` / `Pager.fromElement.test.js` for reference implementations.

## Step 7: Register for build

### webpack entry (every published component)

This is the step that puts a component in the npm package and on the CDN, whether or not it is hydrated into Drupal. In `webpack.config.js`, add to the second config block's `entry` object:

```js
entry: {
  // ... existing entries
  MyComponent: './stories/Components/{Category}/MyComponent/MyComponent.hydrate.js',
},
```

Point to `.hydrate.js` if the component has hydration files, otherwise `.jsx`.

### Repository entry point

In `src/index.js`, add the export:

```js
export { default as MyComponent } from '../stories/Components/{Category}/MyComponent/MyComponent';
```

This keeps the repository's own entry point complete — it is what `main` and `exports` in the root `package.json` resolve to, for a workspace or a repository-URL install. It does not publish anything on its own: the tarball ships no `src/`, so an npm consumer reaches the component through the webpack entry above, at `@undrr/undrr-mangrove/components/MyComponent.js`. See unisdr/undrr-mangrove#1252.

See the [distribution channels table](ARCHITECTURE.md#component-distribution-channels) for how registration affects where a component is available.

## Step 8: AI manifest (optional)

The AI manifest provides machine-readable component metadata for coding agents.
Required work depends on component type:

**Vanilla HTML component (auto-rendered):**
If your component renders cleanly in Node.js (no `window`/`document` APIs):
1. Add an entry to `scripts/ai-manifest/component-data.js` with at least `{ description: '...' }`
2. Add a `COMPONENT_IDS` entry in `scripts/ai-manifest/generate-ai-manifest.js`
3. Add a `buildSampleProps()` entry if the component needs props to render meaningful HTML
4. The build will auto-generate HTML examples from your component

**Vanilla HTML component (curated HTML):**
If your component uses browser APIs or the example is a multi-component composition:
1. Add an entry to `scripts/ai-manifest/component-data.js` with `description`, `cssClasses`, and `examples`

**React-only component:**
1. Add an entry to `REQUIRES_REACT` in `scripts/ai-manifest/component-data.js` with a note explaining why React is needed

For a new public CSS-property prefix, add its owner in `OWNERS`, its property
count in `MIN_PROPERTIES` and descriptions in
`scripts/ai-manifest/custom-properties.js`. Names and defaults come from compiled
CSS; the descriptions are maintained by hand. Follow the
[manifest review checklist](REVIEW-CHECKLIST.md#ai-discoverability-and-manifests)
when adding or changing markup, utilities or public properties.

Run `yarn validate-manifest` to verify your entries.

## Step 9: Verify

Run through this checklist before submitting:

```bash
# Tests pass (including new fromElement tests)
yarn test

# Build succeeds (component appears in dist/components/ if registered)
yarn build

# Linting passes
yarn lint

# AI manifest valid (if you updated manifest data)
yarn validate-manifest
```

### Final checklist

Run through the [review checklist](REVIEW-CHECKLIST.md) before submitting.

## Schema-first development workflow

If your component maps to one of the content archetypes in `schemas/` (card, statistic, quote, share-action, gallery, text-cta, navigation), follow this workflow so the component stays aligned with the canonical data contract.

### 1. Author the schema

Create or update the relevant `schemas/*.schema.js` using field helpers from `schemas/helpers.js`. Define canonical field names and types. Document any variations between archetypes in the `meta` object.

```js
// schemas/my-content.schema.js
import { schemaDocument, textField, imageObject } from './helpers.js';

export default schemaDocument({
  id: 'my-content',
  title: 'My content',
  description: 'Brief description of this content archetype.',
  schema: {
    type: 'object',
    properties: {
      title: textField('Heading text'),
      image: imageObject(),
    },
    required: ['title'],
  },
  meta: {
    implementors: ['MyComponent'],
  },
});
```

Run `yarn build:schemas --validate` to compile and validate the schema.

### 2. Implement the component

Use the exact field names from the schema as React props. Do not invent alternative names or abbreviations. If the schema says `image.src`, the prop is `image.src` — not `imgSrc`, `imageSrc`, or `img`.

### 3. Write stories

Use schema-valid data fixtures in story `args`. This documents the expected shape and ensures Storybook renders from real-world-compatible data.

```jsx
export const Default = {
  args: {
    title: 'Card title',
    image: { src: '/img.jpg', alt: 'Description' },
  },
};
```

### 4. Write contract tests

Create `ComponentName.contract.test.jsx` in `__tests__/`. A contract test validates the fixture against the schema with AJV, then renders and asserts that key content appears.

```jsx
// __tests__/MyComponent.contract.test.jsx
import { render, screen } from '@testing-library/react';
import { createAjv } from '../../../../schemas/ajv-setup.js';
import schema from '../../../../schemas/dist/my-content.schema.json';
import { MyComponent } from '../MyComponent';

const validate = createAjv().compile(schema);

const fixture = {
  title: 'Card title',
  image: { src: '/img.jpg', alt: 'Description' },
};

describe('MyComponent contract', () => {
  it('fixture is schema-valid', () => {
    expect(validate(fixture)).toBe(true);
  });

  it('renders schema-valid fixture', () => {
    render(<MyComponent {...fixture} />);
    expect(screen.getByText('Card title')).toBeInTheDocument();
  });
});
```

### 5. Run validation

```bash
yarn build:schemas && yarn test
```

The build step is required first because contract tests import from `schemas/dist/`, which is gitignored and generated at build time.

## Related documentation

- [Review checklist](REVIEW-CHECKLIST.md) — pre-submission component checklist
- [Architecture](ARCHITECTURE.md) — build system, distribution channels, and Drupal integration
- [Adding hydration support](HYDRATION-AUTHORING.md) — `fromElement` patterns, barrel files, and tests
- [Hydration guide](HYDRATION.md) — consumer-facing `createHydrator` API and integration examples
- [Testing guide](TESTING.md) — unit, visual, and accessibility testing
- [Writing guidelines](WRITING-SHORT.md) — UX writing standards
- [Migration guide: schema-aligned props (v2)](MIGRATION-SCHEMA-V2.md) — breaking prop changes and upgrade path
- [Component standards](https://mangrove.undrr.org/?path=/docs/contributing-component-standards--docs) — code standards reference (Storybook)
