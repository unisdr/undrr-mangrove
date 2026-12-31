// Component data: curated metadata, HTML examples, and flags for the AI manifest.
//
// Each entry is keyed by the Storybook component ID (derived from the story title:
// 'Components/Cards/Vertical card' → 'components-cards-vertical-card').
//
// Entry schema:
//   description      (string, required)  — What the component does, and any usage
//                     contract an agent needs. This wins over the component's own
//                     source docblock: it is the text published as `description`
//                     in ai-components/index.json and in the detail files, which
//                     is the file an agent greps (undrr-mangrove#1231). Write it
//                     for that reader, and keep it current with the source.
//   summary          (string, optional)  — One sentence for the index listing,
//                     used as `summary` beside the full `description`. Required
//                     once `description` runs past 200 characters, and capped at
//                     200 itself; `yarn validate-manifest` fails otherwise. A
//                     short description needs no summary — it is used for both.
//   cssClasses       (string[], optional) — BEM class names for the component.
//                     Its counterpart, the component's CSS custom properties,
//                     is NOT edited here: see custom-properties.js, which
//                     extracts the names, kinds and defaults from the compiled
//                     CSS and holds the authored description of each one.
//                     Do not restate a component's custom properties in
//                     `description` — the manifest carries them as structured
//                     data, and prose that repeats them goes stale.
//   examples         (array, optional)    — [{ name: string, html: string }] curated HTML.
//                     Only needed for components that can't auto-render in Node.js.
//   supplementalExamples (array, optional) — same shape, appended to the published
//                     renderedHtml instead of standing in for it. For markup the
//                     component's default render never produces (the icon-only
//                     buttons beside a labelled CTA), including on components that
//                     auto-render, where `examples` would be discarded.
//   doNotModify      (string, optional)   — Warning text for branding-critical components.
//   vanillaHtmlEmbed (object, optional)   — Embed instructions for syndication widgets.
//   hydration        (object, optional)   — Vanilla hydration contract for components
//                     whose static renderedHtml is not interactive on its own:
//                     { note, selector, modules, dataAttributes, events, example }.
//                     `{{version}}` in any string is replaced with the package version.
//
// Auto-rendered entry (minimal):
//   'components-buttons-buttons': { description: 'Primary and secondary CTA buttons.' },
//
// Curated entry (when auto-render is not possible):
//   'components-table': {
//     description: 'Styled HTML table with responsive options.',
//     cssClasses: ['mg-table', 'mg-table--striped'],
//     examples: [{ name: 'Default table', html: '<table class="mg-table">...</table>' }],
//   },
//
// Components not listed in REQUIRES_REACT are treated as vanilla HTML by default.

// ---------------------------------------------------------------------------
// React-only components (everything else is vanilla HTML by default)
// ---------------------------------------------------------------------------

export const REQUIRES_REACT = {
  'components-forms-combobox':
    'React-only searchable ComboBox. Import components/ComboBox.js and css/combo-box.css; needs a Mangrove theme or standalone brand tokens, plus react-aria-components. No Drupal hydration.',
  'patterns-publication-record':
    'Story-only React composition, not a published renderer/import. Its included PageHeader/MegaMenu shell retains React/hydration requirements; the record content and native resource links can be emitted as static HTML without JavaScript. Consumers supply an approved host shell.',
  'design-decisions-language-boundaries':
    'Storybook integration demo measuring rendered font families across nested Arabic and Latin language boundaries. Requires React and browser layout APIs for live measurements; this is a documentation specimen, not a reusable production component.',

  'components-syndicated-search':
    'SyndicationSearchWidget is a complex search interface querying an Elasticsearch API. Requires React 19. After each completed search it calls config.onResults({ total, query, page }) and dispatches a bubbling mg-search-widget:results event with the same detail, so a host can hide an empty section. For site analytics it dispatches bubbling mg-search:filter-change ({ region, kind, key, action, changed, values, operator }) and mg-search:sort-change ({ region, sort }) events once per visitor action, never for defaults, URL restoration or configuration changes, and never with the search text or translated labels. Can be hydrated on a vanilla HTML page using the createHydrator pattern with data-mg-search-widget attributes. Supports full UI string translation via the labels prop (or data-labels JSON attribute in Drupal). Ships with label sets for ES, FR, JA, ZH (Simplified), AR, and RU. See the hydration documentation.',
  'components-syndicated-search-downloads':
    'SyndicationSearchWidget download examples grouped for discovery. Requires the same React search widget and hydration integration as the main component; these are not a separate export component.',
  'components-syndicated-search-translations':
    'SyndicationSearchWidget translation label sets for ES, FR, JA, ZH-Hans, AR, and RU. Pass via the labels prop (React) or data-labels JSON attribute (Drupal). String keys support {token} substitution; function keys handle Intl.PluralRules plural forms for Arabic (6-form) and Russian (3-form). Function keys cannot be serialized to JSON for data-labels.',
  'components-syndicated-search-display-modes':
    'SyndicationSearchWidget display-mode variants (list / card / card-book layouts and teaser-field visibility). Requires React 19. Same hydration pattern as the main widget.',
  'components-syndicated-search-filters':
    'SyndicationSearchWidget filter and facet customisation variants (customFilters, customFacets, allowedTypes) and an upcoming events listing (an event_end customFilters recipe and the eventDateAsc sort). Requires React 19. Same hydration pattern as the main widget.',
  'components-syndicated-search-integrations':
    'SyndicationSearchWidget integration / syndication examples (taxonomy term results, custom endpoints, syndicated card layouts as content blocks). Requires React 19. Same hydration pattern as the main widget.',
  'components-syndicated-search-layouts':
    'SyndicationSearchWidget layout variants — facets sidebar, horizontal facet strip, and external-region portals (facetsTarget, searchTarget). Requires React 19. Same hydration pattern as the main widget.',
  'components-syndicated-search-toggles':
    'SyndicationSearchWidget UI visibility toggles (showPager, showSearchMetrics). Requires React 19. Same hydration pattern as the main widget.',
  'components-navigation-megamenu':
    'MegaMenu manages complex open/close state and keyboard navigation. On desktop it follows the WAI-ARIA disclosure navigation pattern: top-level items with a panel are buttons with aria-expanded and aria-controls that open and close on click, Enter or Space (never on hover or focus); sections without a panel are links; a section landing page (bannerButton.url) is offered inside its panel; categories in two-column panels are aria-expanded buttons that show their destinations, led by the category page; no menu or menuitem roles. Escape, focus leaving the navigation and outside clicks close the panel. hoverDelay and delay are deprecated and ignored. Closing panels become inert and hidden from assistive technology immediately while visual exits finish; decorative category pulses, flashes and link staggering are not used. Below 900px it provides bounded progressive navigation (minimum 400px where space permits, maximum min(700px, 90dvh)) with Back above the title, a separate Close control and outside-click dismissal, nested groups, section headings linked to their landing pages and immediately visible authored banner content. Existing sections and hydration attributes remain supported; additional optional labels are menuLabel, backLabel, allSectionsLabel, closeLabel, overviewLabel and toggleMobileNavLabel. Requires React. Can be hydrated via createHydrator. The mobile topbar scrolls horizontally in both logo variants with native touch swipes and mouse click-and-drag (dragging does not activate a label); tapping a label opens its section directly and the hamburger opens all sections. Close restores the opener, and Back returns to all sections. Adds mg-mega-wrapper--js-active on mount; plain HTML nav markup and failed-hydration states remain clickable on mobile.',
  'components-gallery':
    'Gallery provides a lightbox image viewer. Requires React for modal state and keyboard navigation. Can be hydrated via createHydrator. Dispatches a bubbling mg-gallery:change event from its root when a visitor changes the visible item; detail is { region, index, count, method }, with a zero-based index and method click, thumbnail, swipe or key.',
  'components-navigation-pager':
    'Pager manages pagination state. Requires React. Import via npm. Supports translated labels via props: prevLabel, nextLabel, goPrevLabel, goNextLabel, pageLabel, currentPageLabel, pageOfLabel (all string or function). Can be hydrated via createHydrator using data-prev-label, data-next-label, etc. attributes.',
  'components-notice-cookieconsentbanner':
    'CookieConsentBanner manages consent state and cookie storage. Requires React.',
  'components-notice-snackbar':
    'ShowOffSnackbar is a demo wrapper. In React, pass opened, message and onClose to Snackbar and manage visibility in the parent.',
  'components-scrollcontainer':
    'ScrollContainer manages horizontal scroll state with navigation buttons. Requires React. Can be hydrated via createHydrator.',
  'components-user-feedback':
    'UserFeedback manages a binary page response, confirmation state and focus. Requires React for button behavior and can be hydrated via createHydrator with data-mg-user-feedback. Place it as a separate sibling immediately before Footer when the pattern is used.',
  'components-quiz-quiz-question':
    'QuizQuestion grades answers, shows feedback and publishes its state in the browser. Requires React; hydrate server-rendered markup via createHydrator with data-mg-quiz-question. A correct answer locks the question. Optional: a hint shown after a wrong answer, and a Show answer button that appears after the first wrong answer, puts the answer on screen and locks the question as revealed. The static renderedHtml has a check button that does nothing. After other code removes or replaces quiz markup without unmounting it, call refreshQuiz().',
  'components-quiz-quiz-score':
    'QuizScore counts the mounted QuizQuestion components that share its scope and updates as answers are checked. Requires React; hydrate an empty data-mg-quiz-score container via createHydrator. After other code removes or replaces quiz markup without unmounting it, call refreshQuiz() or ensureQuizScoreHost().',
  'components-navigation-tree':
    'Tree needs JavaScript: keyboard navigation and expand/collapse come from React, so the static renderedHtml is not a working tree. On non-React pages, hydrate a nested list inside a data-mg-tree container; see the hydration field for the full contract.',
  'components-buttons-sharebuttons':
    'ShareButtons manages share URLs and clipboard state. Requires React. Can be hydrated via createHydrator with data-mg-share-buttons.',
  'components-navigation-table-of-contents':
    'TableOfContents inspects the DOM for heading elements and manages scroll-spy state. React component available, or use the vanilla JS at js/table-of-contents.js with data-mg-table-of-contents.',
  'components-buttons-sharebuttons-translations':
    'ShareButtons translation label sets for ES, FR, JA, ZH, AR, RU. Pass via the labels prop.',
  'components-gallery-translations':
    'Gallery translation label sets for ES, FR, JA, ZH, AR, RU. Pass galleryAriaLabel, prevLabel, nextLabel, loadingLabel props.',
  'components-navigation-megamenu-translations':
    'MegaMenu translation label sets for ES, FR, JA, ZH, AR, RU. Pass navLabel, closeMobileNavLabel props.',
  'components-notice-snackbar-translations':
    'Snackbar translation label sets for ES, FR, JA, ZH, AR, RU. Pass closeLabel, closeAriaLabel, severityError, severityWarning, severityInfo, severitySuccess props.',
  'components-scrollcontainer-translations':
    'ScrollContainer translation label sets for ES, FR, JA, ZH, AR, RU. Pass scrollLeftLabel, scrollRightLabel props.',
  'components-breadcrumbs-translations':
    'Breadcrumbs translation label sets for ES, FR, JA, ZH, AR, RU. Pass navLabel prop.',
  'components-tableofcontents-translations':
    'TableOfContents translation label sets for ES, FR, JA, ZH, AR, RU. Pass title prop.',
  'components-onthispagenav-translations':
    'OnThisPageNav translation label sets for ES, FR, JA, ZH, AR, RU. Pass label prop.',
  'components-forms-formerrorsummary-translations':
    'FormErrorSummary translation label sets for ES, FR, JA, ZH, AR, RU. Pass title prop.',
  'components-tab-translations':
    'Tab translation label sets for ES, FR, JA, ZH, AR, RU. Pass filterPlaceholder prop.',
};

// ---------------------------------------------------------------------------
// Shared pieces for hydration contracts
//
// Every React hydration contract points at the same two CDN modules and needs
// the same import map, so they are built here rather than repeated per entry.
// Every hydration contract goes through them; none inlines the boilerplate.
// `{{version}}` is replaced with the package version when the manifest is
// generated.
// ---------------------------------------------------------------------------
const CDN = 'https://assets.undrr.org/mangrove/{{version}}';

const hydrationModules = name => ({
  hydrate: `${CDN}/components/hydrate.js`,
  component: `${CDN}/components/${name}.js`,
});

/**
 * Modules for a vanilla lifecycle contract: one script under /js/, no React
 * and no import map. The file name is the module's own, so the manifest
 * validator can resolve it back to `stories/assets/js/{name}.js` and fail the
 * build when a contract names a module that does not exist.
 *
 * @param {string} name Module file name without the extension (e.g. 'drawer').
 * @returns {{ script: string }}
 */
const vanillaModules = name => ({
  script: `${CDN}/js/${name}.js`,
});

const STYLESHEET_TAG = `<link rel="stylesheet" href="${CDN}/css/style.css" />`;

const IMPORT_MAP = `<script type="importmap">
  { "imports": {
    "react": "https://esm.sh/react@19.3.0",
    "react-dom": "https://esm.sh/react-dom@19.3.0",
    "react-dom/": "https://esm.sh/react-dom@19.3.0/"
  }}
</script>`;

/**
 * Build a runnable hydration example: stylesheet, import map, the consumer's
 * markup, and the three-line createHydrator call.
 *
 * @param {object} options
 * @param {string} options.name     Module name under /components/ (e.g. 'Pager').
 * @param {string} options.selector CSS selector passed to createHydrator.
 * @param {string} options.markup   Server-rendered container markup.
 * @param {string} [options.extra]  Extra script body appended inside the module.
 * @returns {string} A complete HTML snippet.
 */
const hydrationExample = ({ name, selector, markup, extra = '' }) =>
  `${STYLESHEET_TAG}

${IMPORT_MAP}

${markup}

<script type="module">
  import createHydrator from '${CDN}/components/hydrate.js';
  import ${name}, { fromElement } from '${CDN}/components/${name}.js';

  createHydrator({ selector: '${selector}', component: ${name}, fromElement });${extra}
</script>`;

// ---------------------------------------------------------------------------
// Curated component data (descriptions, HTML examples, flags)
export const COMPONENT_DATA = {
  // --- Layout ---
  'design-decisions-container': {
    description:
      'Centered responsive container with breakpoint-driven max-widths (480/900/1164/1440px). Variants for padding and vertical spacing.',
    cssClasses: [
      'mg-container',
      'mg-container--slim',
      'mg-container--padded',
      'mg-container--spacer',
    ],
    examples: [
      {
        name: 'Default container',
        html: `<div class="mg-container">
  <h2>Section heading</h2>
  <p>Container centers content and adds horizontal padding. Max-width scales with viewport.</p>
</div>`,
      },
      {
        name: 'Padded container with spacer',
        html: `<div class="mg-container mg-container--padded mg-container--spacer">
  <section aria-labelledby="spacer-heading-1">
    <h2 id="spacer-heading-1">First section</h2>
    <p>The spacer modifier adds consistent vertical gaps between children.</p>
  </div>
  <section aria-labelledby="spacer-heading-2">
    <h2 id="spacer-heading-2">Second section</h2>
    <p>Padding adds 2rem top and bottom to the container itself.</p>
  </div>
</div>`,
      },
      {
        name: 'Slim container',
        html: `<div class="mg-container mg-container--slim">
  <p>This container stops expanding at the desktop breakpoint (1164px) and does not grow to 1440px.</p>
</div>`,
      },
    ],
  },

  'design-decisions-grid-layout': {
    summary:
      'Responsive CSS grid system: 1-12 equal-fraction column layouts with spanning, an auto-fit fallback for card grids, and the asymmetric mg-grid--article split.',
    description:
      'Responsive CSS grid system. 1-12 equal-fraction column layouts with column and row spanning, plus a single-row auto-fit fallback, for card-style grids. mg-grid--article is a different shape: an asymmetric flexible-column-plus-fixed-rail split (used by the mg-reading--with-contents reading grid), not an equal-fraction layout. Flexbox fallback for older browsers.',
    cssClasses: [
      'mg-grid',
      'mg-grid--auto-fit',
      'mg-grid--article',
      'mg-grid--template',
      'mg-grid--unstacked',
      'mg-grid__col-1',
      'mg-grid__col-2',
      'mg-grid__col-3',
      'mg-grid__col-4',
      'mg-grid__col-5',
      'mg-grid__col-6',
      'mg-grid__col-7',
      'mg-grid__col-8',
      'mg-grid__col-9',
      'mg-grid__col-10',
      'mg-grid__col-11',
      'mg-grid__col-12',
      'mg-grid__col--span-2',
      'mg-grid__col--span-3',
      'mg-grid__col--span-all',
      'mg-grid__row--span-2',
      'mg-grid__row--span-all',
    ],
    examples: [
      {
        name: 'Three-column grid',
        html: `<div class="mg-grid mg-grid__col-3">
  <div>Column 1</div>
  <div>Column 2</div>
  <div>Column 3</div>
</div>`,
      },
      {
        name: 'Two-column grid',
        html: `<div class="mg-grid mg-grid__col-2">
  <div>Column 1</div>
  <div>Column 2</div>
</div>`,
      },
      {
        name: 'Column spanning',
        html: `<div class="mg-grid mg-grid__col-3">
  <div class="mg-grid__col--span-2">Spans 2 columns</div>
  <div>Column 3</div>
  <div>Column 4</div>
  <div>Column 5</div>
  <div>Column 6</div>
</div>`,
      },
      {
        name: 'Full-width row in a grid',
        html: `<div class="mg-grid mg-grid__col-3">
  <div class="mg-grid__col--span-all">Full-width header row</div>
  <div>Column 1</div>
  <div>Column 2</div>
  <div>Column 3</div>
</div>`,
      },
    ],
  },

  // --- Buttons (auto-rendered) ---
  'components-buttons-buttons': {
    summary:
      'Primary and secondary CTA buttons with a disabled variant, plus two icon button shapes that are not interchangeable: the variant-coloured .mg-button--icon and the standalone .mg-icon-button.',
    description:
      'Primary and secondary CTA buttons with disabled variant. Themed via design tokens. WCAG AA contrast on both light and dark backgrounds. Icon-only buttons come in two shapes that are not interchangeable: .mg-button.mg-button-{variant}.mg-button--icon is the variant-coloured one (.mg-button--icon is a shape modifier; the foreground, typography and focus ring still come from .mg-button), and .mg-icon-button is a standalone borderless ghost primitive for dismiss, close and copy controls on an existing surface. .mg-icon-button carries no variant colours and takes no .mg-button-* class: .mg-button-primary and .mg-button-secondary only set a background, so the pairing is redundant markup, and .mg-button-outline draws no border on it.',
    cssClasses: [
      'mg-button',
      'mg-buttons',
      'mg-buttons--center',
      'mg-buttons--end',
      'mg-buttons--between',
      'mg-buttons--vertical',
      'mg-buttons--nowrap',
      'mg-button-primary',
      'mg-button-secondary',
      'mg-button-outline',
      'mg-button-cta',
      'mg-button__icon',
      'mg-button__label',
      'mg-button--icon',
      'mg-button--icon--round',
      'mg-button--icon--small',
      'mg-button--responsive-icon',
      'mg-icon-button',
      'mg-icon-button--round',
      'mg-icon-button--small',
    ],
    supplementalExamples: [
      {
        name: 'Icon-only button with a variant colour',
        html: `<button type="button" class="mg-button mg-button-primary mg-button--icon" aria-label="Search publications">
  <span class="mg-icon mg-icon-search" aria-hidden="true"></span>
</button>`,
      },
      {
        name: 'Round and dense icon-only buttons',
        html: `<button type="button" class="mg-button mg-button-primary mg-button--icon mg-button--icon--round" aria-label="Add a record">
  <span class="mg-icon mg-icon-circle-plus" aria-hidden="true"></span>
</button>
<button type="button" class="mg-button mg-button-secondary mg-button--icon mg-button--icon--small" aria-label="Filter results">
  <span class="mg-icon mg-icon-filter" aria-hidden="true"></span>
</button>`,
      },
      {
        name: 'Standalone ghost icon button (no variant class)',
        html: `<button type="button" class="mg-icon-button mg-icon-button--small" aria-label="Dismiss">
  <span class="mg-icon mg-icon-close" aria-hidden="true"></span>
</button>`,
      },
    ],
  },
  'components-buttons-chips': {
    description:
      'Compact pill-shaped controls for categories and active filters. The default variant is a link; the dismissible variant is a button with a visible X and a localisable accessible name.',
  },
  'components-buttons-copybutton': {
    description:
      'One-click copy button with micro-feedback tooltip and aria-live announcements. Supports zero-dependency vanilla JS (js/copy-button.js), Layer 2 React hydration via createHydrator, and React JSX.',
    cssClasses: [
      'mg-copy-button',
      'mg-copy-button--copied',
      'mg-copy-button__feedback',
      'mg-copy-button__feedback--visible',
      'mg-copy-button__feedback--error',
    ],
    examples: [
      {
        name: 'Default copy button',
        html: `<button type="button" class="mg-button mg-button-primary mg-button-outline mg-button--icon mg-copy-button" data-mg-copy-button data-text-to-copy="https://preventionweb.net" aria-label="Copy link to clipboard">
  <span class="mg-icon mg-icon-copy mg-button__icon" aria-hidden="true"></span>
  <span class="mg-copy-button__feedback" aria-hidden="true">Copied!</span>
  <span class="mg-u-sr-only" aria-live="polite"></span>
</button>`,
      },
    ],
    vanillaModule: {
      note: 'Preferred for plain HTML pages: no React, no import map. renderedHtml is inert until js/copy-button.js runs. The script enhances every [data-mg-copy-button] on load and dispatches no events; it writes the tooltip into .mg-copy-button__feedback and the announcement into the .mg-u-sr-only aria-live span, so include both in the button markup. For buttons inserted later, import the named export and call it again — `import { mgCopyButton } from ".../js/copy-button.js"; mgCopyButton(scope);`. The module puts nothing on window, so the plain `<script src>` tag in the example below cannot call it; use an inline `<script type="module">` with an import if you need to re-run it. Already-initialised buttons are skipped. Clipboard writes need a secure context (https or localhost); the script falls back to execCommand. The failed tooltip and manual-copy hint (5 seconds) are shown only when the clipboard call rejects or throws — an execCommand that merely returns false is not detected and the success tooltip is shown instead.',
      selector: '[data-mg-copy-button]',
      modules: vanillaModules('copy-button'),
      dataAttributes: {
        'data-mg-copy-button': 'Marks the button to enhance (required).',
        'data-text-to-copy':
          'Text written to the clipboard. data-text and data-copy-text are accepted aliases.',
        'data-tooltip-label':
          'Visible confirmation in the tooltip (default "Copied!"). data-feedback-text is an accepted alias.',
        'data-copied-label':
          'Screen-reader announcement on success (default "Copied to clipboard."). data-aria-live-text is an accepted alias.',
        'data-failed-tooltip-label':
          'Visible tooltip when the copy fails (default "Copy failed").',
        'data-failed-label':
          'Screen-reader announcement when the copy fails (default "Copy failed. Select the text and copy it manually.").',
        'data-mg-copy-button-initialized':
          'Set by the script. Do not author it.',
        'aria-label':
          'Accessible name of the icon-only button. Author it; the script does not add one.',
      },
      events: [],
      example: `${STYLESHEET_TAG}

<button type="button"
  class="mg-button mg-button-primary mg-button-outline mg-button--icon mg-copy-button"
  data-mg-copy-button
  data-text-to-copy="https://www.undrr.org/publication/global-assessment-report"
  data-tooltip-label="Copied!"
  data-copied-label="Link copied to clipboard."
  aria-label="Copy link to clipboard">
  <span class="mg-icon mg-icon-copy mg-button__icon" aria-hidden="true"></span>
  <span class="mg-copy-button__feedback" aria-hidden="true">Copied!</span>
  <span class="mg-u-sr-only" aria-live="polite"></span>
</button>

<script type="module" src="${CDN}/js/copy-button.js"></script>`,
    },
    hydration: {
      note: 'React alternative to js/copy-button.js — use one or the other, not both. Hydrate an empty non-interactive container such as a span or div — the component renders its own button element, so never hydrate a button (that would nest a button inside a button). The component renders the icon, tooltip and live region itself. renderedHtml plus js/copy-button.js is simpler for a page that needs no other React component.',
      selector: '[data-mg-copy-button]',
      modules: hydrationModules('CopyButton'),
      dataAttributes: {
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto. Overrides the direction inferred from a supported UI language.',
        'data-lang':
          'UI language tag: en, ar, es, fr, ja, ru or zh, including regional tags. Takes precedence over nearest HTML lang, then English. Preserves custom language metadata.',
        'data-mg-copy-button': 'Marks the container to hydrate (required).',
        'data-text-to-copy':
          'Text written to the clipboard. data-text and data-copy-text are accepted aliases.',
        'data-aria-label':
          'Accessible name of the button. data-label and data-copy-label are accepted aliases.',
        'data-copied-label':
          'Screen-reader announcement on success. data-aria-live-text is an accepted alias.',
        'data-tooltip-label':
          'Visible confirmation in the tooltip. data-feedback-text is an accepted alias.',
        'data-failed-label': 'Screen-reader announcement when the copy fails.',
        'data-failed-tooltip-label': 'Visible tooltip when the copy fails.',
        'data-labels':
          'JSON object of translated UI strings: ariaLabel, copiedLabel, tooltipLabel, failedLabel, failedTooltipLabel. The individual attributes above win over the JSON.',
        'data-variant': 'Button variant (default "outline").',
        'data-size':
          'Button size: "small" or "large". Omit it for the default size.',
        'data-class-name': 'Extra class on the button.',
      },
      events: [],
      example: hydrationExample({
        name: 'CopyButton',
        selector: '[data-mg-copy-button]',
        markup: `<span data-mg-copy-button
  data-text-to-copy="https://www.undrr.org/publication/global-assessment-report"
  data-aria-label="Copy link to clipboard"
  data-tooltip-label="Copied!"
  data-copied-label="Link copied to clipboard."></span>`,
      }),
    },
  },

  'components-buttons-sharebuttons': {
    summary:
      'Row of share controls for the current page: social networks, email, a native QR code dialog and a copy-link button with confirmation.',
    description:
      'Row of share controls for the current page: social networks, email, a native QR code dialog and a copy-link button with confirmation. The dialog has labelled copy, download, and close actions. Labels and the email subject and body come from props or data attributes, so every string can be translated.',
    cssClasses: [
      'mg-share',
      'mg-share__header',
      'mg-share__buttons',
      'mg-share__button',
      'mg-share__copy-button',
      'mg-share__copy-text',
      'mg-share__dialog',
      'mg-share__dialog-header',
      'mg-share__dialog-title',
      'mg-share__dialog-close',
      'mg-share__dialog-description',
      'mg-share__dialog-content',
      'mg-share__dialog-image',
      'mg-share__dialog-url',
      'mg-share__dialog-actions',
      'mg-share__dialog-actions-primary',
      'mg-share__visually-hidden',
    ],
    hydration: {
      note: 'The share row is rendered in renderedHtml but inert: no share opens, the QR modal never appears and the copy button does nothing. Render an empty data-mg-share-buttons container and hydrate it. data-lang or inherited HTML lang selects the built-in UI catalogue, including the QR dialog and social button names. data-labels provides partial overrides; individual label attributes win. Omitted attributes fall back to values fromElement supplies, not always to the component defaults: data-sharing-body defaults to an empty string, so the email body has no lead-in text unless you set it. The component reads the current page URL itself — a link[rel="shortlink"] in the head if there is one, otherwise window.location.href — so there is no URL attribute.',
      selector: '[data-mg-share-buttons]',
      modules: hydrationModules('ShareButtons'),
      dataAttributes: {
        'data-labels':
          'JSON object of UI label overrides. Missing keys use the selected catalogue, then English. Existing individual label attributes win.',
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto. Overrides the direction inferred from a supported UI language.',
        'data-lang':
          'UI language tag: en, ar, es, fr, ja, ru or zh, including regional tags. Takes precedence over nearest HTML lang, then English. Preserves custom language metadata.',
        'data-mg-share-buttons': 'Marks the container to hydrate (required).',
        'data-main-label':
          'Heading above the share row (default "Share this").',
        'data-on-copy-label':
          'Confirmation after the link is copied (default "Link copied").',
        'data-sharing-subject':
          'Subject line for the email share (default "Sharing Link").',
        'data-sharing-body': 'Body text placed before the link in the email.',
      },
      events: [],
      example: hydrationExample({
        name: 'ShareButtons',
        selector: '[data-mg-share-buttons]',
        markup: `<section data-mg-share-buttons
  data-main-label="Share this"
  data-on-copy-label="Link copied"
  data-sharing-subject="From PreventionWeb"
  data-sharing-body="I thought this might interest you: "></div>`,
      }),
    },
  },

  // --- Cards ---
  'components-cards-vertical-card': {
    description:
      'Card with an edge-to-edge top photo, inset labels, title, summary, and optional CTA button. Four color variants. Text-only cards retain their inset.',
    cssClasses: [
      'mg-card',
      'mg-card__vc',
      'mg-card--secondary',
      'mg-card--tertiary',
      'mg-card--quaternary',
      'mg-card--no-link',
      'mg-card__visual',
      'mg-card__image',
      'mg-card__content',
      'mg-card__meta',
      'mg-card__label',
      'mg-card__label--active',
      'mg-card__title',
      'mg-card__summary',
    ],
    examples: [
      {
        name: 'Default vertical card',
        html: `<article class="mg-card mg-card__vc">
  <div class="mg-card__visual">
    <img src="https://picsum.photos/600/400" alt="Disaster risk reduction workshop" class="mg-card__image" />
  </div>
  <div class="mg-card__content">
    <div class="mg-card__meta">
      <a href="/topics/early-warning" class="mg-card__label mg-card__label--active">Early warning</a>
    </div>
    <header class="mg-card__title">
      <a href="/news/building-resilience">Building resilience in vulnerable communities</a>
    </header>
    <p class="mg-card__summary">New partnerships strengthen disaster preparedness across the Asia-Pacific region.</p>
  </div>
</article>`,
      },
      {
        name: 'Vertical card with button',
        html: `<article class="mg-card mg-card__vc">
  <div class="mg-card__visual">
    <img src="https://picsum.photos/600/400" alt="Global Assessment Report 2024 cover" class="mg-card__image" />
  </div>
  <div class="mg-card__content">
    <header class="mg-card__title">
      <a href="/reports/gar-2024">Global Assessment Report 2024</a>
    </header>
    <p class="mg-card__summary">The flagship report on global efforts to reduce disaster risk.</p>
    <a class="mg-button mg-button-primary" href="/reports/gar-2024">Read the report</a>
  </div>
</article>`,
      },
      {
        name: 'Vertical card without a link',
        html: `<article class="mg-card mg-card__vc mg-card--no-link">
  <div class="mg-card__visual">
    <img src="https://picsum.photos/600/400" alt="Careers information session" class="mg-card__image" />
  </div>
  <div class="mg-card__content">
    <div class="mg-card__meta">
      <span class="mg-card__label">Careers</span>
    </div>
    <header class="mg-card__title">Jobs and careers</header>
    <p class="mg-card__summary">Stay current on the latest vacancies.</p>
    <a class="mg-button mg-button-primary" href="/community/careers">Browse vacancies</a>
  </div>
</article>`,
      },
      {
        name: 'Three vertical cards in a grid',
        html: `<div class="mg-grid mg-grid__col-3">
  <article class="mg-card mg-card__vc">
    <div class="mg-card__visual">
      <img src="https://picsum.photos/600/400?1" alt="Early warning workshop" class="mg-card__image" />
    </div>
    <div class="mg-card__content">
      <header class="mg-card__title"><a href="#">Card one</a></header>
      <p class="mg-card__summary">Summary text for the first card.</p>
    </div>
  </article>
  <article class="mg-card mg-card__vc">
    <div class="mg-card__visual">
      <img src="https://picsum.photos/600/400?2" alt="Community resilience training" class="mg-card__image" />
    </div>
    <div class="mg-card__content">
      <header class="mg-card__title"><a href="#">Card two</a></header>
      <p class="mg-card__summary">Summary text for the second card.</p>
    </div>
  </article>
  <article class="mg-card mg-card__vc">
    <div class="mg-card__visual">
      <img src="https://picsum.photos/600/400?3" alt="Disaster preparedness planning" class="mg-card__image" />
    </div>
    <div class="mg-card__content">
      <header class="mg-card__title"><a href="#">Card three</a></header>
      <p class="mg-card__summary">Summary text for the third card.</p>
    </div>
  </article>
</div>`,
      },
    ],
  },

  'components-cards-horizontal-card': {
    description:
      'Responsive card with an edge-to-edge leading photo (mirrored in RTL; above content on mobile) and inset labels, title, summary, and CTA button.',
    cssClasses: [
      'mg-card',
      'mg-card__hc',
      'mg-card--secondary',
      'mg-card--no-link',
      'mg-card__visual',
      'mg-card__image',
      'mg-card__content',
      'mg-card__meta',
      'mg-card__label',
      'mg-card__label--active',
      'mg-card__title',
      'mg-card__summary',
    ],
    examples: [
      {
        name: 'Default horizontal card',
        html: `<article class="mg-card mg-card__hc">
  <div class="mg-card__visual">
    <img src="https://picsum.photos/400/300" alt="Climate adaptation meeting" class="mg-card__image" />
  </div>
  <div class="mg-card__content">
    <div class="mg-card__meta">
      <a href="/topics/climate" class="mg-card__label mg-card__label--active">Climate</a>
      <a href="/topics/adaptation" class="mg-card__label mg-card__label--active">Adaptation</a>
    </div>
    <header class="mg-card__title">
      <a href="/news/climate-adaptation">Climate adaptation strategies for small island states</a>
    </header>
    <p class="mg-card__summary">Experts gather to discuss integrated approaches to climate resilience.</p>
  </div>
</article>`,
      },
    ],
  },

  'components-cards-icon-card': {
    summary:
      'Card with icon or image, title, summary and optional CTA. Vertical or horizontal orientation, in default, centered or negative (dark) variants.',
    description:
      'Card with icon or image, title, summary, and optional CTA. Variants: default, centered, negative (dark background). Orientation: vertical (icon above the content) or horizontal (icon beside it, for route rows); horizontal sizes the visual itself, so imageScale does not apply. Image scale options: small (recommended for navigation glyphs), medium, large, full. Small glyphs do not reserve an illustration frame. Supports custom icon background/foreground colors (iconColor, iconFgColor), border color, and label position (top or content area).',
    hydration: {
      note: "The whole card set comes from one JSON attribute, so renderedHtml is only a preview of the markup the component produces. Render an empty data-mg-icon-card container carrying data-items and hydrate it. Malformed JSON is swallowed and renders an empty set, so validate the attribute server-side. The orientation prop has no data attribute, so the horizontal layout is React-only. Each item's summaryText accepts inline HTML and is sanitised with DOMPurify.",
      selector: '[data-mg-icon-card]',
      modules: hydrationModules('IconCard'),
      dataAttributes: {
        'data-mg-icon-card': 'Marks the container to hydrate (required).',
        'data-items':
          'JSON array of card objects, mapped to the data prop (required). title is required on every object; the rest — id, icon, iconSize, imgback, imgalt, imageScale, iconColor, iconFgColor, borderColor, label, visualLabel, srOnlyTitle, summaryText, link, linkText, button, buttonType — are the per-card options in the component props. The onClick prop is the only one that cannot be expressed in JSON. Invalid JSON renders nothing.',
        'data-centered': '"true" to centre the card contents.',
        'data-variant': '"default" (default) or "negative" for dark surfaces.',
      },
      events: [],
      example: hydrationExample({
        name: 'IconCard',
        selector: '[data-mg-icon-card]',
        markup: `<div data-mg-icon-card
  data-variant="default"
  data-items='[
    {"title":"Sendai Framework","summaryText":"Priorities, targets and indicators.","icon":"mg-icon mg-icon-book","link":"/sendai-framework","linkText":"Read the framework"},
    {"title":"Terminology","summaryText":"Agreed definitions for disaster risk reduction.","icon":"mg-icon mg-icon-search","link":"/terminology","linkText":"Browse terms"}
  ]'></div>`,
      }),
    },
  },
  'components-cards-book-card': {
    description:
      'Publication teaser with a complete natural-ratio cover, one square border and a title below. Unboxed by default; publication surface tokens retain theme control. No cover zoom.',
  },

  'components-cards-horizontal-book-card': {
    description:
      'Publication listing with complete natural-ratio covers and one square border. Beside text on desktop, stacked on mobile and mirrored in RTL. Unboxed by default; surface tokens retain theme control.',
    cssClasses: [
      'mg-card',
      'mg-card__hc',
      'mg-card-book__hc',
      'mg-card--no-link',
      'mg-card__visual',
      'mg-card__image',
      'mg-card__content',
      'mg-card__meta',
      'mg-card__label',
      'mg-card__title',
      'mg-card__summary',
    ],
    examples: [
      {
        name: 'Horizontal book card',
        html: `<article class="mg-card mg-card__hc mg-card-book__hc">
  <div class="mg-card__visual">
    <img src="https://picsum.photos/300/400" alt="Report cover" class="mg-card__image" />
  </div>
  <div class="mg-card__content">
    <div class="mg-card__meta">
      <a href="/topics/drr" class="mg-card__label mg-card__label--active">DRR</a>
    </div>
    <header class="mg-card__title">
      <a href="/publications/sendai-monitor">Sendai Framework Monitor Report</a>
    </header>
    <p class="mg-card__summary">Progress on the implementation of the Sendai Framework for Disaster Risk Reduction.</p>
  </div>
</article>`,
      },
    ],
  },

  'components-cards-stats-card': {
    summary:
      'Grid of statistics with optional icons, labels, summaries and links. Compact, highlighted and negative variants support different densities and surfaces.',
    description:
      'Grid of numeric statistics with optional icons, dual labels (label above the value, bottomLabel below it), descriptions, and call-to-action links. Variants: default, compact (reduced padding and gaps without stacked child margins), highlighted, negative.',
    hydration: {
      note: 'The figures come from one JSON attribute, so renderedHtml is a preview of the markup, not a template to fill in. Render an empty data-mg-stats-card container carrying data-stats and hydrate it. Malformed JSON is swallowed and renders an empty card, so validate the attribute server-side.',
      selector: '[data-mg-stats-card]',
      modules: hydrationModules('StatsCard'),
      dataAttributes: {
        'data-mg-stats-card': 'Marks the container to hydrate (required).',
        'data-stats':
          'JSON array of stat objects (required; one to three recommended). value is required on every object; icon, label, bottomLabel, summaryText and link are optional. summaryText allows inline HTML links. Invalid JSON renders nothing.',
        'data-title': 'Optional heading above the figures.',
        'data-variant':
          '"default", "compact", "highlighted" or "negative" (for dark surfaces).',
        'data-class-name': 'Extra class on the card.',
      },
      events: [],
      example: hydrationExample({
        name: 'StatsCard',
        selector: '[data-mg-stats-card]',
        markup: `<div data-mg-stats-card
  data-title="Disaster losses, 2005 to 2024"
  data-variant="default"
  data-stats='[
    {"label":"People affected","value":"4.2 billion","bottomLabel":"across 160 countries"},
    {"label":"Economic losses","value":"US$ 2.3 trillion"},
    {"label":"Countries reporting","value":"128","link":"/sendai-framework/monitor"}
  ]'></div>`,
      }),
    },
  },

  // --- Status and empty states ---
  'components-status-label': {
    name: 'Status label',
    summary:
      'Status of a record or event, as a coloured shape plus the status name in text. Workflow variants (draft to published) and service health variants (warning, negative).',
    description:
      'Status of a record or event, as a coloured indicator plus the status name in text. Workflow variants: draft (rounded square), waiting-information (capsule), waiting-validation (rounded diamond), published (circle). Service health variants: warning/degraded (triangle) and negative/offline (octagon), also used by ServiceNotice. Without a modifier the indicator is a neutral circle. Each status has its own shape as well as its own colour, from CSS alone, so the markup is the same for every variant, and every mark carries the same uniform ring. The indicator is decorative: the status name is always present as text, so meaning never depends on colour. Wrap several in mg-status-label-group, which keeps list semantics without showing a bullet, so no role="list" is needed on the ul. Theme it with the custom properties in this entry, set on the label or any ancestor, not by overriding rules. The shapes are built on those properties: the square, the capsule and the diamond are border-radius and transform overrides that keep a real CSS border, and the triangle and the octagon are clip-path shapes whose ring is the element background and whose fill is a ::before clipped to a matching inner polygon. Do not set background-color, border, border-radius, width, height or transform on mg-status-label__indicator directly — a border is cut through by the clip path, a fill on the element hides the ring, and a transform replaces the diamond.',
    cssClasses: [
      'mg-status-label',
      'mg-status-label__indicator',
      'mg-status-label--draft',
      'mg-status-label--waiting-validation',
      'mg-status-label--waiting-information',
      'mg-status-label--published',
      'mg-status-label--warning',
      'mg-status-label--negative',
      'mg-status-label-group',
    ],
    examples: [
      {
        name: 'Single status',
        html: '<span class="mg-status-label mg-status-label--published">\n  <span class="mg-status-label__indicator"></span>\n  Published\n</span>',
      },
      {
        name: 'All four workflow states',
        html: '<ul class="mg-status-label-group">\n  <li>\n    <span class="mg-status-label mg-status-label--draft">\n      <span class="mg-status-label__indicator"></span>\n      Draft\n    </span>\n  </li>\n  <li>\n    <span class="mg-status-label mg-status-label--waiting-information">\n      <span class="mg-status-label__indicator"></span>\n      Waiting for more information\n    </span>\n  </li>\n  <li>\n    <span class="mg-status-label mg-status-label--waiting-validation">\n      <span class="mg-status-label__indicator"></span>\n      Waiting for validation\n    </span>\n  </li>\n  <li>\n    <span class="mg-status-label mg-status-label--published">\n      <span class="mg-status-label__indicator"></span>\n      Published\n    </span>\n  </li>\n</ul>',
      },
      {
        name: 'Service health states',
        html: '<ul class="mg-status-label-group">\n  <li>\n    <span class="mg-status-label mg-status-label--warning">\n      <span class="mg-status-label__indicator"></span>\n      Degraded\n    </span>\n  </li>\n  <li>\n    <span class="mg-status-label mg-status-label--negative">\n      <span class="mg-status-label__indicator"></span>\n      Offline\n    </span>\n  </li>\n</ul>',
      },
      {
        name: 'Neutral status (no modifier)',
        html: '<span class="mg-status-label">\n  <span class="mg-status-label__indicator"></span>\n  Archived\n</span>',
      },
    ],
  },
  'components-empty-state': {
    name: 'Empty state',
    summary:
      'Message shown where a collection, table or panel has no content: optional glyph, title, description and actions. Variants: panel, compact, start-aligned.',
    description:
      'Message shown where a collection, table or panel has no content. Optional media slot for a glyph, a title, a description and an optional actions slot. Variants: panel, compact, start-aligned. mg-empty-state__title is a class, not a tag: choose the element to fit the surrounding outline, one level below the heading of the section or card that contains it (h3 in a section headed h2, even after an h3 subsection; h4 inside a card titled h3) and never skipping levels; use a p where a heading would be out of place, such as a table cell or dashboard tile. Examples use h2 only because they stand alone. Inside a table, place it in a single td with colspan so the row structure and column headers survive for screen readers.',
    cssClasses: [
      'mg-empty-state',
      'mg-empty-state--panel',
      'mg-empty-state--compact',
      'mg-empty-state--start',
      'mg-empty-state-cell',
      'mg-empty-state__media',
      'mg-empty-state__title',
      'mg-empty-state__description',
      'mg-empty-state__actions',
    ],
    examples: [
      {
        name: 'Default, with an action',
        html: '<div class="mg-empty-state">\n  <div class="mg-empty-state__media" aria-hidden="true">\n    <svg viewBox="0 0 56 44" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" focusable="false">\n      <path d="M8 18 14 4h28l6 14" />\n      <path d="M8 18h12l3 6h10l3-6h12v18a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" />\n    </svg>\n  </div>\n  <h2 class="mg-empty-state__title">No records yet</h2>\n  <p class="mg-empty-state__description">\n    Records you add or import will appear here.\n  </p>\n  <div class="mg-empty-state__actions">\n    <a href="/records/add" class="mg-button mg-button-primary">Add a record</a>\n  </div>\n</div>',
      },
      {
        name: 'Panel variant, no action',
        html: '<div class="mg-empty-state mg-empty-state--panel">\n  <h2 class="mg-empty-state__title">Nothing to chart yet</h2>\n  <p class="mg-empty-state__description">\n    This chart appears once economic loss figures have been recorded.\n  </p>\n</div>',
      },
      {
        name: 'Compact, for a dashboard tile',
        html: '<div class="mg-empty-state mg-empty-state--compact mg-empty-state--panel">\n  <p class="mg-empty-state__description">No data</p>\n</div>',
      },
      {
        name: 'Heading level to fit the outline',
        html: '<div>\n  <h2>Recent disaster records</h2>\n  <div class="mg-empty-state mg-empty-state--panel">\n    <h3 class="mg-empty-state__title">No records this month</h3>\n    <p class="mg-empty-state__description">\n      Records published in the last 30 days will appear here.\n    </p>\n  </div>\n</div>',
      },
      {
        name: 'Start-aligned',
        html: '<div class="mg-empty-state mg-empty-state--start">\n  <h2 class="mg-empty-state__title">No saved searches</h2>\n  <p class="mg-empty-state__description">\n    Save a search from the results page and it will be listed here.\n  </p>\n</div>',
      },
      {
        name: 'Inside a table',
        // The empty state goes in one td with colspan so the column headers
        // survive for screen readers. role="status" belongs here only because
        // the emptiness is the result of a filter the user just applied; a
        // table that renders empty on first load must omit it.
        html: '<table class="mg-table">\n  <caption class="mg-u-sr-only">Disaster records</caption>\n  <thead>\n    <tr>\n      <th scope="col">Record</th>\n      <th scope="col">Updated</th>\n      <th scope="col">Status</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <td class="mg-empty-state-cell" colspan="3">\n        <div class="mg-empty-state" role="status">\n          <p class="mg-empty-state__title">No records match your filters</p>\n          <p class="mg-empty-state__description">\n            Clear the country filter to see all records.\n          </p>\n        </div>\n      </td>\n    </tr>\n  </tbody>\n</table>',
      },
    ],
  },

  // --- Tags ---
  'components-tag': {
    summary:
      'Compact taxonomy label with theme-owned colours and radius. Variants: default, secondary, outline, accent. Spans for static metadata, anchors for destinations.',
    description:
      'Compact taxonomy label with theme-owned colours and radius. Variants: default, secondary, outline, accent. Use spans for static metadata and anchors with href for destinations. Container children receive the same styling; static and linked tags share compact geometry (28px minimum height, 24px minimum width); links have visible keyboard focus.',
    cssClasses: [
      'mg-tag',
      'mg-tag--secondary',
      'mg-tag--outline',
      'mg-tag--accent',
      'mg-tag-container',
    ],
    examples: [
      {
        name: 'Tag variants',
        html: `<span class="mg-tag">Default tag</span>
<a href="/topics/drr" class="mg-tag">Linked tag</a>
<span class="mg-tag mg-tag--secondary">Secondary</span>
<span class="mg-tag mg-tag--outline">Outline</span>
<span class="mg-tag mg-tag--accent">Accent</span>`,
      },
      {
        name: 'Tag container (auto-styles children)',
        html: `<div class="mg-tag-container">
  <a href="/topics/earthquake">Earthquake</a>
  <a href="/topics/flood">Flood</a>
  <a href="/topics/drought">Drought</a>
  <span>Wildfire</span>
</div>`,
      },
    ],
  },

  // --- Typography ---
  'components-typography': {
    description:
      'Base typography styles applied to standard HTML heading and body elements. Use `mg-details` on a `<details>` element to apply Mangrove styled disclosure.',
    cssClasses: ['mg-details'],
    examples: [
      {
        name: 'Heading hierarchy',
        html: `<div class="mg-container">
  <h1>Heading level 1</h1>
  <h2>Heading level 2</h2>
  <h3>Heading level 3</h3>
  <h4>Heading level 4</h4>
  <h5>Heading level 5</h5>
  <h6>Heading level 6</h6>
  <p>Body text uses the base font size. Mangrove applies a consistent type scale across breakpoints.</p>
</div>`,
      },
      {
        name: 'Details disclosure',
        html: `<details class="mg-details">
  <summary>The Sendai Framework</summary>
  <p>The Sendai Framework is the global roadmap for reducing human and economic loss as a direct result of disasters.</p>
</details>`,
      },
    ],
  },

  'components-typography-links': {
    description:
      'Link styles applied to standard anchor elements. Underlined by default with interactive color.',
    cssClasses: [],
    examples: [
      {
        name: 'Link styles',
        html: `<p>Standard <a href="/example">inline link</a> within body text.</p>
<p>Links are underlined by default and use the interactive color token.</p>`,
      },
    ],
  },

  // --- Table ---
  'components-table': {
    summary:
      'Styled HTML table with compact size, striped and bordered variants, and stacked or horizontally scrolling responsive options.',
    description:
      'Styled HTML table with compact size, striped/border variants and stacked/scroll options. For wide plain HTML tables, wrap the native table in .mg-table-scroll-region with role=region, a translated aria-label and tabindex=0. React responsive=scroll generates this wrapper; scrollLabel supplies its accessible name.',
    cssClasses: [
      'mg-table',
      'mg-table--small',
      'mg-table--striped',
      'mg-table--border',
      'mg-table--stacked',
      'mg-table--scroll',
      'mg-table-scroll-region',
      'mg-table__cell--start',
      'mg-table__cell--center',
      'mg-table__cell--end',
    ],
    examples: [
      {
        name: 'Default table',
        html: `<table class="mg-table">
  <thead>
    <tr>
      <th scope="col">Country</th>
      <th scope="col">Hazard type</th>
      <th class="mg-table__cell--end" scope="col">People affected</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Nepal</td>
      <td>Earthquake</td>
      <td class="mg-table__cell--end">2.8 million</td>
    </tr>
    <tr>
      <td>Philippines</td>
      <td>Typhoon</td>
      <td class="mg-table__cell--end">4.1 million</td>
    </tr>
  </tbody>
</table>`,
      },
      {
        name: 'Striped scrollable table',
        html: `<table class="mg-table mg-table--striped mg-table--scroll" tabindex="0">
  <thead>
    <tr>
      <th scope="col">Year</th>
      <th scope="col">Events</th>
      <th scope="col">Deaths</th>
      <th scope="col">Economic losses (USD)</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>2022</td><td>387</td><td>30,704</td><td>$224 billion</td></tr>
    <tr><td>2023</td><td>399</td><td>86,473</td><td>$280 billion</td></tr>
  </tbody>
</table>`,
      },
    ],
  },

  // --- Preview access ---
  'components-preview-access': {
    summary:
      'Page-level gate that hides an unfinished page behind a PIN prompt until a reviewer enters the code. Editorial signalling, not a security mechanism.',
    description:
      'Page-level gate that hides an unfinished page behind a PIN-prompt modal until a reviewer enters the right code. Drop <div data-mg-preview-access> into a page and load js/preview-access.js. By default the unlock persists in sessionStorage for the tab; data-mg-preview-persist="local" keeps it in localStorage across tabs and visits, with optional data-mg-preview-max-age (days), and a PIN change invalidates the local entry. Existing session unlocks still count in both modes, including after local expiry or a PIN change; open pages are not relocked automatically. Dispatches a bubbling mg-preview-access:unlock CustomEvent (detail: id, persist, source "pin" or "storage") on the trigger, and moves focus to <main> after unlock. CSS-first anti-flash via :has(). Editorial signalling only — not a security mechanism, since the PIN sits in the DOM. The React export renders a static preview of the modal for docs; pass `live` to run the real body-level gate, which appends the overlay to document.body and restores the body siblings on unmount.',
    cssClasses: [
      'mg-preview-access--unlocked',
      'mg-preview-access__overlay',
      'mg-preview-access__modal',
      'mg-preview-access__eyebrow',
      'mg-preview-access__title',
      'mg-preview-access__body',
      'mg-preview-access__form',
      'mg-preview-access__label',
      'mg-preview-access__field',
      'mg-preview-access__input',
      'mg-preview-access__submit',
      'mg-preview-access__error',
      'mg-preview-access__contact',
    ],
    examples: [
      {
        name: 'Default gate (PIN 5498)',
        html: `<div data-mg-preview-access></div>`,
      },
      {
        name: 'Branded gate with shared id',
        html: `<div data-mg-preview-access
     data-mg-preview-pin="5498"
     data-mg-preview-id="delta-2026-preview"
     data-mg-preview-eyebrow="DELTA Resilience · Preview"
     data-mg-preview-title="This page is a preview"
     data-mg-preview-message="The DELTA Resilience country dashboard is in active development and is not yet ready for public review. Enter the preview PIN to continue, or contact UNDRR if you need access."></div>`,
      },
      {
        name: 'Remembered across tabs and visits for 30 days',
        html: `<div data-mg-preview-access
     data-mg-preview-id="gar-2026-preview"
     data-mg-preview-persist="local"
     data-mg-preview-max-age="30"></div>`,
      },
    ],
  },

  // --- On this page nav ---
  'components-navigation-on-this-page-nav': {
    summary:
      'Sticky horizontal "On this page" navigation bar with scroll-spy. Auto-detects headings or takes author-provided links. Vanilla JS.',
    description:
      'Sticky horizontal "On this page" navigation bar with IntersectionObserver scroll-spy. Two modes: auto-detect (scans h2/h3/h4 headings) or explicit (author-provided links). Optional CTA button. Vanilla JS — requires on-this-page-nav.js. The React export renders the markup and calls mgOnThisPageNav() for Storybook; it is not meant as a production React component.',
    cssClasses: [
      'mg-on-this-page-nav',
      'mg-on-this-page-nav--hidden',
      'mg-on-this-page-nav--has-left-overflow',
      'mg-on-this-page-nav--has-right-overflow',
      'mg-on-this-page-nav--align-container',
      'mg-on-this-page-nav__list',
      'mg-on-this-page-nav__item',
      'mg-on-this-page-nav__link',
      'mg-on-this-page-nav__link--active',
      'mg-on-this-page-nav__cta',
      'mg-on-this-page-nav--exclude',
      'mg-on-this-page-nav__scroll-btn',
      'mg-on-this-page-nav__scroll-btn--prev',
      'mg-on-this-page-nav__scroll-btn--next',
    ],
    examples: [
      {
        name: 'Auto-detect (scans headings)',
        html: `<nav data-mg-on-this-page-nav data-mg-on-this-page-nav-content=".article-body" class="mg-on-this-page-nav"></nav>`,
      },
      {
        name: 'Explicit links with CTA',
        html: `<nav data-mg-on-this-page-nav class="mg-on-this-page-nav">
  <ul class="mg-on-this-page-nav__list">
    <li class="mg-on-this-page-nav__item"><a href="#intro" class="mg-on-this-page-nav__link">Introduction</a></li>
    <li class="mg-on-this-page-nav__item"><a href="#methods" class="mg-on-this-page-nav__link">Methodology</a></li>
    <li class="mg-on-this-page-nav__item"><a href="#findings" class="mg-on-this-page-nav__link">Findings</a></li>
  </ul>
  <a href="/report.pdf" class="mg-on-this-page-nav__cta">Download report</a>
</nav>`,
      },
    ],
  },

  // --- Tabs (auto-rendered) ---
  'components-tabs': {
    cssClasses: [
      'mg-tabs',
      'mg-tabs--horizontal',
      'mg-tabs--stacked',
      'mg-tabs--sticky',
      'mg-tabs__rail',
      'mg-tabs__scroll',
      'mg-tabs__list',
      'mg-tabs__item',
      'mg-tabs__link',
      'mg-tabs__panels',
      'mg-tabs--responsive-stacked',
      'mg-tabs__mobile-item',
      'mg-tabs__mobile-link',
      'mg-tabs-content',
      'mg-tabs__section',
    ],
    summary:
      'Tabs with horizontal scrolling, opt-in sticky controls and mobile disclosures. Requires tabs.js for keyboard navigation, selection and ARIA semantics.',
    description:
      "Tabbed content with centred, softly filled horizontal tabs that scroll at every viewport width, or explicit stacked disclosures. Opt into disclosures below 480px with stackOnMobile (React) or the presence-based data-mg-js-tabs-stack-on-mobile attribute (HTML); horizontal scrolling remains the default. Only the horizontal rail scrolls; panels sit outside the tablist. Opt into sticky controls with sticky (React) or mg-tabs--sticky on the HTML root; both first ship in 2.5.0 and are not in 2.4.0, so use matching 2.5.0 or later CSS and tabs.js. The rail is confined to its tab set and returns to normal flow in stacked layouts or viewports at most 400px tall. --mg-tab-sticky-offset defaults to 0px; compose a measured page-navigation height when needed. --mg-tab-sticky-background is an opaque complete-colour override. tabs.js measures rail height for focus/anchor clearance and restores its internal property on destroy. User selection that hides its focused sticky trigger brings the rail back into view; native Tab navigation within the set recovers focus hidden behind the rail. Valid scroll positions, initialization and consumer focus({ preventScroll: true }) are unchanged. Requires tabs.js as an ES module for ARIA semantics, keyboard navigation, selection and overflow indicators. Without JavaScript, panel content remains visible. Set labels.tabListLabel (React) or data-mg-js-tabs-label (HTML) to name the tablist. Existing interleaved HTML is enhanced at runtime. Before removing dynamically initialised markup, call mgTabsDestroy(scope), or pass { signal } as the third argument to mgTabs or mgTabsRuntime and abort it. A tab set removed without either is suspended, not destroyed: once a rail resize observer notification (horizontal sets, usually within a frame in Chromium), a window resize or hash change (the runtime keeps one listener for each while any set is initialised), an orientation change or font load, or a later mgTabs/mgTabsRuntime call finds it detached, its window, document.fonts and ResizeObserver registrations are released while markup, in-container listeners and selection stay intact. A re-attached set resumes on the next pointer press, focus, key press or click inside it, window resize or hash change, or mgTabs/mgTabsRuntime call; an interaction resume also resumes other re-attached sets, including nested ones. On resume, a URL hash changed while suspended selects its panel (also on React re-render or mgTabsDestroy(container, true) plus re-init), and a stackOnMobile breakpoint crossed while suspended switches layout; after an interaction both wait until it has been handled, so a tap acts on the visible layout and its selection wins. Until a removal is found its listeners stay registered. Security (React path only): a tab object's data string is injected as raw HTML and is NOT sanitised — unlike TextCta, Drawer and the card components, Tab does not run DOMPurify, because a panel legitimately carries tables, forms and embeds that a sanitiser would strip. Sanitise it where tabdata is built. The vanilla HTML path has no equivalent: the panel markup is already in the page and tabs.js only enhances it.",
  },

  // --- Highlight box (auto-rendered) ---
  'components-highlightbox': {
    description:
      'Highlighted content box. Tones: default, primary, secondary. Layouts: centered, float-start, float-end. Supports embedded video.',
  },

  // --- CodeBlock ---
  'components-codeblock': {
    summary:
      'Formatted source code display. Plain pre and code on vanilla pages, the CodeBlock component in React, both coloured by the same Prism token classes.',
    description: `Formatted source code display. Two rendering paths share the same CSS:

VANILLA HTML (Drupal pages): Use \`<pre><code>\` directly. Prism.js (loaded globally) tokenises the code and emits \`.token.*\` span elements — Mangrove's \`code.scss\` styles those classes. Add a \`data-language="Bash"\` attribute on \`<pre>\` for a language badge. Wrap in \`<figure class="mg-code-block"><figcaption>filename</figcaption>…</figure>\` for a filename header bar.

REACT (Storybook / JS apps): Use the \`CodeBlock\` component. Props: \`code\` (required string), \`language\` ("bash" | "javascript" | "jsx" — enables react-syntax-highlighter/PrismLight which emits the same \`.token.*\` classes), \`filename\` (string — adds the figure/figcaption wrapper), \`lineNumbers\` (boolean — gutter line numbers, requires \`language\`).

IMPORTANT — token classes: \`.token.keyword\`, \`.token.string\`, \`.token.tag\` etc. are NOT Mangrove BEM classes. They are emitted by Prism.js (and react-syntax-highlighter under the hood). Mangrove owns the \`code.scss\` rules that colour them; the class names themselves are Prism's API. Do not rename or prefix them with \`mg-\`.

For inline \`<code>\` snippets in prose, use the bare HTML element — the global \`code.scss\` styles it automatically. The CodeBlock component is only for block-level code display.`,
    cssClasses: [
      // Mangrove-defined classes:
      'mg-code-block', // <figure> wrapper with filename header
      'mg-code--block', // standalone block variant (e.g. ShareButtons URL display)
      // Prism.js token classes (styled by Mangrove, emitted by Prism/react-syntax-highlighter):
      // .token.comment .token.keyword .token.string .token.number .token.function
      // .token.class-name .token.tag .token.attr-name .token.attr-value
      // .token.operator .token.punctuation .token.boolean
    ],
    examples: [
      {
        name: 'Plain block',
        html: `<pre><code>npm install @undrr/undrr-mangrove</code></pre>`,
      },
      {
        name: 'With language badge (Prism.js tokenises on page load)',
        html: `<pre data-language="Bash"><code class="language-bash">#!/bin/bash
npm ci --production
npm run build</code></pre>`,
      },
      {
        name: 'With filename header',
        html: `<figure class="mg-code-block">
  <figcaption>deploy.sh</figcaption>
  <pre data-language="Bash"><code class="language-bash">#!/bin/bash
npm ci --production
npm run build</code></pre>
</figure>`,
      },
    ],
  },

  // --- Quote highlight (curated; cannot auto-render) ---
  'components-quotehighlight': {
    description:
      'Testimonial or pull quote with attribution, portrait, and optional large image. Background: light, dark, bright. Variants: line separator or image. Alignment: full, left, right.',
    // Curated rather than auto-rendered. The component calls DOMPurify, which
    // needs a DOM, and the manifest renderer runs in plain Node — so it skips
    // this component the way it already skips VerticalCard and the other
    // sanitising components. Keep this markup in step with QuoteHighlight.jsx.
    //
    // Nothing enforces that. `checkCuratedDrift` in generate-ai-manifest.js is
    // the guard that would compare these BEM classes against a live render, and
    // it cannot render this component either — the failure lands in its catch,
    // which now prints a "could not verify" line rather than skipping in
    // silence. Treat that line as the reminder to re-check this block by hand.
    //
    // The `aria-label` is the one place this markup differs from what React
    // emits: the component does not give the `<section>` an accessible name (a
    // documented limitation, and the reason the curated-HTML a11y lint demands
    // one here), but it spreads unknown props onto the section, so a React
    // caller sets the same label by passing `aria-label`. The example's `name`
    // says so, because that is the field an agent reading the manifest sees —
    // this comment is not published anywhere.
    examples: [
      {
        name: 'Line variant, light background — hand-authored: set your own aria-label on the section (React does not emit one)',
        html: `<section class="mg-quote-highlight mg-quote-highlight--light mg-quote-highlight--line mg-quote-highlight--full" aria-label="Quote from Mami Mizutori">
  <div class="mg-quote-highlight__content">
    <blockquote class="mg-quote-highlight__quote">
      <p>Prevention is not a cost. It is an investment in our common future.</p>
    </blockquote>
    <div class="mg-quote-highlight__separator"></div>
    <div class="mg-quote-highlight__attribution">
      <div class="mg-quote-highlight__attribution-wrapper">
        <div class="mg-quote-highlight__attribution-text">
          <p class="mg-quote-highlight__attribution-name">Mami Mizutori</p>
          <p class="mg-quote-highlight__attribution-title">SRSG for Disaster Risk Reduction</p>
        </div>
      </div>
    </div>
  </div>
</div>`,
      },
    ],
    hydration: {
      note: 'QuoteHighlight has no interactive behaviour, so the static renderedHtml is fully usable on its own — hydrate only when the surrounding page is already React. Every value comes from a data attribute; markup inside the container is discarded, not read. Security: data-quote, data-attribution and data-attribution-title are injected as HTML, and the component runs each through DOMPurify first — the same pass TextCta and Drawer make. The default allow-list keeps the inline markup these fields are for (cite, em, br, a link on a name) and removes script, event-handler attributes, javascript: URLs and embeds such as iframe, so do not put panel-sized content in them. It also removes target and referrerpolicy, so a link authored with target="_blank" opens in the same tab; href, rel, class, id, title, hreflang, lang, dir, aria-* and data-* all survive. Sanitising server-side as well is still good practice; the component pass is a floor, not a replacement for your output filter. Accessibility: the React component does not give the outer section an accessible name, so the aria-label in the example above is yours to write and translate — it is not something the component emits.',
      selector: '[data-mg-quote-highlight]',
      modules: hydrationModules('QuoteHighlight'),
      dataAttributes: {
        'data-mg-quote-highlight': 'Marks the container to hydrate (required).',
        'data-quote':
          'Quote text (required). A value containing "<" is rendered as HTML, sanitised with DOMPurify; anything else is rendered as text. The "<" test picks the wrapper element (p or span), not the safety.',
        'data-attribution':
          'Name of the person quoted. Always rendered as HTML, sanitised with DOMPurify, so the name can carry a link.',
        'data-attribution-title':
          'Their role or organization. Always rendered as HTML, sanitised with DOMPurify.',
        'data-image-src': 'Portrait or feature image URL.',
        'data-image-alt':
          'Alt text for the image. There is no way to get a decorative empty alt through hydration: an omitted or empty value falls back to the generated string "<attribution> image", so always supply meaningful alt text.',
        'data-background-color': '"light" (default), "dark" or "bright".',
        'data-variant': '"line" (default) or "image".',
        'data-alignment': '"full" (default), "left" or "right".',
      },
      events: [],
      example: hydrationExample({
        name: 'QuoteHighlight',
        selector: '[data-mg-quote-highlight]',
        markup: `<div data-mg-quote-highlight
  data-quote="Countries need to reduce risk in every decision, action, and investment they make."
  data-attribution="Mami Mizutori"
  data-attribution-title="Special Representative of the UN Secretary-General for Disaster Risk Reduction and head of UNDRR"
  data-variant="line"
  data-background-color="light"
  data-alignment="full"></div>`,
      }),
    },
  },

  // --- Feature Promo ---
  'components-featurepromo': {
    summary:
      'Editorial spotlight with an image and overlapping colour panel, stacking vertically on small screens.',
    description:
      'Full-width editorial spotlight with a large image and an overlapping coloured content panel. Use on article/publication pages to anchor a key campaign, report, or initiative. CSS Grid handles the overlap — the panel covers 25% of the image width on desktop and stacks below on mobile.',
    cssClasses: [
      'mg-feature-promo',
      'mg-feature-promo--primary',
      'mg-feature-promo--secondary',
      'mg-feature-promo--reverse',
      'mg-feature-promo__media',
      'mg-feature-promo__image',
      'mg-feature-promo__panel',
      'mg-feature-promo__heading',
      'mg-feature-promo__summary',
      'mg-feature-promo__cta',
    ],
    examples: [
      {
        name: 'Primary variant (image left)',
        html: `<section class="mg-feature-promo mg-feature-promo--primary" aria-label="Global Assessment Report on Disaster Risk Reduction 2024">
  <div class="mg-feature-promo__media">
    <img src="https://picsum.photos/1200/800" alt="Scientists review flood data in the field" class="mg-feature-promo__image" />
  </div>
  <div class="mg-feature-promo__panel">
    <h2 class="mg-feature-promo__heading">Global Assessment Report on Disaster Risk Reduction 2024</h2>
    <p class="mg-feature-promo__summary">Early warning systems are one of the most effective tools for reducing disaster risk.</p>
    <a href="/publications/gar2024" class="mg-feature-promo__cta mg-button mg-button-primary">Read the report</a>
  </div>
</section>`,
      },
      {
        name: 'Secondary variant, image right (reverse)',
        html: `<section class="mg-feature-promo mg-feature-promo--secondary mg-feature-promo--reverse" aria-label="Sendai Framework Progress Report">
  <div class="mg-feature-promo__media">
    <img src="https://picsum.photos/1200/800" alt="Aerial view of a resilient coastal community" class="mg-feature-promo__image" />
  </div>
  <div class="mg-feature-promo__panel">
    <h2 class="mg-feature-promo__heading">Sendai Framework Progress Report</h2>
    <p class="mg-feature-promo__summary">Tracking implementation across 195 member states.</p>
    <a href="/sendai-framework/progress" class="mg-feature-promo__cta mg-button mg-button-primary">View the progress</a>
  </div>
</section>`,
      },
    ],
  },

  // --- Hero ---
  'components-hero-hero': {
    summary:
      'Full-width hero with title, summary and CTAs: four colour variants plus a neutral white surface, and a full-bleed background or split content-and-media layout.',
    description:
      'Full-width hero banner with title, summary, and CTA buttons. Four colour variants, plus `variant="neutral"`: the page\'s white surface with dark text (--mg-color-text) and links in --mg-color-interactive, for a page header that should not read as a coloured band; use it with `layout="split"` (in the background layout it drops the photograph). Optional, for any variant: `label` (eyebrow) and `detail` (facts line) accept a React node as well as a string, so either can hold links (for example a parent link and a type, or an item count linking to a list on the page); `tags` ([{label, href}]) renders a list of outline tags (ul.mg-hero__tags aria-label="Topics", li > a.mg-tag; `tagsLabel` renames it) below the facts line that read on every variant; `summaryText` is optional; buttons accept `analyticsLabel` (data-vf-analytics-label). Neutral underlines links in the label, detail and summary. Strings render exactly as before. Two layouts: `background` (full-bleed image with overlay, default) and `split` (solid theme-colour background with a content column plus a media column). Split layout supports 2/3, 1/2, and 1/3 content-to-media ratios, a configurable heading level (h1–h3), and three media types: `image` (default), `video` (iframe embed — provide the provider embed URL and a `title` for accessibility), or `html` (pre-sanitized HTML string for custom embeds; consumer must sanitize).',
    cssClasses: [
      'mg-hero',
      'mg-hero--secondary',
      'mg-hero--tertiary',
      'mg-hero--quaternary',
      'mg-hero--neutral',
      'mg-hero--split',
      'mg-hero--split-2-3',
      'mg-hero--split-1-2',
      'mg-hero--split-1-3',
      'mg-hero__overlay',
      'mg-hero__split-grid',
      'mg-hero__content',
      'mg-hero__meta',
      'mg-hero__label',
      'mg-hero__title',
      'mg-hero__summaryText',
      'mg-hero__tags',
      'mg-hero__buttons',
      'mg-hero__media',
      'mg-hero__media--video',
      'mg-hero__media--html',
      'mg-hero__media-img',
      'mg-hero__media-iframe',
    ],
    examples: [
      {
        name: 'Neutral split hero as a page header',
        html: `<section class="mg-hero mg-hero--split mg-hero--split-2-3 mg-hero--neutral" aria-labelledby="hero-title">
  <div class="mg-hero__split-grid mg-container">
    <article class="mg-hero__content">
      <div class="mg-hero__meta">
        <span class="mg-hero__label"><a href="/collections">Collection</a><span aria-hidden="true"> · </span>Topic guide</span>
      </div>
      <h1 class="mg-hero__title" id="hero-title">Wildfire risk assessment</h1>
      <div class="mg-hero__summaryText"><span>Research, assessments and technical resources on future wildfire trends.</span></div>
      <div class="mg-hero__meta meta-detail">
        <span class="mg-hero__label detail"><a href="#collection-items">36 items</a><span aria-hidden="true"> · </span>Last updated <time datetime="2026-07-10">10 July 2026</time></span>
      </div>
      <ul class="mg-hero__tags" aria-label="Topics">
        <li><a class="mg-tag" href="/taxonomy/term/357">Wildfire and Bushfire</a></li>
        <li><a class="mg-tag" href="/taxonomy/term/311">Climate change</a></li>
      </ul>
    </article>
    <div class="mg-hero__media">
      <img src="/sites/default/files/wildfire.jpg" alt="Aerial view of smoke rising from a fire line in a pine forest" class="mg-hero__media-img" />
    </div>
  </div>
</section>`,
      },
    ],
  },

  'components-hero-hero-child': {
    summary:
      'Deprecated. Smaller hero banner for child and section pages, planned for removal by end of 2026. Migrate to the main Hero component.',
    description:
      'DEPRECATED — planned for removal by end of 2026. Never adopted in production across UNDRR sites; do not use in new work. Migrate to the main Hero component (`headingLevel="h2"`/`"h3"` or `layout="split"`), which covers the same use cases. Kept available for reference only. Smaller hero banner for child/section pages. Single CTA button, linked label.',
    deprecated: true,
    deprecationNotice:
      'Planned for removal by end of 2026. Migrate to `components-hero-hero`.',
    cssClasses: [
      'mg-hero',
      'mg-hero--child',
      'mg-hero__overlay',
      'mg-hero__content',
      'mg-hero__meta',
      'mg-hero__label',
      'mg-hero__title',
      'mg-hero__summaryText',
      'mg-hero__buttons',
    ],
    examples: [
      {
        name: 'Child hero',
        html: `<section class="mg-hero mg-hero--child" aria-label="Early warning systems save lives" style="background-image: url('https://picsum.photos/1600/400')">
  <div class="mg-hero__overlay">
    <article class="mg-hero__content">
      <div class="mg-hero__meta">
        <a href="/topics/early-warning" class="mg-hero__label">Early warning</a>
      </div>
      <header class="mg-hero__title">
        <a href="#" class="text-xxl">Early warning systems save lives</a>
      </header>
      <div class="mg-hero__summaryText">Multi-hazard early warning systems are one of the most effective tools for disaster risk reduction.</div>
      <div class="mg-hero__buttons">
        <a class="mg-button mg-button-primary" href="/early-warning">Read more</a>
      </div>
    </article>
  </div>
</div>`,
      },
    ],
  },

  // --- User feedback (auto-rendered) ---
  'components-user-feedback': {
    summary:
      'Standalone page-usefulness prompt, generally placed as the sibling immediately before Footer. Response storage and consent remain product-owned.',
    description:
      'Standalone page-usefulness prompt generally paired as the sibling immediately before Footer. The lang prop selects built-in translations; explicit labels override them and unsupported languages fall back to English. Response storage and consent remain product-owned: keep the response callback separate from the report link, so a product can send the binary response to its own analytics service without Mangrove owning storage or consent decisions.',
    cssClasses: [
      'mg-user-feedback',
      'mg-user-feedback__prompt',
      'mg-user-feedback__question',
      'mg-user-feedback__actions',
      'mg-user-feedback__issue',
      'mg-user-feedback__confirmation',
    ],
    hydration: {
      note: 'renderedHtml is static: the Yes and No buttons do nothing and the confirmation never appears. Render an empty data-mg-user-feedback container and hydrate it. Hydration has no onResponse hook, so Mangrove itself records nothing — attach your own analytics listener to the buttons, or mount the React component, if you need the answer. The markup does carry analytics hooks for a tag manager to bind to: data-vf-google-analytics-region="undrr-feedback-container" on the container and data-mg-user-feedback-type on each button, so on a page that loads such a tag manager the answer is recorded by that tool, not by Mangrove. Mangrove never stores responses itself.',
      selector: '[data-mg-user-feedback]',
      modules: hydrationModules('UserFeedback'),
      dataAttributes: {
        'data-labels':
          'JSON object of UI label overrides; individual label attributes take precedence.',
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto. Overrides the direction inferred from a supported UI language.',
        'data-mg-user-feedback': 'Marks the container to hydrate (required).',
        'data-lang':
          'Language tag (en, ar, es, fr, ja, ru, zh), including regional variants. Defaults to the nearest HTML lang attribute, then English. Explicit label attributes override the selected translation.',
        'data-feedback-url':
          'Where the "report an issue" link points (default https://www.undrr.org/contact/website-feedback).',
        'data-question': 'The prompt, e.g. "Is this page useful?".',
        'data-yes-label': 'Label for the positive answer.',
        'data-no-label': 'Label for the negative answer.',
        'data-report-issue-label': 'Label for the report-an-issue link.',
        'data-confirmation-before-link':
          'Confirmation text before the link. With data-confirmation-separator, data-confirmation-link and data-confirmation-after-link it composes the thank-you line.',
        'data-confirmation-separator':
          'Separator between the confirmation text and the link.',
        'data-confirmation-link': 'Link text inside the confirmation.',
        'data-confirmation-after-link': 'Confirmation text after the link.',
      },
      events: [],
      example: hydrationExample({
        name: 'UserFeedback',
        selector: '[data-mg-user-feedback]',
        markup: `<div data-mg-user-feedback
  data-lang="fr"
  data-feedback-url="/contact/website-feedback"
></div>`,
      }),
    },
  },

  // --- Quiz question (auto-rendered + hydration) ---
  'components-quiz-quiz-question': {
    summary:
      'One self-checking quiz question in the page flow: multiple choice (one or several answers), true or false, short answer or fill in the blank. Engagement only; the answer key is in the page.',
    description:
      'One self-checking quiz question in the page flow: multiple choice (one or several answers), true or false, short answer or fill in the blank with inline blanks written as [1], [2] in the prompt. Engagement only: answers are graded in the browser against the key in the props or data-question, the component stores and sends nothing and the key is readable in the page, so never use it for assessed quizzes. The visitor answers and selects Check answer. Feedback is a Notice in a polite live region: positive for a correct answer ("Correct", with an optional plain-text explanation) and info for a wrong answer ("Not correct yet. Try again.", with the optional hint), for an empty attempt, which is not graded, and for a revealed answer ("Here is the answer.", with the explanation). After a wrong answer visitors can retry without limit, and changing the answer clears the feedback and returns the question to unanswered. A correct answer locks the question: radios and checkboxes get aria-disabled="true", text fields become readonly, the buttons are removed and focus moves to the result Notice, which is then a group named by its title with tabindex="-1"; the live region itself is never focused. Two optional parts help after a wrong answer. hint is plain text shown inside the "Not correct yet. Try again." Notice after an incorrect attempt only. showAnswer (boolean, default false) adds a Show answer button after Check answer from the first incorrect attempt; an empty attempt does not earn it, and once earned it stays while the visitor edits the answer, until the question is answered correctly, revealed or started again. It is a secondary outline button beside the primary check button of a lone question, and the same button without its edge and underlined (mg-quiz-question__reveal--quiet) beside the outline check button on a page of questions. Show answer selects the correct option or options and clears the selection the visitor made, or fills the short-answer field or each blank with its first accepted answer; the question then locks as a correct answer locks it, in the revealed state. onCheck is not called for it; onReveal is called, with questionId when the question has one. The answer-key fields are optional. Without a usable key no answer is marked correct and Show answer is never offered: no option flagged correct, a single-answer question with more than one option flagged, a true_false question with no answer, or a text field or blank with no non-blank accepted answer. A true_false answer is the boolean true or false, or the string "true" or "false" in any letter case; anything else is no key. Text matching normalizes Unicode to NFKC (full-width digits and letters match their ordinary forms), removes zero-width characters, trims and collapses whitespace and ignores case unless caseSensitive is set. There is no language-specific case folding (ß does not match SS, dotted İ does not match i), accents count and digits of other scripts are not converted. A multiple-answer question needs exactly the correct set; options are graded by position, so repeated or empty option values still work. In fill_blank each blank appears once at its first marker, a repeated marker or one with no blank is not shown, blanks the prompt does not mention are listed after the sentence, and a question with no blanks has no check button and is not counted. Each mounted question numbers itself among the mounted questions sharing its scope (the nearest data-mg-quiz ancestor, or the page) and publishes data-mg-quiz-state (unanswered, correct, incorrect, revealed) on its root for QuizScore, which counts revealed as answered and not correct. An optional id in data-question (questionId in React) is reflected as data-mg-quiz-id on the root and passed to onCheck and onReveal; it is not used for DOM ids or radio names. When the props change to a different question (another questionId, or other content when there is none) the answer and result are cleared. lang selects built-in labels (en, ar, es, fr, ja, ru, zh) including True and False; labels overrides individual strings; prompts, options, explanations and hints are consumer content. Every option, text input and blank and both buttons carry a fixed data-vf-analytics-label (Quiz: Answer option, Quiz: Answer field, Quiz: Blank, Quiz: Check answer, Quiz: Show answer) that never contains an option value, a position or typed text, so a site click tracker can record that a control was used but not which answer was given. For server-rendered use, the hydration field gives the data-question fields, the fallback markup and the mounting calls.',
    cssClasses: [
      'mg-quiz-question',
      'mg-quiz-question--multiple-choice',
      'mg-quiz-question--true-false',
      'mg-quiz-question--text',
      'mg-quiz-question--fill-blank',
      'mg-quiz-question--correct',
      'mg-quiz-question--incorrect',
      'mg-quiz-question--revealed',
      'mg-quiz-question__header',
      'mg-quiz-question__number',
      'mg-quiz-question__group',
      'mg-quiz-question__group--sentence',
      'mg-quiz-question__prompt',
      'mg-quiz-question__hint',
      'mg-quiz-question__media',
      'mg-quiz-question__media-slot',
      'mg-quiz-question__options',
      'mg-quiz-question__option',
      'mg-quiz-question__sentence',
      'mg-quiz-question__blank-unit',
      'mg-quiz-question__blank',
      'mg-quiz-question__note',
      'mg-quiz-question__fields',
      'mg-quiz-question__field',
      'mg-quiz-question__actions',
      'mg-quiz-question__check',
      'mg-quiz-question__reveal',
      'mg-quiz-question__reveal--quiet',
      'mg-quiz-question__feedback',
      'mg-quiz-question__feedback-title',
      'mg-quiz-question__feedback-hint',
      'mg-quiz-question__explanation',
    ],
    hydration: {
      note: 'renderedHtml is static: its check button does nothing. Render a data-mg-quiz-question container (with data-mg-ssr) that carries the whole question in data-question, put a no-JavaScript fallback inside it, then hydrate. The JSON is the source of truth: the fallback is replaced on mount and only its media element is kept. Fallback: the prompt, optional media and native controls, with no button, no hint, no feedback and no id attributes; the markup is the same with or without hint and showAnswer. Each option is a label.mg-form-check.mg-form-check--row.mg-quiz-question__option (the Forms option row) that wraps its input and a span.mg-form-check__label. The radios of one question MUST share a name attribute that no other question on the page uses, generated for each rendering (a counter or random token, not the question id), or they are not a radio group without JavaScript; checkboxes need no name. Give each fallback option label and input data-vf-analytics-label="Quiz: Answer option" and each text input "Quiz: Blank" or "Quiz: Answer field". In a fill_blank fallback wrap each blank input and the punctuation after it in a span.mg-quiz-question__blank-unit, render each blank once at its first marker and leave out any other marker. End the fallback with a noscript note (p.mg-form-help.mg-quiz-question__note) in the page language saying that checking answers needs JavaScript. With showAnswer, put the spelling to show first in each expected list, because the first accepted answer is the one revealed, and give a single-answer multiple_choice question exactly one correct option. On mount the component discards the fallback name and generates its own ids and radio name, so the same question can appear twice. The fallback .mg-quiz-question__media element is moved into the mounted component as the same DOM nodes, so listeners attached before hydration keep working; on unmount the container gets its server markup back. If data-question cannot be used (missing, not valid JSON, unknown type, prompt missing or not text, multiple_choice with no usable option, fill_blank with no blanks or a blank that is not an object) the component does not mount and the fallback stays; a malformed option or accepted answer is dropped; if rendering still fails the fallback is put back. A question that does not mount is not numbered or counted. Hydrate QuizScore as well for a page score. When other code removes or replaces quiz markup without unmounting it (Drupal AJAX), call prune() on the hydrator and then refreshQuiz(context), or refreshQuiz(context, { defer: true }) from a Drupal behavior detach; refreshQuiz is exported from the QuizQuestion and QuizScore modules.',
      selector: '[data-mg-quiz-question]',
      modules: hydrationModules('QuizQuestion'),
      dataAttributes: {
        'data-mg-quiz-question': 'Marks the container to hydrate (required).',
        'data-question':
          'JSON object (required). All types: type ("multiple_choice", "true_false", "text", "fill_blank"), prompt (plain text, line breaks as \\n), optional explanation (plain text), optional hint (plain-text string shown after an incorrect attempt; any other type is ignored), optional showAnswer (the boolean true offers Show answer after the first incorrect attempt; any other value, including the string "true", is ignored), optional id (string or number, a stable identifier reflected as data-mg-quiz-id). multiple_choice: options [{value, label, correct}], optional multiple. true_false: answer, the boolean true or false or the string "true" or "false" in any letter case; any other value, or none, is no key and no answer is marked correct. text: expected (list of accepted answers), optional caseSensitive. fill_blank: prompt containing [1], [2] and blanks [{label, expected, caseSensitive}].',
        'data-mg-ssr':
          'Keeps the fallback markup on screen until the component replaces it (recommended).',
        'data-lang':
          'Language tag for the interface labels (en, ar, es, fr, ja, ru, zh), including regional variants. Defaults to the nearest HTML lang attribute, then English.',
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto.',
        'data-labels':
          'JSON object of UI label overrides. A value that is not a non-empty string is ignored.',
        'data-number':
          'Position of the question. Counted automatically when absent.',
        'data-total': 'Number of questions. Counted automatically when absent.',
        'data-show-number': '"false" to leave out "Question 2 of 5".',
      },
      events: [
        {
          name: 'mg-quiz:change',
          target: 'The document',
          bubbles: true,
          when: 'A question mounts, unmounts, is graded or returns to unanswered because its answer changed or the quiz was started again. Batched: all the changes of one task share one event, dispatched in a microtask after that task; refreshQuiz() and ensureQuizScoreHost() dispatch it at once. The event does not say what changed. Read data-mg-quiz-state on the .mg-quiz-question[data-mg-quiz-state] roots for the current results.',
        },
      ],
      example: hydrationExample({
        name: 'QuizQuestion',
        selector: '[data-mg-quiz-question]',
        markup: `<div data-mg-quiz-question data-mg-ssr
  data-question='{"type":"true_false","prompt":"A storm tide is the same thing as a tsunami.","answer":false,"explanation":"A storm tide is the predicted tide plus a storm surge."}'>
  <div class="mg-quiz-question mg-quiz-question--true-false">
    <fieldset class="mg-form-group mg-quiz-question__group">
      <legend class="mg-form-group__legend">A storm tide is the same thing as a tsunami.</legend>
      <div class="mg-quiz-question__options">
        <label class="mg-form-check mg-form-check--row mg-quiz-question__option" data-vf-analytics-label="Quiz: Answer option">
          <input class="mg-form-check__input mg-form-check__input--radio" type="radio" name="quiz-c41e-answer" value="true" data-vf-analytics-label="Quiz: Answer option">
          <span class="mg-form-check__label">True</span>
        </label>
        <label class="mg-form-check mg-form-check--row mg-quiz-question__option" data-vf-analytics-label="Quiz: Answer option">
          <input class="mg-form-check__input mg-form-check__input--radio" type="radio" name="quiz-c41e-answer" value="false" data-vf-analytics-label="Quiz: Answer option">
          <span class="mg-form-check__label">False</span>
        </label>
      </div>
    </fieldset>
    <noscript><p class="mg-form-help mg-quiz-question__note">Checking your answers needs JavaScript.</p></noscript>
  </div>
</div>`,
      }),
    },
  },

  // --- Quiz score (auto-rendered + hydration) ---
  'components-quiz-quiz-score': {
    summary:
      'Running score and end summary for the quiz questions on a page or in a data-mg-quiz wrapper. Empty until the first answer is checked.',
    description:
      'Running score and end summary for the QuizQuestion components that share its scope (the nearest data-mg-quiz ancestor, or the page). Empty until the first answer is checked, then a short role="status" sentence ("1 of 5 correct so far.") with a ProgressBar of questions answered, or a longer sentence with the answered count when the bar is off, and the final score with a Start again button once every question is answered. Start again unlocks and clears every question in the scope. A question is answered when its state is correct, incorrect or revealed, and only correct adds to the score, so a question ended with Show answer lets the quiz complete and counts as not correct. Only mounted questions are counted: a server-rendered question that did not mount, or a question with nothing to answer, is left out. The component stores and sends nothing; the Start again button carries the fixed data-vf-analytics-label "Quiz: Start again" for a site click tracker.',
    cssClasses: [
      'mg-quiz-score',
      'mg-quiz-score--active',
      'mg-quiz-score--complete',
      'mg-quiz-score__summary',
      'mg-quiz-score__progress',
      'mg-quiz-score__actions',
      'mg-quiz-score__reset',
    ],
    hydration: {
      note: 'Render an empty data-mg-quiz-score container after the last question, or call ensureQuizScoreHost(context), exported from the QuizScore module, before hydrating: for each scope with a data-mg-quiz-question inside context (the document by default) it adds the container after the last question container of that scope, keeps it there when more questions arrive, marks it data-mg-quiz-score-auto and ends by asking every question and score to count again. Put data-mg-quiz on an ancestor to make a separate scope. When other code removes or replaces quiz markup without unmounting it, call ensureQuizScoreHost(context) again or refreshQuiz(context), also exported from the module. renderedHtml is the empty state before any answer is checked.',
      selector: '[data-mg-quiz-score]',
      modules: hydrationModules('QuizScore'),
      dataAttributes: {
        'data-mg-quiz-score': 'Marks the container to hydrate (required).',
        'data-lang':
          'Language tag for the labels (en, ar, es, fr, ja, ru, zh), including regional variants. Defaults to the nearest HTML lang attribute, then English.',
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto.',
        'data-labels':
          'JSON object of UI label overrides: scoreSoFar (with the progress bar), scoreSoFarWithAnswered (without it), scoreFinal, progressLabel, progressValue, reset. Placeholders: {correct}, {total}, {answered}.',
        'data-show-progress': '"false" to leave out the progress bar.',
        'data-show-reset': '"false" to leave out the Start again button.',
      },
      events: [],
      example: hydrationExample({
        name: 'QuizScore',
        selector: '[data-mg-quiz-score]',
        markup: `<div data-mg-quiz-score></div>`,
      }),
    },
  },

  // The story imports Snackbar as SnackbarComponent to preserve its story ID.
  'components-notice-snackbar': { name: 'Snackbar' },

  // --- Service notice (auto-rendered + hydration) ---
  'components-notice-service-notice': {
    description:
      'In-page degraded state or partial outage notice for live feeds, interactive maps, or remote APIs with status link, optional retry action, and capped automatic retries with backoff.',
    cssClasses: [
      'mg-notice__meta',
      'mg-notice',
      'mg-notice--warning',
      'mg-notice--negative',
      'mg-notice--compact',
      'mg-notice--overlay',
      'mg-notice__header',
      'mg-notice__icon',
      'mg-notice__title',
      'mg-notice__description',
      'mg-notice__actions',
      'mg-status-label',
      'mg-status-label--warning',
      'mg-status-label--negative',
    ],
    hydration: {
      note: 'renderedHtml is static markup: its retry button has no handler, no countdown runs and nothing is announced. For a working retry, render an empty data-mg-service-notice container and hydrate it, then listen for the mg-service-notice:retry event.',
      selector: '[data-mg-service-notice]',
      modules: {
        hydrate:
          'https://assets.undrr.org/mangrove/{{version}}/components/hydrate.js',
        component:
          'https://assets.undrr.org/mangrove/{{version}}/components/ServiceNotice.js',
      },
      dataAttributes: {
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto. Overrides the direction inferred from a supported UI language.',
        'data-lang':
          'UI language tag: en, ar, es, fr, ja, ru or zh, including regional tags. Takes precedence over nearest HTML lang, then English. Preserves custom language metadata.',
        'data-mg-service-notice': 'Marks the container to hydrate (required).',
        'data-title':
          'Heading text (plain text). Falls back to the text of a child .mg-notice__title.',
        'data-description':
          'Explanation (plain text). Falls back to the text of a child .mg-notice__description.',
        'data-status': '"degraded" (default) or "offline".',
        'data-heading-level': 'h2 to h6 (default h3).',
        'data-is-compact':
          '"true" for compact padding and typography (preferred). The mg-notice--compact class on the container also works and is removed on hydration so the container is not styled twice.',
        'data-is-overlay':
          '"true" for a centered overlay inside a positioned embed container (preferred). The mg-notice--overlay class on the container also works and is removed on hydration so the container is not styled twice.',
        'data-retry':
          'Boolean attribute. When present, a retry button renders and each retry dispatches mg-service-notice:retry on the container. Without it, no retry button or countdown renders.',
        'data-retry-label': 'Retry button text.',
        'data-status-url':
          'External status page URL (http or https only; other schemes are ignored). Opens in a new tab.',
        'data-status-url-label': 'Status link text.',
        'data-countdown-seconds':
          'Seconds before the first automatic retry; doubles after each attempt. Needs data-retry.',
        'data-max-auto-retries':
          'Automatic retries before the countdown stops (default 3).',
        'data-labels':
          'JSON object of translated UI strings: retryLabel, statusUrlLabel, opensInNewTab, statusDegraded, statusOffline, countdownPrefix, countdownAnnouncement, autoRetryStopped.',
      },
      events: [
        {
          name: 'mg-service-notice:retry',
          target: 'The data-mg-service-notice container',
          bubbles: true,
          when: 'The retry button is pressed or an automatic retry fires. Only dispatched when data-retry is present.',
        },
      ],
      example: hydrationExample({
        name: 'ServiceNotice',
        selector: '[data-mg-service-notice]',
        markup: `<div id="map-notice"
  data-mg-service-notice
  data-title="Map service temporarily unavailable"
  data-description="Unable to connect to the tile server."
  data-status="offline"
  data-retry
  data-status-url="https://messaging.undrr.org/"
  data-countdown-seconds="30"
  data-max-auto-retries="3"></div>`,
        extra: `

  document
    .getElementById('map-notice')
    .addEventListener('mg-service-notice:retry', () => {
      // Re-fetch your data here, then remove the notice once it loads.
      console.log('Retry requested');
    });`,
      }),
    },
  },

  // --- Notice / Alert Banner (auto-rendered + hydration) ---
  'components-notice-notice': {
    description:
      'Universal in-page notice and alert banner container for informational callouts, contextual warnings, and error alerts. Combine negative with the prominent modifier for emergency banners.',
    cssClasses: [
      'mg-notice',
      'mg-notice--info',
      'mg-notice--warning',
      'mg-notice--negative',
      'mg-notice--positive',
      'mg-notice--compact',
      'mg-notice--prominent',
      'mg-notice--overlay',
      'mg-notice__header',
      'mg-notice__icon',
      'mg-notice__title',
      'mg-notice__description',
      'mg-notice__actions',
      'mg-notice__meta',
      'mg-notice__dismiss',
    ],
    hydration: {
      note: 'A plain CSS notice needs no JavaScript — copy renderedHtml and stop there unless the notice is dismissible, because the dismiss button in the static markup has no handler. Hydration also lets a Drupal template pass translated strings as attributes. The title and description are read as plain text: markup inside .mg-notice__title or .mg-notice__description is not preserved, so pass rich content through React instead. The component hides itself when dismissed, with or without a handler.',
      selector: '[data-mg-notice]',
      modules: hydrationModules('Notice'),
      dataAttributes: {
        'data-mg-notice': 'Marks the container to hydrate (required).',
        'data-title':
          'Heading text (plain text). Falls back to the text of a child .mg-notice__title.',
        'data-description':
          'Body text (plain text). Falls back to the text of a child .mg-notice__description.',
        'data-variant': '"info", "warning", "negative" or "positive".',
        'data-heading-level':
          'h2 to h6 (default h3). Pick the level that fits the page outline.',
        'data-is-compact': '"true" for compact padding and typography.',
        'data-is-prominent':
          '"true" for a sitewide banner. With variant "negative" this is the emergency banner.',
        'data-is-overlay':
          '"true" for a centred overlay inside a positioned embed container.',
        'data-is-dismissible': '"true" to render the dismiss button.',
        'data-dismiss-label': 'Accessible name of the dismiss button.',
      },
      events: [],
      example: hydrationExample({
        name: 'Notice',
        selector: '[data-mg-notice]',
        markup: `<div data-mg-notice
  data-title="Scheduled maintenance"
  data-description="PreventionWeb will be briefly unavailable on Sunday from 02:00 to 04:00 UTC."
  data-variant="warning"
  data-heading-level="h2"
  data-is-dismissible="true"
  data-dismiss-label="Dismiss"></div>`,
      }),
    },
  },

  // --- Footer (auto-rendered + embed) ---
  'components-footer': {
    summary:
      'Site footer with optional UNDRR syndication plus the CSS-only mg-footer-bar utility bar for sub-branded product and legal links.',
    description:
      'Site footer with optional UNDRR syndication from PreventionWeb via a widget script, plus the CSS-only mg-footer-bar utility bar for sub-branded product links, disclaimers and legal links. Works with or without React. Pair mg-footer-bar as a div when rendered alongside mg-footer so the page keeps one contentinfo landmark.',
    cssClasses: [
      'mg-footer',
      'mg-footer--about-footer',
      'mg-footer--about-footer--links',
      'mg-footer--about-footer--description',
      'mg-footer--social-links',
      'mg-footer-bar',
      'mg-footer-bar__row',
      'mg-footer-bar__links',
      'mg-footer-bar__text',
      'mg-footer-bar__divider',
    ],
    doNotModify:
      'The Footer structure is a UNDRR branding requirement. Use the documented markup exactly as shown. Do not simplify, reorganize, or omit elements.',
    supplementalExamples: [
      {
        name: 'Utility footer bar (mg-footer-bar)',
        html: `<footer class="mg-footer-bar">
  <div class="mg-container">
    <div class="mg-footer-bar__row">
      <nav class="mg-footer-bar__links" aria-label="Application links">
        <strong>DELTA</strong>
        <a href="/help">Help</a>
        <a href="/report-bug">Report a bug</a>
      </nav>
    </div>
    <hr class="mg-footer-bar__divider" />
    <div class="mg-footer-bar__row">
      <p class="mg-footer-bar__text">Descriptive text about the sub-brand.</p>
      <nav class="mg-footer-bar__links" aria-label="Legal and policies">
        <a href="/privacy">Privacy policy</a>
        <a href="https://www.undrr.org/terms-and-conditions" target="_blank" rel="noopener">
          Terms and conditions<span class="mg-u-sr-only"> (opens in new tab)</span>
          <span class="mg-icon mg-icon-external-link" aria-hidden="true"></span>
        </a>
      </nav>
    </div>
  </div>
</footer>`,
      },
    ],
    vanillaHtmlEmbed: {
      description:
        'The UNDRR global footer can be embedded on any page using the PreventionWeb syndication widget. No React required. The widget script fetches footer content from PreventionWeb and injects it into the container element.',
      html: `<footer class="mg-footer">
  <!-- Your site-specific footer content -->
  <nav aria-label="Footer navigation">
    <ul>
      <li><a href="/about">About</a></li>
      <li><a href="/contact">Contact</a></li>
      <li><a href="/privacy">Privacy policy</a></li>
    </ul>
  </nav>

  <!-- UNDRR syndicated footer (content loads here) -->
  <div class="pw-widget-footer"></div>
</footer>

<script src="https://publish.preventionweb.net/widget.js"></script>
<script>
  new PW_Widget.initialize({
    contenttype: 'landingpage',
    pageid: '83835',
    includecss: false,
    suffixID: 'footer',
    activedomain: 'www.undrr.org'
  });
</script>`,
      configOptions: {
        contenttype: 'Type of syndicated content (e.g. landingpage)',
        pageid: 'PreventionWeb page ID to syndicate',
        includecss:
          'Whether to include PreventionWeb default styles (set false when using Mangrove CSS)',
        suffixID:
          'Unique suffix for the widget container class (creates pw-widget-{suffixID})',
        activedomain: 'Domain for absolute URLs in syndicated content',
      },
    },
  },

  // --- Page header (auto-rendered) ---
  'components-pageheader': {
    summary:
      'UNDRR page header with coloured decoration stripe, logo, user account link and language selector, plus a decoration-only variant that renders the stripe alone.',
    description:
      'UNDRR page header with colored decoration stripe, logo, user account link, and language selector dropdown. The variant prop also takes "decoration-only", which renders just the coloured stripe without the header row.',
    doNotModify:
      'The PageHeader structure (decoration stripe, toolbar wrapper, logo section) is a UNDRR branding requirement. Use the documented markup exactly as shown. The four empty divs inside mg-page-header__decoration are intentional — they render the colored stripe segments.',
  },

  // --- Navigation (auto-rendered) ---
  'components-navigation-breadcrumbs': {
    description:
      'Breadcrumb navigation trail. White variant available for dark backgrounds.',
  },

  // --- Forms (auto-rendered) ---
  'components-forms-text-input': {
    description:
      'Text input field with label, help text, required indicator, and error state.',
  },
  'components-forms-select': {
    description:
      'Dropdown select field with label, placeholder, help text, and error state.',
  },
  'components-forms-combobox': {
    summary:
      'React-only searchable choice control using React Aria behaviour and Mangrove 2 tokens.',
    description:
      'React-only searchable choice control. Uses React Aria for interaction, Mangrove classes and framework-neutral --mg-control-* roles for styling. Import the optional JS and CSS; use Select for a simple fixed choice list.',
    cssClasses: [
      'mg-combobox',
      'mg-combobox__label',
      'mg-combobox__label--required',
      'mg-combobox__control',
      'mg-combobox__input',
      'mg-combobox__trigger',
      'mg-combobox__popover',
      'mg-combobox__listbox',
      'mg-combobox__option',
      'mg-combobox__error',
    ],
  },
  'components-forms-checkbox': {
    summary:
      'Styled checkbox with label and an optional full-width option row, plus the CSS-only .mg-switch toggle. Error, disabled and pending states, and a vanilla helper for switches that save a setting.',
    description:
      'Styled checkbox with label. Error and disabled states available. Add mg-form-check--row to the wrapper (the row prop in React) to draw the option as a full-width row at least 48px tall: the label is stretched over the row so the whole row selects, and the row shows hover, keyboard focus (:has(:focus-visible)), the checked state, disabled and forced colours; the same modifier works on radios, and on a label.mg-form-check--row that wraps the input with the text in span.mg-form-check__label. Use rows when options are sentences or the choice is the main task on screen, not in dense forms. Also documents the CSS-only .mg-switch toggle (role="switch"), including a pending state set with aria-busy="true" on the input or .mg-switch--pending on the label. The switch has an error state, set the same way as on any other control: aria-invalid="true" on the input (preferred, and the only form assistive technology sees), or mg-switch__input--error on the input, or mg-switch--error on the label, each giving the track a red boundary; put the message in a sibling p.mg-form-error with role="alert" OUTSIDE the label (inside it would join the switch\'s accessible name) and join the two with aria-describedby, exactly as with a text input, so FormErrorSummary can link to the switch by id. The error state does not move the thumb: use it for "the thing this switch controls failed", and the pending helper when the save itself failed and the switch must revert. The switch is sized and coloured with the --mg-switch-* custom properties in this entry, set on the switch or any ancestor, and never by overriding the thumb transform, which also breaks RTL. The thumb travel, its RTL counterpart and the pending ring all derive from the size properties, so setting those is enough in both directions. .mg-switch--small sets --mg-switch-size: 1.125rem and a tighter row gap, and re-declares no length inside the switch; prefer it to a size of your own for a toolbar, table row or panel header. Do not paint a switch state with box-shadow or outline on the track: the focus ring owns both, and a consumer rule of equal specificity replaces its separator band. For a switch that saves a setting, load the dependency-free js/switch-pending.js module (no React): it announces "Saving…", "Still saving…" and the outcome in a role="status" region, ignores presses while saving, sets aria-busy a frame after the change, honours only the latest request, and times out (10s) and reverts on failure. Use mgSwitchPending(input, { save }) where save(checked, signal) returns a Promise, or mark switches with data-mg-switch-pending and answer one document-level mg-switch:save listener. Both defaults can be switched off: revert: false keeps the position the user asked for and sets aria-invalid="true" instead (which also turns on the error state above, so supply the .mg-form-error message too), and timeout: 0 or Infinity removes the deadline. mgSwitchAnnouncer(element, { status, labels }) exports the announcements on their own, for apps that run their own save.',
    vanillaModule: {
      note: 'Plain ES module: no React, no hydrate.js, no import map. renderedHtml switches toggle but do not save. Marked switches are enhanced on load; an explicit mgSwitchPending or mgSwitchPendingInit call takes over those switches with its options. Without a save function, each change dispatches a cancelable mg-switch:save event; a listener must call event.detail.respondWith(promise) synchronously (wrap awaited work in an async function and pass its promise), or call event.preventDefault() synchronously and respondWith later. Otherwise the switch reverts with a console warning. Call mgSwitchPendingDestroy(scope), or abort the { signal } passed to mgSwitchPendingInit, before removing switches. Exports: mgSwitchPending(input, { save, status, timeout, revert, labels, signal }) returning { destroy() }, mgSwitchPendingInit(scope, options) returning the new helpers, mgSwitchPendingDestroy(scope), and mgSwitchAnnouncer(element, { status, labels }). The announcer is the announcements without the save state machine, for an app that owns the switch position and its own requests: it adds no listeners and sets no attributes, and returns { status, labels, label(), announce(text), pending(), stillSaving(force), settled(checked), failed(), destroy() }, where announce() takes a string with {label} or a function (labelText, input). mgSwitchPending runs the same announcer.',
      selector: '[data-mg-switch-pending]',
      modules: vanillaModules('switch-pending'),
      dataAttributes: {
        'data-mg-switch-pending':
          'On the .mg-switch__input or its label. Enhanced on page load, or by mgSwitchPendingInit(scope).',
        'data-mg-switch-pending-skip-auto-init':
          'Presence-based. Skips the switch during page-load auto-init; call mgSwitchPendingInit yourself.',
        'data-mg-switch-labels':
          'JSON on the input or label: saving, stillSaving, error, on, off. "{label}" is replaced with the switch label text. Defaults are English ("Saving…", "Still saving…", "Could not save the change. Try again.", "{label} turned on", "{label} turned off"). Input wins over label; JS labels option wins over both.',
        'data-mg-switch-timeout':
          'Milliseconds before a save is abandoned with a TimeoutError. "0" or "Infinity" removes the deadline, so only the save can settle the switch and aria-busy stays true until it does. Default 10000. On the input or the label; the input wins, and the JS timeout option wins over both.',
        'data-mg-switch-revert':
          '"false" keeps the position the user asked for when a save fails, instead of moving the switch back, and sets aria-invalid="true" on the input. The page then owns showing the failure; handle mg-switch:failed. On the input or the label; the input wins, and the JS revert option wins over both.',
        'aria-invalid':
          'Set by the script to "true" on a non-reverting switch whose save failed. When the next save starts, and on destroy(), whatever the input had there before is put back, so an aria-invalid the page authored survives.',
        'data-mg-switch-status':
          'id of a role="status" element for announcements. Otherwise an aria-describedby target with role="status" or aria-live, else a visually hidden mg-u-sr-only region is added after the label and removed on destroy.',
        'data-mg-switch-pending-enhanced':
          'Set by the script on enhanced inputs. Do not author it.',
      },
      events: [
        {
          name: 'mg-switch:save',
          target: 'The .mg-switch__input',
          bubbles: true,
          when: 'A change starts a save and no save function was passed. Cancelable: preventDefault() during dispatch claims the save, so respondWith can follow an await. detail: { checked, signal, respondWith(promise) }; resolve for success, reject for failure.',
        },
        {
          name: 'mg-switch:pending',
          target: 'The .mg-switch__input',
          bubbles: true,
          when: 'A save starts. detail: { checked } (the requested position).',
        },
        {
          name: 'mg-switch:settled',
          target: 'The .mg-switch__input',
          bubbles: true,
          when: 'The save succeeded. detail: { checked, ok: true }.',
        },
        {
          name: 'mg-switch:failed',
          target: 'The .mg-switch__input',
          bubbles: true,
          when: "The save failed or timed out. detail: { checked (the position the switch is left in), requested, reverted (false when revert: false kept the requested position), reason: 'error' | 'timeout', error }.",
        },
      ],
      example: `<link rel="stylesheet" href="https://assets.undrr.org/mangrove/{{version}}/css/style.css" />

<label class="mg-switch" data-mg-switch-pending>
  <input type="checkbox" role="switch" class="mg-switch__input" name="alerts" />
  <span class="mg-switch__track" aria-hidden="true">
    <span class="mg-switch__thumb"></span>
  </span>
  <span class="mg-switch__label">Real-time alerts</span>
</label>

<script type="module" src="https://assets.undrr.org/mangrove/{{version}}/js/switch-pending.js"></script>
<script>
  document.addEventListener('mg-switch:save', event => {
    const { checked, signal, respondWith } = event.detail;
    respondWith(
      fetch('/api/settings/' + event.target.name, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: checked }),
        signal,
      }).then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
      })
    );
  });
</script>`,
    },
    cssClasses: [
      'mg-form-check',
      'mg-form-check--row',
      'mg-form-check__input',
      'mg-form-check__input--checkbox',
      'mg-form-check__input--disabled',
      'mg-form-check__input--error',
      'mg-form-check__label',
      'mg-form-error',
      'mg-switch',
      'mg-switch--error',
      'mg-switch--pending',
      'mg-switch--small',
      'mg-switch__input',
      'mg-switch__input--error',
      'mg-switch__track',
      'mg-switch__thumb',
      'mg-switch__label',
    ],
  },
  'components-forms-radio': {
    description:
      'Styled radio button with label. Error and disabled states available. Add mg-form-check--row to the wrapper (the row prop in React) to draw each option as a full-width row: the whole row selects and shows hover, keyboard focus, the checked state and disabled. Use rows when options are sentences or the choice is the main task on screen.',
    summary:
      'Styled radio button with label and an optional full-width option row. Error and disabled states available.',
    cssClasses: [
      'mg-form-check',
      'mg-form-check--row',
      'mg-form-check__input',
      'mg-form-check__input--radio',
      'mg-form-check__input--disabled',
      'mg-form-check__input--error',
      'mg-form-check__label',
      'mg-form-error',
    ],
  },
  'components-forms-segmented-control': {
    summary:
      'Compact segmented presentation of a radio group, for a small mutually exclusive choice that changes what one view shows. CSS only, no JavaScript, no ARIA.',
    description:
      'Compact segmented presentation of a radio group: a small, mutually exclusive choice drawn as one row of adjoining segments, for switching what a single view shows (a map data source, a chart unit, a list sort order). CSS only: no JavaScript and no ARIA. The markup is a fieldset, a legend and one input[type=radio] per segment, each followed immediately by its own label; the CSS clips the inputs out of sight and draws the labels. Keep every label as the immediate next sibling of its input, because the whole presentation hangs off that adjacency, and give every input the same name. Because it is a real radio group, arrow-key navigation, the checked state, the "N of M" announcement, form submission and RTL traversal are the browser\'s and need no code from the consuming app. Do not reach for role="tablist" for this: the ARIA tabs pattern expects a tabpanel per tab, and a view switcher has none. The legend is the group\'s accessible name and is announced before the segment the user lands on; where the page has no room for a visible one, add mg-u-sr-only to the legend rather than replacing it with aria-label on the fieldset. Use Chips for filters that combine, Select for more than about five options or long labels, .mg-switch for on/off, and an ordinary Radio group in a FormGroup for a vertical list, options needing help text, or a choice that has to show a validation error — this control has no error or invalid state. Read the choice with one change listener on the fieldset. In React, pass value plus onChange for a controlled group, or defaultValue to leave the selection to the DOM. On the default layout the row wraps to a second line at narrow widths and keeps every label whole; mg-segmented-control--full-width always shares the width equally instead, so it shrinks rather than wrapping and breaks long labels mid-word — use it only with short ones.',
    cssClasses: [
      'mg-segmented-control',
      'mg-segmented-control--full-width',
      'mg-segmented-control--small',
      'mg-segmented-control__legend',
      'mg-segmented-control__group',
      'mg-segmented-control__input',
      'mg-segmented-control__label',
    ],
    // The auto-rendered HTML carries React's minted ids (_R_0_-depth), which
    // are not what a hand-author writes. This is the same markup with ids a
    // person would choose, and a hidden legend, which is the common shape for
    // a view switcher sitting over the view it changes.
    supplementalExamples: [
      {
        name: 'Hand-authored, with a visually hidden legend',
        html: `<fieldset class="mg-segmented-control">
  <legend class="mg-segmented-control__legend mg-u-sr-only">Map layer</legend>
  <div class="mg-segmented-control__group">
    <input class="mg-segmented-control__input" type="radio" id="layer-depth" name="layer" value="depth" checked>
    <label class="mg-segmented-control__label" for="layer-depth">Depth</label>
    <input class="mg-segmented-control__input" type="radio" id="layer-frequency" name="layer" value="frequency">
    <label class="mg-segmented-control__label" for="layer-frequency">Frequency</label>
    <input class="mg-segmented-control__input" type="radio" id="layer-exposure" name="layer" value="exposure">
    <label class="mg-segmented-control__label" for="layer-exposure">Exposure</label>
  </div>
</fieldset>`,
      },
    ],
  },
  'components-forms-textarea': {
    description:
      'Multi-line text input with label, help text, and error state.',
  },
  'components-forms-formgroup': {
    description:
      'Fieldset wrapper for grouping related form controls with a legend. Error and disabled states.',
  },
  'components-forms-form-action': {
    summary:
      'Joins one form field to one high-priority action as a continuous control, for search, subscribe, apply and other compact submission flows.',
    description:
      'Joins one form field to one high-priority action as a continuous control for search, subscribe, apply, check, redeem, or compact submission flows. Keep the field and button as separate semantic controls. Do not use for unrelated actions, destructive actions, multi-step forms, or multiple fields sharing one submit button. Add mg-form-action--stack-mobile when a long or translated action needs the full mobile width.',
    cssClasses: [
      'mg-form-action',
      'mg-form-action--stack-mobile',
      'mg-form-action__control',
      'mg-form-action__action',
    ],
    examples: [
      {
        name: 'Joined email subscription',
        html: `<form class="mg-form-field" action="/subscribe" method="post">
  <label class="mg-form-label" for="subscription-email">Email address</label>
  <div class="mg-form-action">
    <input class="mg-form-input mg-form-action__control" id="subscription-email" name="email" type="email" autocomplete="email" required>
    <button class="mg-button mg-button-primary mg-form-action__action" type="submit">Subscribe</button>
  </div>
</form>`,
      },
    ],
  },
  'components-forms-formerrorsummary': {
    description:
      'Persistent error summary box placed at the top of a form, listing all validation errors with an anchor link to each field so the user can jump straight to the problem.',
  },
  'components-forms-range': {
    description:
      'Prototype. Range slider supporting continuous and stepped intervals with labelled tick marks; stepped sliders announce the tick label via aria-valuetext.',
    cssClasses: ['mg-range', 'mg-range__ticks'],
  },

  // --- CTA ---
  'components-cta': {
    summary:
      'Call-to-action banner with heading, rich text body, action buttons and optional image. Four color variants, centered or side-by-side layout.',
    description:
      'Call-to-action banner with heading, rich text body, action buttons, and optional image. Four color variants (primary, secondary, tertiary, quaternary), strong or soft accent tone, and custom backgroundColor override. Supports centered and side-by-side (with image) layouts.',
    cssClasses: [
      'mg-cta',
      'mg-cta--primary',
      'mg-cta--soft',
      'mg-cta--secondary',
      'mg-cta--tertiary',
      'mg-cta--quaternary',
      'mg-cta--centered',
      'mg-cta--with-image',
      'mg-cta__inner',
      'mg-cta__body',
      'mg-cta__headline',
      'mg-cta__text',
      'mg-cta__actions',
      'mg-cta__custom-content',
      'mg-cta__image',
    ],
    hydration: {
      note: 'The CTA banner is plain CSS, so renderedHtml works on its own. Hydrate when a Drupal template needs to pass translated text and a button list as attributes. The hydrator supports the text-and-buttons model only: arbitrary child markup is discarded, so render CTA classes directly around a form rather than hydrating one. data-text is sanitised with DOMPurify.',
      selector: '[data-mg-text-cta]',
      modules: hydrationModules('TextCta'),
      dataAttributes: {
        'data-mg-text-cta': 'Marks the container to hydrate (required).',
        'data-eyebrow': 'Short label above the headline.',
        'data-headline': 'Banner heading text.',
        'data-headline-size':
          'Font size token, e.g. "400", "600" (default) or "800".',
        'data-headline-level':
          'Semantic heading level, 2 to 6 (default 2). Out-of-range values fall back to 2.',
        'data-text': 'Body HTML, sanitised with DOMPurify.',
        'data-buttons':
          'JSON array of button objects: { label, url, type, variant, outline, target, rel }. type is "Primary" (default) or "Secondary"; variant is "Default" or "CTA"; outline is a boolean; target and rel are the only way to get an external-link CTA from a hydrated banner. Invalid JSON renders no buttons.',
        'data-variant':
          '"primary" (default), "secondary", "tertiary" or "quaternary".',
        'data-tone': '"strong" (default) or "soft".',
        'data-background-color': 'CSS background colour override.',
        'data-padding': 'CSS padding override.',
        'data-image': 'Image URL; supplying one switches to the split layout.',
        'data-image-alt': 'Alt text for the image.',
        'data-centered': '"false" to left-align (default "true").',
        'data-layout': '"stacked" (default) or "inline".',
        'data-class-name': 'Extra class on the banner.',
      },
      events: [],
      example: hydrationExample({
        name: 'TextCta',
        selector: '[data-mg-text-cta]',
        markup: `<div data-mg-text-cta
  data-eyebrow="Registration open"
  data-headline="Global Platform for Disaster Risk Reduction"
  data-headline-level="2"
  data-text="<p>Join governments, scientists and practitioners in Geneva.</p>"
  data-buttons='[{"label":"Register","url":"/global-platform/register"},{"label":"Read the programme","url":"/global-platform","type":"Secondary"}]'
  data-variant="primary"
  data-layout="inline"></div>`,
      }),
    },
  },

  // --- Images ---
  'components-images-author-image': {
    description:
      'Circular author portrait with optional hover color accent (yellow, green, red, blue) and size variant.',
    cssClasses: ['mg-author-image'],
    examples: [
      {
        name: 'Author image',
        html: `<div class="mg-author-image mg-author-image--large mg-author-image--blue">
  <img src="https://picsum.photos/150/150" alt="Author name" title="Author name" />
</div>`,
      },
    ],
  },

  'components-images-image-with-credit-caption': {
    summary: 'Figure element with image, caption, and photo credit.',
    description:
      'Figure element with image, caption, and photo credit. A single-paragraph caption is a <p> inside figcaption.mg-image-caption; a caption with several paragraphs or bare text goes in one .mg-image-caption__text wrapper so it stays one block beside the credit.',
    cssClasses: [
      'mg-image-figcaption',
      'mg-image-figcaption__cart',
      'mg-image-caption',
      'mg-image-caption__text',
      'mg-credits',
    ],
    examples: [
      {
        name: 'Image with caption and credit',
        html: `<figure class="mg-image-figcaption">
  <div class="mg-image-figcaption__cart">
    <img src="https://picsum.photos/800/450" alt="Disaster preparedness training exercise" />
  </div>
  <figcaption class="mg-image-caption">
    <p>Disaster preparedness training in the Philippines.</p>
    <div class="mg-credits">UNDRR/Philippines<br /><strong>John Smith</strong></div>
  </figcaption>
</figure>`,
      },
      {
        name: 'Multi-paragraph caption',
        html: `<figure class="mg-image-figcaption">
  <div class="mg-image-figcaption__cart">
    <img src="https://picsum.photos/800/450" alt="Disaster preparedness training exercise" />
  </div>
  <figcaption class="mg-image-caption">
    <div class="mg-image-caption__text">
      <p>Disaster preparedness training in the Philippines.</p>
      <p>The training is part of a national early warning programme.</p>
    </div>
    <div class="mg-credits">UNDRR/Philippines<br /><strong>John Smith</strong></div>
  </figcaption>
</figure>`,
      },
    ],
  },

  // --- Logos ---
  'components-logos': {
    summary:
      'Logo images for UNDRR, PreventionWeb, IRP, and partner organizations.',
    description:
      'Logo images for UNDRR, PreventionWeb, IRP, and partner organizations. The crop="autocrop" variant crops to a fixed box on mobile and tablet instead of shrinking the whole image, so the logo stays legible at small sizes — the page header ("black bar") uses it. It is tuned to the proportions of the default English horizontal wordmark only: on the translated assets (assets.undrr.org/logos/undrr/) it cuts the bottom off the subtitle line, since those are roughly square (~2.3-2.9:1) rather than the ~6.6:1 the crop box assumes. Do not pair crop="autocrop" with a translated or otherwise differently proportioned asset.',
    cssClasses: [],
    examples: [
      {
        name: 'Logo',
        html: `<img src="https://assets.undrr.org/logos/undrr/undrr-logo-blue.svg" alt="UNDRR" />`,
      },
    ],
  },

  // --- Icons ---
  'components-icons': {
    summary:
      'Mangrove icon set. Use span elements with mg-icon and mg-icon-{name} classes; icons render from SVG data URIs via CSS mask-image.',
    description:
      'Mangrove icon set. Use span elements with mg-icon and mg-icon-{name} classes. Icons render from SVG data URIs via CSS mask-image; the icon font is retained only as a fallback for legacy fa-* selectors. The React Icon component accepts five name formats: a bare name ("globe") and a legacy mg- prefixed name ("mg-globe") both resolve to "mg-icon mg-icon-globe"; an already-qualified "mg-icon-globe" resolves to the same pair; a legacy "fa-globe" resolves to "mg-icon fa-globe", keeping the FontAwesome class rather than renaming it; and any name containing a space is treated as a full class string and passed through unchanged. A size prop appends mg-icon--{size}.',
    cssClasses: ['mg-icon'],
    examples: [
      {
        name: 'Mangrove icons',
        html: `<span class="mg-icon mg-icon-globe" aria-hidden="true"></span>
<span class="mg-icon mg-icon-chart-bar" aria-hidden="true"></span>
<span class="mg-icon mg-icon-file-alt" aria-hidden="true"></span>
<span class="mg-icon mg-icon-lightbulb" aria-hidden="true"></span>
<span class="mg-icon mg-icon-cubes" aria-hidden="true"></span>
<span class="mg-icon mg-icon-user" aria-hidden="true"></span>`,
      },
    ],
  },

  // --- Utilities ---
  'components-embedcontainer': {
    description:
      'Responsive aspect-ratio wrapper for iframes and embeds. Default 16:9 with 4:3, 1:1, and 21:9 variants.',
  },
  'components-fullwidth': {
    description:
      'Makes content break out of its container to span the full viewport width. RTL-safe.',
  },
  'components-loader': {
    summary:
      'Loading indicator: spinning normally and static with visible text under reduced motion; default 40px/96px or 1em inline size.',
    description:
      'Animated loading spinner in the theme interactive colour, 40px on mobile and 96px on desktop. The inline size (mg-loader--inline, React size="inline", rendered as a span) is a 1em inline-block in currentColor that sits in running text, follows the font size of its context, does not grow on desktop and fits inside an mg-button next to its label without changing the button height; next to a form field it serves as an autocomplete or Drupal AJAX throbber. The announced form carries role="status" (implicitly aria-live="polite") and contains the label in an mg-u-sr-only span, revealed under reduced motion. Decorative mode (aria-hidden="true" with no role and no label, React decorative) is for a spinner next to visible text such as "Saving…" in a button, with announcements owned by the surrounding application. A status region inserted already filled is often not announced, so a loader added by script should be decorative with the start and the outcome written to a live region already in the page; the React component instead inserts the region empty and adds the label 100ms after mount. Do not add aria-busy to the loader; put it on the region whose content is loading. Under reduced motion the indicator becomes a static full dashed marker: its existing translated status label is visible in normal flow below the default marker or beside the inline marker and wraps within available width. Decorative markers remain fixed-sized and require visible caller-owned loading context. Normal-motion presentation and the 100ms React status-label delay are unchanged. For measurable progress or a region updating in place, use components-progress-bar.',
    cssClasses: ['mg-loader', 'mg-loader--inline'],
    supplementalExamples: [
      {
        name: 'Announced loader already in the page',
        html: `<div class="mg-loader" role="status">
  <span class="mg-u-sr-only">Loading</span>
</div>`,
      },
      {
        name: 'Inline spinner inside a busy button',
        html: `<button type="button" class="mg-button mg-button-primary" aria-disabled="true">
  <span class="mg-loader mg-loader--inline" aria-hidden="true"></span>
  Saving…
</button>`,
      },
      {
        name: 'Decorative loader announced through a persistent live region',
        html: `<div id="status-message" role="status" class="mg-u-sr-only">Loading results</div>
<div class="results" aria-busy="true">
  <div class="mg-loader" aria-hidden="true"></div>
  <p>Loading results</p>
</div>`,
      },
    ],
  },

  'components-progress-bar': {
    summary:
      'Determinate and indeterminate progress bar on the native progress element, with an optional label, value and help text and a thin flush variant for the top of a region or the viewport.',
    description:
      'Progress bar built on the native <progress> element inside .mg-progress-bar > .mg-progress-bar__track. With value and max it is determinate; without a value attribute it is indeterminate and a scanner segment sweeps across the track (a still dashed bar under reduced motion, mirrored in RTL). The bar must have an accessible name: aria-labelledby pointing at .mg-progress-bar__label, aria-label, or aria-labelledby pointing elsewhere; text inside <progress> is not a name. Never add role, aria-valuenow, aria-valuemin, aria-valuemax, role="status" or aria-live to the bar; use aria-valuetext for text values. Value changes are not reliably announced, so announce the start, milestones and completion through a live region already in the page, and put aria-busy on the updating region. mg-progress-bar--flush is a 4px bar with no visible text, positioned by the page (absolute in a relative region, or fixed with a token z-index). The element order mirrors Drupal core progress-bar.html.twig, so the template can be overridden one to one. React props: value, max, label, hideLabel, helpText, showValue, valueText, variant ("default" or "flush") and className; other attributes go to the <progress> element. For short waits, a single busy control or a blocking operation, use components-loader.',
    cssClasses: [
      'mg-progress-bar',
      'mg-progress-bar--flush',
      'mg-progress-bar__label',
      'mg-progress-bar__track',
      'mg-progress-bar__native',
      'mg-progress-bar__value',
      'mg-progress-bar__help',
    ],
    supplementalExamples: [
      {
        name: 'Indeterminate bar named by aria-label',
        html: `<div class="mg-progress-bar">
  <div class="mg-progress-bar__track">
    <progress class="mg-progress-bar__native" aria-label="Loading results"></progress>
  </div>
</div>`,
      },
      {
        name: 'Flush bar pinned to the top of a region that is updating',
        html: `<div id="results-status" role="status" class="mg-u-sr-only">Loading results</div>
<section class="results" aria-label="Search results" aria-busy="true" style="position: relative">
  <div class="mg-progress-bar mg-progress-bar--flush" style="position: absolute; inset-block-start: 0; inset-inline: 0">
    <div class="mg-progress-bar__track">
      <progress class="mg-progress-bar__native" aria-label="Loading results"></progress>
    </div>
  </div>
</section>`,
      },
    ],
  },

  'components-showmore': {
    summary:
      'Collapse long content behind a gradient fade with a toggle button, driven by the mgShowMore vanilla JS utility. Height customizable via CSS variable.',
    description:
      'Collapse long content behind a gradient fade with a toggle button. Height customizable via CSS variable. The mgShowMore vanilla JS utility reads data-mg-show-more attributes and returns optional lifecycle cleanup. Add data-mg-show-more-min-hidden-lines="N" (React: minHiddenLines) to collapse only when at least N lines would be hidden past the collapsed height (read from CSS; --mg-show-more-height may use lh); otherwise the content stays open and the toggle gets hidden. Ship the toggle with hidden in server markup; the script reveals it. Analytics: the toggle carries data-vf-analytics-label ("Show more"/"Show less", or data-mg-show-more-analytics-collapsed/-open). A [data-mg-show-more-label] child keeps visually hidden context in the toggle name. The React wrapper enhances each item independently, supports items added after mount, and accepts translated labelOpen and labelCollapsed props.',
    cssClasses: ['mg-show-more--collapsed', 'mg-show-more--button'],
    examples: [
      {
        name: 'Show more / collapse pattern',
        // `data-mg-show-more` marks the toggle, not the content;
        // `data-mg-show-more-target` points at what it reveals. mgShowMore()
        // adds aria-controls and role="button", so do not hand-write them.
        // It deliberately adds no aria-expanded: the collapse is visual
        // clipping and the content stays in the accessibility tree, so there
        // is nothing hidden for aria-expanded to describe. See ShowMore.mdx.
        //
        // The content must NOT ship `mg-show-more--collapsed`: mgShowMore()
        // clicks the toggle once at init, which toggles the class on. Marking
        // the content collapsed in the source makes that first click expand it,
        // leaving the example open with a "Show less" label on page load.
        html: `<div id="extra-content" style="--mg-show-more-height: 150px;">
  <p>This is long content that will be collapsed behind a gradient fade. Only the first 150px is visible initially.</p>
  <p>Additional content hidden until the user clicks the button.</p>
  <p>More content here...</p>
</div>
<button type="button" class="mg-button mg-button-primary mg-show-more--button" data-mg-show-more data-mg-show-more-target="#extra-content" data-mg-show-more-label-collapsed="Show more" data-mg-show-more-label-open="Show less">Show more</button>`,
      },
    ],
  },

  // Added here rather than in unisdr/undrr-mangrove#1113, which shipped the
  // pattern without a manifest entry and left `validate-manifest` failing.
  'components-navigation-skip-link': {
    summary:
      "Bypass block: an anchor that stays hidden until it takes keyboard focus, then appears above the header, pointing at the page's main element.",
    description:
      'Bypass block: an anchor that stays visually hidden until it receives keyboard focus, then appears in normal flow above the header. Points at the page\'s <main>, which must carry both an id and tabindex="-1" so focus lands there rather than only the scroll position. The label is a prop, and the stylesheet uses logical properties, so it works translated and in right-to-left. Place it as the first focusable element in the page wrapper, before the brand bar. Not built on mg-u-sr-only, which has no focus reveal.',
    cssClasses: ['mg-skip-link'],
    examples: [
      {
        name: 'Skip link with its target',
        html: `<a class="mg-skip-link" href="#main-content">Skip to main content</a>
<header id="header"><!-- brand bar, mega menu --></header>
<main id="main-content" tabindex="-1">
  <h1>Page title</h1>
</main>`,
      },
    ],
  },

  'components-error-pages': {
    summary:
      'Branded full-page error templates for the common 4xx and 5xx codes and for Cloudflare challenges, with a brand stripe, the status code, a search field, diagnostic details and action buttons.',
    description:
      "Branded full-page error templates for the common 4xx and 5xx codes (401, 403, 404, 429, 500, 502, 503, 504) and for Cloudflare challenges, with a brand decoration stripe, the status code as a heading, search field, diagnostic details, and action buttons. Default copy ships for each of those status codes, and title, description and actions can each be overridden. Request details (Ray ID, IP, location) are optional, for debugging. For Cloudflare, static HTML versions with the Cloudflare tokens already in place live in the component's static/ directory.",
    cssClasses: [
      'mg-error-page',
      'mg-error-page__container',
      'mg-error-page__search',
      'mg-error-page--challenge',
    ],
    examples: [
      {
        name: '404 error page',
        html: `<main class="mg-error-page">
  <div class="mg-error-page__container">
    <div class="undrr-logo" role="img" aria-label="UNDRR logo"></div>
    <h1>404</h1>
    <h2>Page not found</h2>
    <p>The page you requested could not be located.</p>
    <div class="mg-error-page__search">
      <input type="search" placeholder="Search UNDRR..." aria-label="Search UNDRR" />
      <button class="mg-button mg-button-primary" type="submit">Search</button>
    </div>
    <a class="mg-button mg-button-primary" href="/">Return to homepage</a>
  </div>
</main>`,
      },
    ],
  },

  // --- CSS utilities and documentation pages ---
  'components-font-size-utilities': {
    description:
      'Font size utility classes (mg-font-size-*) for overriding typography scale.',
  },
  'components-normalize': {
    description:
      'CSS normalize/reset layer applied globally before component styles.',
  },
  'components-typography-typography-integration-example': {
    description:
      'Integration example showing Mangrove typography classes in a page context.',
  },
  'components-utility-css': {
    description:
      'CSS utility class reference (spacing, visibility, text alignment, floats).',
  },

  // --- Page templates ---
  'components-reading-column': {
    summary:
      'Reading column for a long page: constrains the article to a readable measure, with an optional sticky table of contents beside it from 900px ($mg-breakpoint-tablet) up.',
    description:
      "Reading column for a long page: constrains the article to a readable measure, and with mg-reading--with-contents places a table of contents in a sticky sidebar from 900px ($mg-breakpoint-tablet) up, stacking it above the article below that. The sidebar split itself is mg-grid's --article variant (see design-decisions-grid-layout) — pair mg-reading--with-contents with mg-grid mg-grid--article in markup. Use it at page width only, not nested inside a narrower column, card or sidebar: the sidebar switch follows the viewport, not the width the reading column gets.",
    cssClasses: [
      'mg-reading',
      'mg-reading--with-contents',
      'mg-reading__article',
    ],
  },

  'components-dialog': {
    description:
      'Experimental native modal enhancement for authored disclosures, first shipped in 2.4.0 under js/dialog.js with matching CSS. Versioned CDN assets require npm publication and the shared-web-assets production deployment; verify matching paths before use. Short messages and long reading share focus return, Escape/backdrop dismissal, viewport scrolling and cleanup. Content stays available without JavaScript; server-rendered labels own translation. From 2.8.0, opt-in data-mg-dialog="transactional" is for short edit forms and confirmations: a mg-dialog__footer for actions, no backdrop dismiss, a cancellable mg-dialog:beforeclose event before Escape, Close controls and mgDialogClose(root), and role="alertdialog" only with data-mg-dialog-destructive. Its content stays hidden without JavaScript, so link the trigger to a server-rendered page. Both modes dispatch mg-dialog:close after closing. For React, the Dialog wrapper renders this markup and drives the same module through mgDialogOpen and mgDialogClose, with no portal: open and onOpenChange, defaultOpen, a trigger label for uncontrolled use, onBeforeClose (transactional mode, cancellable) and onClose(reason). Setting open to false closes without asking onBeforeClose; unmounting an open dialog is silent. Footer controls marked data-mg-dialog-close are wired when the dialog is enhanced. No shipped Gutenberg block or validated editor round trip.',
    summary:
      'Experimental native dialog, available from 2.4.0, for messages and long reading with a disclosure fallback, plus, from 2.8.0, a transactional mode for edits and confirmations and a React wrapper.',
    cssClasses: [
      'mg-dialog',
      'mg-dialog--sticky-header',
      'mg-dialog__header',
      'mg-dialog__title',
      'mg-dialog__body',
      'mg-dialog__close',
      'mg-dialog__footer',
      'mg-dialog--transactional',
      'mg-dialog--sticky-footer',
    ],
    examples: [
      {
        name: 'Progressive disclosure',
        html: `<div data-mg-dialog>
  <button type="button" class="mg-button mg-button-primary" data-mg-dialog-trigger hidden>Read the case study</button>
  <details data-mg-dialog-fallback><summary>Read the case study</summary>
    <div data-mg-dialog-content>
      <header class="mg-dialog__header">
        <h2 id="case-study-title" class="mg-dialog__title" data-mg-dialog-title data-mg-dialog-initial-focus tabindex="-1">Community resilience</h2>
        <button type="button" class="mg-button mg-button-secondary mg-dialog__close" data-mg-dialog-close hidden>Close</button>
      </header>
      <div class="mg-dialog__body mg-content"><p>The case study goes here.</p></div>
    </div>
  </details>
</div>`,
      },
    ],
    vanillaModule: {
      note: 'First shipped in 2.4.0. Run yarn build and serve dist/assets as the local web root; the relative css/style.css and js/dialog.js paths in this example refer to that assembled build, not to the Storybook site. Versioned CDN paths require npm publication and the shared-web-assets production deployment; verify matching pinned CSS and JavaScript before use. Enhances authored markup; does not generate content or translate labels. Call mgDialog(scope) after inserting markup and mgDialogDestroy(scope) before replacing it. From 2.8.0, mgDialogOpen(root, { returnFocus }) opens an enhanced dialog from code, with focus returning to returnFocus (default: the element focused at the call); the markup still needs a data-mg-dialog-trigger. Uses native showModal; unsupported browsers retain the disclosure. Nested roots retain their disclosures without enhancement. The enhancer alone owns mg-dialog--sticky-header: it makes the header sticky only when ResizeObserver measurements leave at least half the dialog viewport for reading; otherwise it stays in normal flow with keyboard/Escape dismissal. Do not author that state class or combine overlay lifecycles.',
      selector: '[data-mg-dialog]',
      modules: { script: 'js/dialog.js' },
      dataAttributes: {
        'data-mg-dialog': 'Root; owns one authored disclosure and trigger.',
        'data-mg-dialog-trigger': 'Initially hidden opening button.',
        'data-mg-dialog-fallback':
          'Authored details element available before enhancement.',
        'data-mg-dialog-content':
          'Content moved into the modal and restored on destroy.',
        'data-mg-dialog-title': 'Required heading with an authored unique id.',
        'data-mg-dialog-close':
          'Initially hidden Close controls, translated in the page; every marked control dismisses the dialog.',
        'data-mg-dialog-initial-focus':
          'Optional focus target; a heading needs tabindex=-1. Otherwise Close receives focus.',
      },
      example: `<link rel="stylesheet" href="css/style.css">
<div data-mg-dialog>
  <button type="button" class="mg-button mg-button-primary" data-mg-dialog-trigger hidden>Read more</button>
  <details data-mg-dialog-fallback><summary>Read more</summary><div data-mg-dialog-content>
    <header class="mg-dialog__header"><h2 id="reading-title" class="mg-dialog__title" data-mg-dialog-title>Optional reading</h2><button type="button" class="mg-button mg-button-secondary mg-dialog__close" data-mg-dialog-close hidden>Close</button></header>
    <div class="mg-dialog__body mg-content"><p>Supporting information.</p></div>
  </div></details>
</div>
<script type="module" src="js/dialog.js"></script>`,
    },
  },
  'components-cite-this': {
    description:
      'Vanilla citation button and native dialog for detail pages. An empty data-mg-cite-this element uses the page title and URL; server-rendered disclosure markup preserves a no-JavaScript fallback. Prefer an approved citation, then configured metadata, a matching JSON-LD CreativeWork, or a page-title fallback. The script supplies copy feedback and bubbling analytics events; the host owns GA4 and consent. Event id is null for automatically URL-derived IDs containing a query: supply an approved data-mg-cite-this-id for per-work reporting without forwarding query values or merging distinct works.',
    summary:
      'Vanilla citation dialog with editorial, structured-data and page fallbacks, copy feedback, and analytics events.',
    cssClasses: [
      'mg-cite-this',
      'mg-cite-this__fallback',
      'mg-cite-this__trigger',
      'mg-cite-this__dialog',
      'mg-cite-this__dialog-header',
      'mg-cite-this__title',
      'mg-cite-this__close',
      'mg-cite-this__summary',
      'mg-cite-this__content',
      'mg-cite-this__text',
      'mg-cite-this__actions',
      'mg-cite-this__copy',
      'mg-cite-this__status',
    ],
    examples: [
      {
        name: 'Zero-configuration page fallback',
        html: '<div class="mg-cite-this" data-mg-cite-this></div>',
      },
      {
        name: 'Publisher-supplied citation',
        html: `<div class="mg-cite-this" data-mg-cite-this data-mg-cite-this-citation="UNDRR (2022), Global Assessment Report on Disaster Risk Reduction 2022, Geneva.">
  <details class="mg-cite-this__fallback">
    <summary class="mg-cite-this__summary">Cite this</summary>
    <div class="mg-cite-this__content">
      <p class="mg-cite-this__text mg-code" data-mg-cite-this-text>UNDRR (2022), Global Assessment Report on Disaster Risk Reduction 2022, Geneva.</p>
      <div class="mg-cite-this__actions">
        <button type="button" class="mg-cite-this__copy" data-mg-cite-this-copy hidden>Copy citation</button>
        <span class="mg-cite-this__status" data-mg-cite-this-status role="status" aria-live="polite"></span>
      </div>
    </div>
  </details>
</div>`,
      },
    ],
    vanillaModule: {
      note: 'The empty marker becomes a button and native dialog when js/cite-this.js loads; it is invisible without JavaScript. To preserve a no-JavaScript citation, render the disclosure and citation on the server. The script reveals the copy button and emits events. Its formatter is a suggested UN website-materials form; editorially approved publication citations should be supplied verbatim. The host maps events to its consent-aware analytics setup.',
      selector: '[data-mg-cite-this]',
      modules: vanillaModules('cite-this'),
      dataAttributes: {
        'data-mg-cite-this': 'Marks the citation component.',
        'data-mg-cite-this-citation':
          'Approved citation, shown and copied unchanged.',
        'data-mg-cite-this-title': 'Override the work title.',
        'data-mg-cite-this-author': 'Override author or creator.',
        'data-mg-cite-this-publisher': 'Override publisher.',
        'data-mg-cite-this-year': 'Override publication year.',
        'data-mg-cite-this-url': 'Override the citation locator.',
        'data-mg-cite-this-id':
          'Approved stable work identifier for analytics. Required for per-work reporting when an automatically URL-derived ID contains a query (otherwise event id is null).',
        'data-mg-cite-this-site': 'Override site name for page fallback.',
        'data-mg-cite-this-label': 'Translate the generated Cite this button.',
        'data-mg-cite-this-copy-label':
          'Translate the generated Copy citation button.',
        'data-mg-cite-this-close-label': 'Translate the dialog Close button.',
      },
      events: [
        'mg-cite-this:open',
        'mg-cite-this:copy',
        'mg-cite-this:copy-error',
      ],
      example: `${STYLESHEET_TAG}

<div class="mg-cite-this" data-mg-cite-this></div>

<script type="module" src="${vanillaModules('cite-this').script}"></script>`,
    },
  },

  'patterns-content-hub': {
    summary:
      'A named group of pages inside the parent site — a programme, a monitor, a guidance collection — carrying the same identity and section links on every page.',
    description:
      'Landing page hub-home variant, plus persistent identity and section navigation shared with detail pages. Detail pages retain their own editorial meaning. Composes HubHeader with shipped cards, hero and contents components.',
    vanillaModule: {
      note: 'For static HubHeader markup on pages without React. js/hub-header.js enhances every [data-mg-js-hub-header] on load: it keeps the marked section in view and sets data-overflow-start and data-overflow-end on the nav for the edge fades. With data-mg-hub-header-detect-current it also marks the current section from the URL, so identical markup can be copied to every page of the hub: an exact match gets aria-current="page", otherwise the longest section whose path contains the page gets mg-hub-header__nav-item--ancestor and no aria-current. A section linking to the hub home or to / only matches exactly. Markup that already marks a section is left alone. For headers inserted later, import { mgHubHeader } from ".../js/hub-header.js" and call mgHubHeader(scope); initialized headers are skipped and the returned function undoes the call. Without JavaScript the links work and nothing is marked.',
      selector: '[data-mg-js-hub-header]',
      modules: vanillaModules('hub-header'),
      dataAttributes: {
        'data-mg-js-hub-header':
          'Marks the .mg-hub-header root to enhance (required).',
        'data-mg-hub-header-detect-current':
          'Opt in to marking the current section from the URL. Leave it off when the server marks it.',
        'data-mg-hub-header-skip-auto-init':
          'Skips the header on load; call mgHubHeader(scope) yourself.',
        'data-mg-js-hub-header-initialized':
          'Set by the script. Do not author it.',
      },
      events: [],
      example: `${STYLESHEET_TAG}

<div class="mg-hub-header mg-hub-header--compact mg-hub-header--surface-primary"
  data-mg-js-hub-header data-mg-hub-header-detect-current>
  <div class="mg-hub-header__bar">
    <div class="mg-hub-header__identity mg-container">
      <a class="mg-hub-header__name" href="/monitor">Sendai Framework Monitor</a>
      <nav class="mg-hub-header__nav" aria-label="Sendai Framework Monitor sections">
        <ul>
          <li><a href="/monitor/about">About</a></li>
          <li><a href="/monitor/reporting">Reporting</a></li>
          <li><a href="/monitor/data">Data</a></li>
        </ul>
      </nav>
    </div>
  </div>
</div>

<script type="module" src="${vanillaModules('hub-header').script}"></script>`,
    },
  },

  'patterns-rich-content': {
    summary:
      'Opt-in semantic defaults for trusted rendered editorial HTML: prose, lists, quotations, figures, tables and code.',
    description:
      'Use mg-content on the actual sanitised editorial body, not navigation, cards, controls or arbitrary layout wrappers. CSS only; no React import or JavaScript is required. Classless structural wrappers pass through; classed descendants keep component/author-owned presentation, except the explicit mg-content__scroll wrapper. Existing paragraph-link cues reach through CMS classes with lower specificity so component links can own their styling; button-like anchors are excluded. Plain editorial quotations use body-size text and a leading neutral rule; cite is an inline work title. Logical rhythm, native list/table semantics, captions and contained code preserve reading and reflow. Keep native headers/captions and author a named keyboard-focusable mg-content__scroll region only for genuinely wide tables; pre overflow likewise needs authored keyboard access. No sanitisation, root width, colour or font-family reset. mg-body/global styles remain supported unchanged; adding mg-content deliberately opts plain editorial elements into the new defaults. See the Rich content docs for the adoption audit and compatibility details.',
    cssClasses: ['mg-content', 'mg-content__scroll'],
    examples: [
      {
        name: 'Trusted editorial body',
        html: `<article class="mg-content">
  <h2>Understand the risk</h2>
  <p>Read the <a href="/report">assessment report</a>.</p>
  <ul><li>Review local evidence.</li><li>Agree priorities.</li></ul>
  <blockquote><p>Illustrative quotation.</p><footer>Source: <cite>Work title</cite>.</footer></blockquote>
</article>`,
      },
    ],
  },

  'patterns-page-actions': {
    summary:
      'Share this and Cite this side by side as peer page actions, in two equal columns that stack on narrow screens.',
    description:
      'Places ShareButtons and Cite this as peers below a content page: each has a label, a copyable field and a quiet secondary action, so the pair reads as one structure without an umbrella heading. Use either alone when a page has nothing to cite or should not be shared. Composes mg-grid, ShareButtons and the vanilla Cite this module.',
    examples: [
      {
        name: 'Share this and Cite this',
        html: `<div class="mg-grid mg-grid__col-2">
  <section data-mg-share-buttons data-main-label="Share this" aria-label="Share this"></section>
  <div
    class="mg-cite-this"
    data-mg-cite-this
    data-mg-cite-this-title="Hazard Information Profiles: 2025 version"
    data-mg-cite-this-author="United Nations Office for Disaster Risk Reduction"
    data-mg-cite-this-year="2025"
    data-mg-cite-this-publisher="UNDRR"
    data-mg-cite-this-type="report"
    data-mg-cite-this-id="preventionweb:node/101"
  ></div>
</div>`,
      },
    ],
  },

  'patterns-collection-page': {
    summary:
      'A PreventionWeb collection page: neutral Hero header with a linked count and tags, a sticky On this page bar, a collapsible description, a scoped search index and related collections.',
    description:
      'A page for a curated collection of content on one topic. Header: a breadcrumb (PreventionWeb > Collections > title), then Hero layout="split" variant="neutral" with the collection type as label, the h1, the body summary as standfirst (omitted when empty; never fall back to the body), a detail line "N items · Latest item: <date>" whose count links to the list (data-vf-analytics-label "Collection: item count"; count and newest published_at computed on the server; "No items yet" as plain text at zero), and tags as ul.mg-hero__tags aria-label="Topics". A sticky OnThisPageNav (explicit mode, mg-on-this-page-nav--align-container, full section headings, always shown) follows; drop the Related link when that section is absent. About: body in ShowMore with --mg-show-more-height: 8lh, data-mg-show-more-min-hidden-lines="6" (only bodies over about 14 lines collapse), the toggle shipped hidden, mg-button-secondary, sr-only context. The browser-only example labels pending collection items in their own section until the count resolves, without another live region. List: SyndicationSearchWidget scoped with customFilters ["field_collections:<nid>", "_language:<lang>"], never defaultFilters; labels say items; data-enable-hash-sync="true". Related: up to 3 collections ranked on the server, hazard matches first (country boost), then theme matches other than Preparedness and Climate change, excluding the current nid; rendered by a second widget with every control off and hash sync "false". Analytics: regions collection-header, on-this-page-nav, collection-about, collection-content, collection-related; widgets set analyticsRegionPrefix to their section; fixed English data-vf-analytics-label values.',
    examples: [
      {
        name: 'On this page bar, description and list',
        html: `<nav class="mg-on-this-page-nav mg-on-this-page-nav--align-container" data-mg-on-this-page-nav aria-label="On this page" data-vf-google-analytics-region="on-this-page-nav">
  <ul class="mg-on-this-page-nav__list">
    <li class="mg-on-this-page-nav__item"><a class="mg-on-this-page-nav__link" href="#collection-about" data-vf-analytics-label="On this page: About this collection">About this collection</a></li>
    <li class="mg-on-this-page-nav__item"><a class="mg-on-this-page-nav__link" href="#collection-items" data-vf-analytics-label="On this page: In this collection">In this collection</a></li>
  </ul>
</nav>
<section id="collection-about" aria-labelledby="collection-about-title" data-vf-google-analytics-region="collection-about">
  <h2 id="collection-about-title">About this collection</h2>
  <div id="collection-body" class="mg-content" style="--mg-show-more-height: 8lh"><p>Understanding wildfire risk begins with understanding how and why wildfire hazards are changing.</p></div>
  <button type="button" hidden class="mg-button mg-button-secondary mg-show-more--button" data-mg-show-more data-mg-show-more-target="#collection-body" data-mg-show-more-min-hidden-lines="6" data-mg-show-more-analytics-collapsed="Collection: show more" data-mg-show-more-analytics-open="Collection: show less"><span data-mg-show-more-label>Show more</span><span class="mg-u-sr-only"> about this collection</span></button>
</section>
<section id="collection-items" aria-labelledby="collection-items-title" data-vf-google-analytics-region="collection-content">
  <h2 id="collection-items-title">In this collection</h2>
  <div data-undrr-search-widget data-custom-filters='["field_collections:101264","_language:en"]' data-default-filters="[]" data-default-sort="newest" data-enable-hash-sync="true" data-analytics-region-prefix="collection-content"></div>
</section>`,
      },
    ],
  },

  'patterns-content-card': {
    summary:
      'Compact content cards with separately selected metadata and vertical/book layouts across content archetypes.',
    description:
      'Experimental card presentation selected by archetype/profile, separate from teaser and full-page projections. Vertical and book are geometry choices over the same card field selection. Drupal card modes inform selection; event and job cards deliberately add labelled decision dates, supplied status and optional separately labelled publication dates. Missing dates have no fallback and status is never clock-derived. Profiles without a source card mode are explicit Mangrove proposals. Complete covers and logos are preserved. See content-patterns.json for profile references, layout inputs and status.',
    cssClasses: [
      'mg-content-card',
      'mg-content-card--vertical',
      'mg-content-card--book',
      'mg-content-pattern--logo',
      'mg-content-card-grid',
      'mg-content-meta__before-title',
      'mg-content-meta__group',
      'mg-content-meta__metadata-link',
    ],
  },

  'patterns-content-teaser': {
    summary:
      'Shared experimental teaser renderer; content families own separate page, teaser and card presentations.',
    description:
      'Shared experimental horizontal teaser renderer with an enclosed standard-card surface, inset text, edge-aligned photographs and complete inset covers/logos. Independent content-teaser surface tokens default to the standard card tokens. Content-family specifications select fields. Its input is a presentation projection, not a canonical domain model. Cards use the separate ContentCard renderer and field projection. See content-patterns.json for family-specific full-page, teaser and card status; stubs are not implemented.',
    cssClasses: [
      'mg-content-teaser',
      'mg-content-meta__before-title',
      'mg-content-meta__group',
      'mg-content-meta__metadata',
      'mg-content-meta__metadata-link',
      'mg-content-meta__attribution',
      'mg-content-pattern--logo',
      'mg-content-teaser-list',
    ],
  },

  'patterns-article-story': {
    summary:
      'Article full-page reference within the Article archetype: headline, hero image, reading body and related content.',
    description:
      'Article full-page reference within the Article archetype: headline, hero image, reading body and related content. imageProminence controls the header treatment: bleeds full width (large), stays in the reading column (compact), or runs a two-column Hero split band (split). heroImage controls whether the header shows the same image used for teasers/social cards, a different one, or none. Composes VerticalCard, TableOfContents and mg-reading.',
  },

  'patterns-publication-record': {
    summary:
      'Experimental story-only publication record: description first, then files reached by the cover, its link and a Files jump link; optional complete cover; distinct metadata roles.',
    description:
      'Experimental story-only publication record using the news-entry shell and reading layout, with the files after the description, reached through the cover link, the cover and a Files jump link, and adapting to the number of files and languages (one access row for a single file; a captioned table with every row and publisher and backup links for several; a language filter for multilingual sets, rendered only with JavaScript), optional complete cover and bibliography. No published PublicationRecord import or production CMS adapter exists. Record content works as static HTML; PageHeader/MegaMenu navigation needs its documented hydration. Requires shared Mangrove CSS and consumer-owned publication-record.scss, which is not included in css/style.css. Use rendered-HTML Show code rather than private JSX fixtures. Citation and resource metadata are supplied, never inferred. Docs: https://mangrove.undrr.org/?path=/docs/patterns-publication-record--docs . Composition: https://raw.githubusercontent.com/PreventionWeb/undrr-mangrove/main/stories/Patterns/Content/Publication/PublicationRecord.jsx ; stylesheet: https://raw.githubusercontent.com/PreventionWeb/undrr-mangrove/main/stories/Patterns/Content/Publication/publication-record.scss . These moving-main discovery links must be matched to the loaded library build before adoption.',
    cssClasses: [
      'mg-publication-record',
      'mg-publication-record__metadata',
      'mg-publication-record__access',
      'mg-publication-record__access-row',
      'mg-publication-record__files',
      'mg-publication-record__reading',
      'mg-publication-record__layout',
      'mg-publication-record__header',
      'mg-publication-record__identity',
      'mg-publication-record__main',
      'mg-publication-record__aside',
      'mg-publication-record__cover',
    ],
  },

  'patterns-landing-pages': {
    summary:
      'Full-page references grouped by archetype: topic under Landing page, report under Publication, and collection index under Collection.',
    description:
      'Full-page composition references: topic or initiative under Landing page, curated report landing under Publication and collection index under Collection. The report examples do not implement an ordinary bibliographic publication record. An experimental story-only record composition is documented at https://mangrove.undrr.org/?path=/docs/patterns-publication-record--docs ; production integration and a published renderer remain unimplemented. Its provisional specification is at https://mangrove.undrr.org/?path=/docs/patterns-content-publication-record-specification--docs ; fetchable source: https://raw.githubusercontent.com/PreventionWeb/undrr-mangrove/main/docs/PUBLICATION-RECORD-SPEC.md . These demonstrate composition, not a one-to-one mapping from Drupal bundles to domain models. The publication branding examples are story-only compositions, not published component imports; their generated JSX snippets call a private renderPublication helper and are not standalone. Publication guide: https://mangrove.undrr.org/?path=/docs/patterns-content-publication-full-page--docs . Full example source: https://raw.githubusercontent.com/PreventionWeb/undrr-mangrove/main/stories/Patterns/LandingPages/PublicationPage.stories.jsx . Required consumer-owned stylesheet: https://raw.githubusercontent.com/PreventionWeb/undrr-mangrove/main/stories/Patterns/LandingPages/publication-example.scss . These moving-main source links are discovery aids; match the source and component contracts to the loaded library build before adapting them.',
  },

  'example-page-template-example': {
    description:
      'Complete page templates showing how to compose Mangrove components into working UNDRR-branded pages with all required scripts and assets.',
    examples: [
      {
        name: 'Canonical UNDRR page shell (use this as your starting point)',
        html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page title - UNDRR</title>
  <!-- Theme CSS (required, choose one) -->
  <link rel="stylesheet" href="https://assets.undrr.org/mangrove/{{version}}/css/style.css" />
  <!-- Cookie consent CSS (required if using cookie banner) -->
  <link rel="stylesheet" href="https://assets.undrr.org/cookie-banner/v1/cookieconsent.css" />
</head>
<body>
<!-- Page header — DO NOT MODIFY this structure, it is a UNDRR branding requirement -->
  <a class="mg-skip-link" href="#main-content">Skip to main content</a>
  <header id="header" class="mg-page-header mg-page-header--default">
    <div class="mg-page-header__decoration">
      <div></div><div></div><div></div><div></div>
    </div>
    <div class="mg-page-header__toolbar-wrapper">
      <div class="mg-page-header__container mg-container">
        <div class="mg-page-header__region mg-page-header__region--toolbar">
          <div class="mg-page-header__block mg-page-header__block--logo">
            <a href="/">
              <img class="mg-page-header__logo-img" src="https://assets.undrr.org/logos/undrr/undrr-logo-horizontal.svg" alt="UNDRR" width="324" height="47" />
            </a>
          </div>
          <a title="My account" href="/user">
            <span class="mg-icon mg-icon-user mg-page-header__toolbar-icon" aria-hidden="true"></span>
            <span class="mg-u-sr-only">My account</span>
          </a>
          <div class="mg-page-header__block mg-page-header__block--language">
            <span class="mg-icon mg-icon-languages mg-page-header__toolbar-icon mg-page-header__language-icon" aria-hidden="true"></span>
            <form class="mg-page-header__lang-form" action="/" method="post">
              <div class="mg-page-header__form-item">
                <label for="lang-select" class="mg-u-sr-only">Select your language</label>
                <div class="mg-page-header__select-wrapper">
                  <select id="lang-select" class="mg-page-header__select" name="lang_dropdown_select">
                    <option value="ar" lang="ar">\u0627\u0644\u0639\u0631\u0628\u064a\u0629</option>
                    <option value="en" selected>English</option>
                    <option value="fr" lang="fr">Fran\u00e7ais</option>
                    <option value="es" lang="es">Espa\u00f1ol</option>
                  </select>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </header>

  <!-- Optional: MegaMenu navigation goes here (requires React) -->

  <!-- Critical messaging container (optional, messages inject here) -->
  <div class="mg-critical-messaging"></div>

  <main id="main-content">
    <!-- PAGE CONTENT GOES HERE -->
    <div class="mg-container mg-container--padded mg-container--spacer">
      <h1>Page title</h1>
      <p>Content here.</p>
    </div>
  </main>

<!-- Footer — DO NOT MODIFY, UNDRR branding requirement -->
  <footer class="mg-footer">
    <div class="pw-widget-footer"></div>
  </footer>

  <!-- Footer syndication widget -->
  <script src="https://publish.preventionweb.net/widget.js"></script>
  <script>
    new PW_Widget.initialize({
      contenttype: 'landingpage',
      pageid: '83835',
      includecss: false,
      suffixID: 'footer',
      activedomain: 'www.undrr.org'
    });
  </script>

<!-- === Required scripts (order matters) === -->

  <!-- UNDRR analytics (GA4) -->
  <script src="https://assets.undrr.org/analytics/v1.0.0/google_analytics_enhancements.js" defer></script>
  <!-- UNDRR critical messaging -->
  <script src="https://messaging.undrr.org/src/undrr-messaging.js" defer></script>
  <!-- Cookie consent JS (UMD) -->
  <script src="https://assets.undrr.org/cookie-banner/v1/cookieconsent.umd.js"></script>
  <!-- Cookie consent UNDRR config -->
  <script src="https://assets.undrr.org/cookie-banner/v1/cookieconsent-undrr.js"></script>
</body>
</html>`,
      },
      {
        name: 'Listing page (card grid with pager)',
        html: `<!-- Main content for a listing/index page — wrap in <main id="main-content"> within the page shell -->
<div class="mg-container mg-container--padded mg-container--spacer">
  <nav aria-label="Breadcrumbs" class="mg-breadcrumb">
    <ol>
      <li><a href="/">Home</a></li>
      <li aria-current="page">Publications</li>
    </ol>
  </nav>

  <h1>Publications</h1>

  <!-- Filter chips -->
  <div style="margin-bottom: 1rem;">
    <button class="mg-chip mg-chip__cross" type="button" aria-label="Remove filter: Earthquake">Earthquake</button>
    <button class="mg-chip mg-chip__cross" type="button" aria-label="Remove filter: 2024">2024</button>
  </div>

  <!-- Card grid -->
  <div class="mg-grid mg-grid__col-3">
    <article class="mg-card mg-card__vc">
      <div class="mg-card__visual">
        <img src="https://picsum.photos/600/400?1" alt="Global Assessment Report 2024 cover" class="mg-card__image" />
      </div>
      <div class="mg-card__content">
        <div class="mg-card__meta">
          <a href="/topics/drr" class="mg-card__label mg-card__label--active">DRR</a>
        </div>
        <header class="mg-card__title"><a href="/report-1">Global Assessment Report 2024</a></header>
        <p class="mg-card__summary">The flagship report on disaster risk reduction.</p>
      </div>
    </article>
    <article class="mg-card mg-card__vc">
      <div class="mg-card__visual">
        <img src="https://picsum.photos/600/400?2" alt="Sendai Framework progress report" class="mg-card__image" />
      </div>
      <div class="mg-card__content">
        <header class="mg-card__title"><a href="/report-2">Sendai Framework progress</a></header>
        <p class="mg-card__summary">Tracking implementation across 195 countries.</p>
      </div>
    </article>
    <article class="mg-card mg-card__vc">
      <div class="mg-card__visual">
        <img src="https://picsum.photos/600/400?3" alt="Making cities resilient guide" class="mg-card__image" />
      </div>
      <div class="mg-card__content">
        <header class="mg-card__title"><a href="/report-3">Making cities resilient</a></header>
        <p class="mg-card__summary">Urban resilience for local governments.</p>
      </div>
    </article>
  </div>

  <!-- Pager -->
  <nav class="mg-pager" aria-label="Pagination">
    <ul class="mg-pager__list">
      <li class="mg-pager__item mg-pager__item--prev">
        <button class="mg-pager__link mg-pager__link--prev mg-pager__link--disabled" type="button" disabled aria-label="Go to previous page">
          <span aria-hidden="true">&#8249;</span><span class="mg-pager__text">Previous</span>
        </button>
      </li>
      <li class="mg-pager__item">
        <button class="mg-pager__link mg-pager__link--number mg-pager__link--current" type="button" aria-current="page" aria-label="Page 1, current page">1</button>
      </li>
      <li class="mg-pager__item"><a class="mg-pager__link mg-pager__link--number" href="?page=2" aria-label="Page 2">2</a></li>
      <li class="mg-pager__item"><a class="mg-pager__link mg-pager__link--number" href="?page=3" aria-label="Page 3">3</a></li>
      <li class="mg-pager__item mg-pager__item--next">
        <a class="mg-pager__link mg-pager__link--next" href="?page=2" aria-label="Go to next page">
          <span class="mg-pager__text">Next</span><span aria-hidden="true">&#8250;</span>
        </a>
      </li>
    </ul>
  </nav>
</div>`,
      },
      {
        name: 'Detail page (article with sidebar content)',
        html: `<!-- Main content for a detail/article page — wrap in <main id="main-content"> within the page shell -->
<section class="mg-hero mg-hero--child" aria-label="Early warning systems save lives" style="background-image: url('https://picsum.photos/1600/400')">
  <div class="mg-hero__overlay">
    <article class="mg-hero__content">
      <div class="mg-hero__meta">
        <a href="/topics/early-warning" class="mg-hero__label">Early warning</a>
      </div>
      <header class="mg-hero__title">
        <a href="#" class="text-xxl">Early warning systems save lives</a>
      </header>
      <div class="mg-hero__summaryText">Published 15 March 2026</div>
    </article>
  </div>
</div>

<div class="mg-container mg-container--padded mg-container--spacer">
  <nav aria-label="Breadcrumbs" class="mg-breadcrumb">
    <ol>
      <li><a href="/">Home</a></li>
      <li><a href="/news">News</a></li>
      <li aria-current="page">Early warning systems save lives</li>
    </ol>
  </nav>

  <div class="mg-grid mg-grid__col-2">
    <!-- Main article body -->
    <div>
      <p>Multi-hazard early warning systems are one of the most effective tools for disaster risk reduction, with proven capacity to save lives and reduce economic losses.</p>

      <div class="mg-highlight-box mg-highlight-box--primary">
        <h2>Key finding</h2>
        <p>Countries with early warning systems experience eight times fewer deaths from disasters.</p>
      </div>

      <p>The Sendai Framework calls for substantially increasing the availability of and access to multi-hazard early warning systems by 2030.</p>

      <blockquote>
        Prevention is not a cost. It is an investment in our common future.
        <cite>UNDRR</cite>
      </blockquote>

      <!-- Tags -->
      <div class="mg-tag-container" style="margin-top: 2rem;">
        <a href="/topics/early-warning">Early warning</a>
        <a href="/topics/sendai-framework">Sendai Framework</a>
        <a href="/regions/asia-pacific">Asia-Pacific</a>
      </div>
    </div>

    <!-- Sidebar -->
    <aside>
      <h2>Related publications</h2>
      <article class="mg-card mg-card__vc">
        <div class="mg-card__content">
          <header class="mg-card__title"><a href="/report-1">Global Assessment Report 2024</a></header>
          <p class="mg-card__summary">The flagship report on global disaster risk.</p>
        </div>
      </article>
      <article class="mg-card mg-card__vc">
        <div class="mg-card__content">
          <header class="mg-card__title"><a href="/report-2">Early warning for all</a></header>
          <p class="mg-card__summary">UN initiative for universal early warning coverage.</p>
        </div>
      </article>
    </aside>
  </div>
</div>`,
      },
      {
        name: 'Form page (contact form with validation)',
        html: `<!-- Main content for a form page — wrap in <main id="main-content"> within the page shell -->
<div class="mg-container mg-container--padded mg-container--spacer">
  <nav aria-label="Breadcrumbs" class="mg-breadcrumb">
    <ol>
      <li><a href="/">Home</a></li>
      <li aria-current="page">Contact us</li>
    </ol>
  </nav>

  <div class="mg-container--slim">
    <h1>Contact us</h1>
    <p>Get in touch with the UNDRR team.</p>

    <!-- Error summary (show when form has validation errors) -->
    <!--
    <div class="mg-form-error-summary" role="alert" tabindex="-1">
      <h2 class="mg-form-error-summary__title">There is a problem</h2>
      <ul class="mg-form-error-summary__list">
        <li><a href="#email">Enter a valid email address</a></li>
        <li><a href="#message">Message is required</a></li>
      </ul>
    </div>
    -->

    <form action="/contact" method="post">
      <div class="mg-form-field">
        <label class="mg-form-label mg-form-label--required" for="full-name">Full name</label>
        <input class="mg-form-input" type="text" id="full-name" name="full_name" autocomplete="name" required />
      </div>

      <div class="mg-form-field">
        <label class="mg-form-label mg-form-label--required" for="email">Email address</label>
        <input class="mg-form-input" type="email" id="email" name="email" autocomplete="email" aria-describedby="email-help" required />
        <p class="mg-form-help" id="email-help">This address is only used to respond to your inquiry.</p>
      </div>

      <div class="mg-form-field">
        <label class="mg-form-label" for="organization">Organization</label>
        <input class="mg-form-input" type="text" id="organization" name="organization" autocomplete="organization" />
      </div>

      <div class="mg-form-field">
        <label class="mg-form-label" for="topic">Topic</label>
        <select class="mg-form-select" id="topic" name="topic">
          <option value="" disabled selected>Select a topic</option>
          <option value="general">General inquiry</option>
          <option value="partnership">Partnership</option>
          <option value="media">Media inquiry</option>
          <option value="technical">Technical support</option>
        </select>
      </div>

      <fieldset class="mg-form-group">
        <legend class="mg-form-group__legend">Preferred contact method</legend>
        <div class="mg-form-check">
          <input class="mg-form-check__input mg-form-check__input--radio" type="radio" id="contact-email" name="contact_method" value="email" checked />
          <label class="mg-form-check__label" for="contact-email">Email</label>
        </div>
        <div class="mg-form-check">
          <input class="mg-form-check__input mg-form-check__input--radio" type="radio" id="contact-phone" name="contact_method" value="phone" />
          <label class="mg-form-check__label" for="contact-phone">Phone</label>
        </div>
      </fieldset>

      <div class="mg-form-field">
        <label class="mg-form-label mg-form-label--required" for="message">Message</label>
        <textarea class="mg-form-textarea" id="message" name="message" rows="6" aria-describedby="message-help" required></textarea>
        <p class="mg-form-help" id="message-help">Max 2000 characters.</p>
      </div>

      <div class="mg-form-check">
        <input class="mg-form-check__input mg-form-check__input--checkbox" type="checkbox" id="privacy" name="privacy" required />
        <label class="mg-form-check__label" for="privacy">I agree to the <a href="/privacy">privacy policy</a></label>
      </div>

      <div style="margin-top: 2rem;">
        <button type="submit" class="mg-button mg-button-primary">Send message</button>
      </div>
    </form>
  </div>
</div>`,
      },
    ],
  },

  'example-form-validation': {
    description:
      'Interactive form validation example demonstrating error summary blocks, field-level error messages, and snackbar toast notifications with multi-language support.',
  },

  'example-newsletter-promotion': {
    description:
      'Interactive newsletter promotion pattern demonstrating email input validation, topic preferences checkboxes, submission states, and confirmation messaging.',
  },

  // --- Media and scrolling collections (hydration) ---
  'components-gallery': {
    summary:
      'Media gallery with thumbnails, navigation, captions and accessible pending-media indicators.',
    description:
      'Media gallery with a main stage, optional thumbnail rail, navigation arrows, captions and keyboard support. Handles images, videos and embedded players. Pending media uses the shared inline Loader; thumbnail navigation scrolls instantly under reduced motion. Each change of the visible item by a visitor dispatches a bubbling mg-gallery:change event for site analytics, with the analytics region, zero-based index, item count and method (click, thumbnail, swipe or key) and no content.',
    hydration: {
      note: 'renderedHtml contains the arrows and the thumbnail rail, but they are inert markup: slide changing, thumbnail selection and keyboard navigation are all React behaviour. Render an empty data-mg-gallery container carrying data-media and hydrate it. Every media object whose type is "image" (or has no type) needs an alt value — WCAG 1.1.1. Validate data-media server-side: the JSON parse failure itself is swallowed, but the component has no empty-media guard, so an empty or malformed list throws during render and leaves the container blank. Security: an item of type "html" is injected unsanitised, so never build one from untrusted input.',
      selector: '[data-mg-gallery]',
      modules: hydrationModules('Gallery'),
      dataAttributes: {
        'data-labels':
          'JSON object of UI label overrides. Missing keys use the selected catalogue, then English. Existing individual label attributes win.',
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto. Overrides the direction inferred from a supported UI language.',
        'data-lang':
          'UI language tag: en, ar, es, fr, ja, ru or zh, including regional tags. Takes precedence over nearest HTML lang, then English. Preserves custom language metadata.',
        'data-mg-gallery': 'Marks the container to hydrate (required).',
        'data-media':
          'JSON array of media objects (required): { id, type, src, alt, title, description, thumbnail, poster, embedUrl, html }. The caption text comes from description; there is no caption key. type is "image" (default), "video", "embed" or "html". Invalid or empty JSON throws during render.',
        'data-initial-index': 'Index of the first slide shown (default 0).',
        'data-show-thumbnails':
          '"false" to hide the thumbnail rail (default "true").',
        'data-thumbnail-position': '"left" (default) or "bottom".',
        'data-show-arrows': '"false" to hide the arrows (default "true").',
        'data-arrow-style': '"overlay" (default) or "corner".',
        'data-show-description':
          '"false" to hide the title and caption (default "true").',
        'data-enable-keyboard':
          '"false" to switch off arrow-key navigation (default "true").',
        'data-loop': '"true" to wrap from the last slide to the first.',
      },
      events: [],
      example: hydrationExample({
        name: 'Gallery',
        selector: '[data-mg-gallery]',
        markup: `<div data-mg-gallery
  data-show-thumbnails="true"
  data-thumbnail-position="left"
  data-arrow-style="overlay"
  data-media='[
    {"id":"1","src":"/images/flood-response.jpg","alt":"Volunteers clearing debris from a flooded street","title":"Flood response, Cebu"},
    {"id":"2","src":"/images/early-warning.jpg","alt":"A community radio operator broadcasting a storm warning","title":"Early warning in practice"}
  ]'></div>`,
      }),
    },
  },
  'components-scrollcontainer': {
    description:
      'Horizontally scrolling rail for a row of cards or media, with optional arrow controls, drag scrolling, scroll snapping and equal-height items.',
    hydration: {
      note: 'Unusually, this hydrator reads your server-rendered content rather than a JSON attribute: put the items inside a .mg-scroll__content wrapper in the container and each child becomes a slide. Without that wrapper the whole container innerHTML becomes a single item. The markup is re-rendered from HTML strings, so any event handlers bound to it before hydration are lost, and it is re-injected unsanitised — unlike Drawer, this component does not run DOMPurify, so only ever hand it markup you control. renderedHtml scrolls natively and snapping works from the stylesheet; the arrow markup is present but dead until hydration. data-lang or inherited HTML lang selects translated arrow and navigation names. data-labels overrides ariaLabel, navigationLabel (with a {label} token), scrollLeftLabel and scrollRightLabel; data-aria-label supplies a content-specific region name.',
      selector: '[data-mg-scroll-container]',
      modules: hydrationModules('ScrollContainer'),
      dataAttributes: {
        'data-labels':
          'JSON object of UI label overrides. Missing keys use the selected catalogue, then English. Existing individual label attributes win. Keys: ariaLabel, navigationLabel (with {label}), scrollLeftLabel and scrollRightLabel.',
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto. Overrides the direction inferred from a supported UI language.',
        'data-lang':
          'UI language tag: en, ar, es, fr, ja, ru or zh, including regional tags. Takes precedence over nearest HTML lang, then English. Preserves custom language metadata.',
        'data-mg-scroll-container':
          'Marks the container to hydrate (required).',
        'data-height': 'Container height as a CSS value (default "auto").',
        'data-min-width': 'Minimum width as a CSS value (default "auto").',
        'data-item-width':
          'Width of each item as a CSS value (default "auto").',
        'data-padding': 'Container padding (default "0").',
        'data-show-arrows':
          '"true" to render the arrow controls. They are suppressed on touch devices regardless.',
        'data-aria-label':
          'Accessible name for the arrow navigation (default "Scrollable content"). Use a distinct value for each container on a page.',
        'data-stretch-items':
          '"true" to give mixed-length items a shared row height.',
        'data-step-size': 'Arrow scroll step in pixels.',
        '.mg-scroll__content':
          'Wrapper inside the container. Each of its children becomes one item.',
      },
      events: [],
      example: hydrationExample({
        name: 'ScrollContainer',
        selector: '[data-mg-scroll-container]',
        markup: `<div data-mg-scroll-container
  data-item-width="280px"
  data-show-arrows="true"
  data-aria-label="Related publications"
  data-stretch-items="true"
  data-step-size="300">
  <div class="mg-scroll__content">
    <div class="mg-card">First publication</div>
    <div class="mg-card">Second publication</div>
    <div class="mg-card">Third publication</div>
  </div>
</div>`,
      }),
    },
  },
  'components-syndicated-search': {
    cssClasses: [
      'mg-search__tips-toggle',
      'mg-search__tips',
      'mg-search__facet-hierarchy',
      'mg-search__export',
      'mg-search__export-actions',
      'mg-search__export-dialog',
      'mg-search__export-field-options',
      'mg-search__export-fields',
      'mg-search__export-header',
      'mg-search__export-header-icon',
      'mg-search__export-scope',
      'mg-search__export-field-grid',
      'mg-search__export-count',
      'mg-search__export-range',
      'mg-search__export-range--paged',
      'mg-search__export-preview',
      'mg-search__export-preview-track',
      'mg-search__export-preview-track--window',
      'mg-search__export-preview-selection',
      'mg-search__export-start',
      'mg-search__export-footer',
      'mg-search__export-format-title',
      'mg-search__export-help',
      'mg-search__export-status',
      'mg-select__option--inherited',
      'mg-select__option--partial',
      'mg-search__scope-tabs',
      'mg-search__scope-options',
      'mg-search__scope-option',
    ],
    summary:
      'Search with facets, result lists, photo cards or publication catalogues. Book mode preserves artwork URLs; use publication filters and explicit grid columns.',
    description:
      'Search interface over the UNDRR syndication API: query box, facets, active filters, result list or cards, pager and search metrics. Search tips illustrate query syntax beside the input. Configure directMatchFields only for taxonomy filters backed by a second, fully populated direct field to let visitors toggle Include child terms. Opt-in showExport adds an outlined Download results utility at inline start beneath pagination (or results when pagination is hidden), opening a native modal with a one-based start only for matched totals of at least 1,000, quantity and optional fields followed by a distinct Download as section for CSV/JSON actions and status, then quieter larger-data help. Close uses the shared quiet icon-button contract. Fields open by default in a responsive grid. CSV is the primary action and JSON uses the outline variant. Both downloads are generated in the browser, with a range bounded by 1,000 per file, exact remaining matches and the 10,000-result window; opening bounds config.exportDefaultCount or 100 by availability; numeric edits immediately cap together, with blank drafts resolved on blur or Download and nonnumeric keyboard/paste entry blocked; availability names the range fieldset once, and a read-only range strip uses the exact full total or a continuation cue plus screen-reader window description for lower bounds, and localized settled-search availability that distinguishes exact totals from lower bounds, preserving filters and sort, with actual returned-range messages and exportContactUrl for larger data requests. config.exportFields inherits all supported optional columns when omitted or null; an explicit array restricts the available choices and both files, with ID/URL always mandatory, paired date/precision and taxonomy ID/name columns, and [] or malformed policies allowing core columns only. Policy changes close the modal and abort pending downloads. This is a file/UI policy, not backend authorization. A native Fields to include disclosure offers up to nine optional metadata choices, including an initially unchecked plain-text teaser summary. Taxonomy choices pair IDs with names from the complete paginated taxonomy lookup; failed or unresolved names block the file with retry guidance. Raw teaser HTML and full body are excluded from files. ID and URL are always included, date precision is paired, the same stable selected keys in CSV and JSON, and fresh defaults on reopening. Primary Downloads examples always use the normal public APIs. A separate Local Drupal API story explicitly opts into the sanitized local deployment; there is no hostname-based switching, automatic fallback or download. Endpoint configuration remains editable. Deterministic states and the captured Website teaser sample are grouped separately under Fixtures. Type selections retain parent/subtype grouping and indentation; selected subtypes keep parent context in the collapsed summary. Unselected children included through a selected parent show a pale checked indicator; an unselected parent with selected subtypes shows a dash. These states describe inclusion without changing explicit selections or Type OR semantics. Search availability stays stable while a facet dropdown is open; selection retains keyboard focus, and Escape closes the dropdown before its enclosing mobile drawer. Custom facets with display tabs provide required native radio scopes above results, preserving other filters and scoping facet counts. Unique URL-safe option values synchronize selections with browser history; Clear all retains the scope. Book grids preserve supplied artwork URLs and use a shared desktop media stage; choose publication filters, explicit columns and concise fields for a cover catalogue. Teaser HTML is inserted directly into the result article when metrics are disabled; the metrics-enabled view keeps a separate teaser container alongside the scoring panel. Loading uses the shared flush ProgressBar in the results region and inline Loader on refresh. Skeletons remain static; optional motion uses shared timing tokens, with a dashed progress strip under reduced motion and visible outlines in forced colours. lang selects the bundled UI catalogue, independently of content-language filters. labels and data-labels provide explicit overrides. Built-in plural functions are bundled and work through hydration; custom functions require a JavaScript labels prop. The widget renders the search response as unsanitised HTML so Elasticsearch highlight markup survives, which puts the configured searchEndpoint inside its trust boundary: point it only at a service trusted to return safe HTML.',
    hydration: {
      note: 'The widget queries an Elasticsearch-backed API and owns all of its state, so renderedHtml is only the empty initial shell — no results, facets or pager are in it. Render an empty data-mg-search-widget container and hydrate it. fromElement returns config plus optional lang, dir and labels, so forward the full extracted props to retain language selection. Only attributes you set are included in config, so every unset option keeps its default. Malformed JSON falls back to the attribute default, except data-export-fields: invalid JSON or a non-array value permits only mandatory ID/URL columns. Omit data-export-fields to inherit all supported fields.',
      selector: '[data-mg-search-widget]',
      modules: hydrationModules('SyndicationSearchWidget'),
      dataAttributes: {
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto. Overrides the direction inferred from a supported UI language.',
        'data-lang':
          'UI language tag: en, ar, es, fr, ja, ru or zh, including regional tags. Takes precedence over nearest HTML lang, then English. Preserves custom language metadata.',
        'data-mg-search-widget': 'Marks the container to hydrate (required).',
        'data-search-endpoint':
          "Search API URL. Trust boundary: the widget renders this endpoint's HTML unsanitised, because Elasticsearch highlight markup (<em> around matched terms) has to survive. Point it only at a service trusted to return safe HTML; if you point it at your own service, you own what it returns.",
        'data-results-per-page': 'Results per page.',
        'data-debounce-delay':
          'Milliseconds to wait before searching as you type.',
        'data-min-search-length': 'Minimum query length before a search runs.',
        'data-default-query': 'Query the widget starts with.',
        'data-default-sort': 'Initial sort key.',
        'data-show-sort':
          '"false" hides the sort selector and keeps the configured order, including when restoring URL or history state.',
        'data-year-field':
          'Year filter date basis: published_at (default), event_start, or display_date. With display_date, fallback results use the reader-facing date and display_date_precision (year or day); the endpoint must index these fields before selection.',
        'data-display-mode':
          'Result layout: list, card or card-book. Book mode preserves supplied artwork URLs; use publication filters and explicit columns for a cover catalogue.',
        'data-grid-columns': 'Columns in the card grid.',
        'data-query-append': 'Extra query string appended to every search.',
        'data-facets':
          '"false", "sidebar" or "horizontal". Drupal sends attributes as strings, so the literal "false" is read as boolean false.',
        'data-facets-target':
          'CSS selector of an element to portal the facets into.',
        'data-search-target':
          'CSS selector of an element to portal the search box into.',
        'data-analytics-region-prefix':
          'Stem for the analytics regions (<prefix>-form, -results, -facets). Defaults to undrr-search. Give each widget on a page its own prefix, because the analytics script reports only the innermost region.',
        'data-show-export':
          '"true" to show Download results, opening a native modal that always offers CSV and JSON metadata downloads; disabled by default.',
        'data-export-default-count':
          'Initial requested quantity: default 100, normalized to 1–1,000. Visitors may choose 1–1,000 independently of page size.',
        'data-export-fields':
          'Optional JSON array of output keys restricting available metadata fields. Omit to inherit all supported fields; [] permits only mandatory ID/URL. Paired date/precision and taxonomy IDs/names stay together. Invalid policies allow only ID/URL.',
        'data-export-contact-url':
          'Contact route for larger data requests or API access discussions; defaults to the PreventionWeb contact page.',
        'data-export-endpoint':
          'Endpoint for download requests; omit to use data-search-endpoint. Lets a consumer tell downloads apart from browsing requests.',
        'data-show-search-box': '"false" to hide the search box.',
        'data-show-results-count': '"false" to hide the result count.',
        'data-show-facets': '"false" to hide the facets.',
        'data-show-active-filters': '"false" to hide the active-filter chips.',
        'data-show-pager': '"false" to hide the pager.',
        'data-show-search-metrics': '"true" to show search metrics.',
        'data-show-search-timer': '"true" to show the search timer.',
        'data-enable-hash-sync':
          '"auto" (default), "true" or "false". "auto" lets the Drupal wrapper switch hash sync off when more than one widget is on the page, so keep the literal string.',
        'data-require-image': '"true" to return only results with an image.',
        'data-default-filters':
          'JSON object of filters applied to every search.',
        'data-allowed-types': 'JSON array of content types to include.',
        'data-visible-filters':
          'JSON map of facet keys to booleans. Set a field to false to hide its control.',
        'data-direct-match-fields':
          'JSON map from taxonomy filters to direct index fields. Enables Include child terms for selected values.',
        'data-custom-filters': 'JSON array of extra filter definitions.',
        'data-custom-facets':
          'JSON array of custom facets. display: tabs creates a required native radio scope above results; defaultValue is an option index. Unique URL-safe option values enable t.<facetId> history links. Labels and queries are consumer supplied.',
        'data-visible-teaser-fields':
          'JSON array of teaser fields to show on each result.',
        'data-interestingness-tiers': 'JSON tier configuration for ranking.',
        'data-longevity-tiers': 'JSON tier configuration for ranking.',
        'data-labels':
          'JSON object of translated UI strings. Label sets ship for ES, FR, JA, ZH (Simplified), AR and RU.',
      },
      events: [],
      example: hydrationExample({
        name: 'SyndicationSearchWidget',
        selector: '[data-mg-search-widget]',
        markup: `<div data-mg-search-widget
  data-search-endpoint="https://www.preventionweb.net/api/v1/search"
  data-results-per-page="10"
  data-display-mode="list"
  data-facets="sidebar"
  data-default-filters='{"type":["publication"]}'></div>`,
      }),
    },
  },

  // --- Data Viz (v1 prototypes) ---
  'components-dataviz-legend': {
    description:
      'Prototype. Map and chart data visualization legend supporting continuous ramps, stepped intervals, and categorical swatches. Rendered as a group named by its title.',
    cssClasses: [
      'mg-legend',
      'mg-legend__title',
      'mg-legend__label',
      'mg-legend__value',
      'mg-legend__tick-label',
      'mg-legend__bar-wrapper',
      'mg-legend__bar',
      'mg-legend__bar--stepped',
      'mg-legend__step',
      'mg-legend__ticks',
      'mg-legend__tick',
      'mg-legend__list',
      'mg-legend__item',
      'mg-legend__swatch',
      'mg-legend--vertical',
      'mg-legend--inline',
      'mg-legend--grid',
    ],
    vanillaModuleNote:
      'Deliberately none, and none is planned. A legend is static presentation: it has no state, no interactive controls and no keyboard model, so there is nothing for a lifecycle module to manage. Emit the markup, load a Mangrove stylesheet, and it is complete — the CSS-only path is the whole component, not a subset of it. If your legend entries need to toggle map layers, that interactivity belongs to your own controls (a Checkbox or Switch beside each entry, or a Drawer holding the list), not to the legend.',
  },

  // --- Navigation ---
  'components-navigation-megamenu': {
    summary:
      'Site-wide mega menu: a desktop navigation strip with multi-column panels, and a bounded progressive overlay below 900px.',
    description:
      'Site-wide mega menu: a desktop nav strip with multi-column panels and a bounded progressive mobile overlay below 900px. The menu structure comes from a sections array, normally built server-side or fetched from an API. Below 900px the overlay is bounded (minimum 400px where space permits, maximum min(700px, 90dvh)) with Back above the title, a separate Close control and outside-click dismissal, nested groups, and section headings linked to their landing pages. Optional enableFilter adds a menu-wide native finder dialog opened by a fixed footer utility in desktop panels with left columns and a menu-wide mobile drawer finder. The existing Search navigation item is unchanged; no second top-level search entry or global shortcut is added. Results use wrapping breadcrumb rows, rank title matches first and combine duplicate URLs. Query words can appear in any order across titles and breadcrumb paths; all words are required, with English and/& treated as optional conjunctions between other terms. Matching words highlight separately. Word/CamelCase initials match automatically: GAR or G-A-R finds Global Assessment Report; PW finds PreventionWeb. Whole-label acronyms require at least two letters; English connector words and numeric years may be omitted. Exact titles and word prefixes rank first, then exact acronyms before incidental inside-word matches (RO favours Regional Offices over Conference Proceedings). Aliases do not combine separate breadcrumb levels. Acronym aliases are precomputed with the flattened menu. Full-site search uses shared outlined secondary button styles and a decorative mg-icon-arrow-right that mirrors in RTL, without underlining the arrow. If literal matching finds nothing, single-word queries of at least four characters tolerate one edit or adjacent transposition against title and breadcrumb words. Counts are screen-reader-only. Close or Escape restores the footer focus; underlying navigation and scroll positions remain mounted. Composing IME keys do not dismiss either menu. Responsive/configuration changes that remove the finder utility clear its state and focus its surviving top-level control, without reopening later. The platform-aware Cmd/Ctrl+K hint applies only with focus in the expanded menu outside editors; Clear stays in the dialog. Finder controls and result rows use fast token-timed pointer hover tints only with no motion preference and outside forced colours; keyboard focus, dialog open/close and result updates remain immediate. The desktop dialog has an icon-only localized Close button and keeps full-site search visible in a separate footer while results scroll. enableSiteSearch offers a contextual full-site fallback (searchUrl defaults to /search#query=). menuFilterLabel names the utility and dialog; closeLabel names dismissal; other finder labels retain runtime translations and consumer overrides. mg-mega-wrapper--js-active is added on mount, so pointer-events restrictions apply only once the sidebar is available; plain HTML nav markup and failed-hydration states stay clickable on mobile.',
    cssClasses: [
      'mg-mega-content--filterable',
      'mg-mega-menu-finder',
      'mg-mega-menu-finder__header',
      'mg-mega-menu-finder__heading',
      'mg-mega-menu-finder__action',
      'mg-mega-content__left-scroll',
      'mg-mega-content__left-contents',
      'mg-mega-content__finder-footer',
      'mg-mega-content__finder-trigger',
      'mg-mega-content__finder-shortcut',
      'mg-mega-menu-finder__label',
      'mg-mega-menu-finder__results',
      'mg-mega-menu-finder__footer',
      'mg-mega-filter',
      'mg-mega-mobile-sidebar--filtering',
      'mg-mega-filter__input',
      'mg-mega-filter__mobile-list',
      'mg-mega-filter__mobile-link',
      'mg-mega-filter__item-title',
      'mg-mega-filter__trail',
      'mg-mega-filter__trail-step',
      'mg-mega-filter__highlight',
      'mg-mega-content__overview',
      'mg-mega-content__banner-only',
      'mg-mega-content__banner-only-cta',
      'mg-mega-topbar__item-chevron',
    ],
    hydration: {
      note: "MegaMenu needs React: open and close state, keyboard navigation and the mobile drill-down are all component behaviour, so renderedHtml is not a working menu. This is a complex-tier component: fromElement reads logo, finder/search options, language, labels and an optional inline data-sections attribute, and most integrations pass sections from an API in a consumer wrapper instead. Security: a section's bannerDescription is injected as raw HTML at the desktop banner, the no-items call-to-action panel and the mobile sidebar, and is NOT sanitised; unlike TextCta, Drawer and the card components, MegaMenu does not run DOMPurify. Sanitise it in the wrapper that builds sections, and never build it from untrusted input. bannerHeading and every title are rendered as text. Plain nav markup stays clickable before hydration and if hydration fails; the mg-mega-wrapper--js-active class is added on mount, so pointer-events restrictions apply only once the sidebar exists.",
      selector: '[data-mg-mega-menu]',
      modules: hydrationModules('MegaMenu'),
      dataAttributes: {
        'data-lang':
          'UI language tag, selected before nearest HTML lang, then English. Supports en, ar, es, fr, ja, ru and zh with regional variants.',
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto. Overrides inferred direction.',
        'data-labels':
          'JSON object of UI label overrides; omitted keys use the selected catalogue, then English.',
        'data-mg-mega-menu': 'Marks the container to hydrate (required).',
        'data-sections':
          "JSON array of menu sections: [{ title, items: [{ title, url }] }]. Note the item keys are title and url, not label and href. Required unless a consumer wrapper passes the sections prop itself — sections has no default and is required, so hydrating with neither throws and leaves the container empty. Invalid JSON is swallowed and also leaves the container empty. Trust boundary: a section's bannerDescription is rendered as unsanitised HTML (unlike TextCta, Drawer and the cards, MegaMenu does not run DOMPurify), so sanitise that field where you build this array.",
        'data-delay':
          'Deprecated and ignored since MegaMenu 2.0 (panels no longer close on mouse leave).',
        'data-hover-delay':
          'Deprecated and ignored since MegaMenu 2.0 (panels no longer open on hover).',
        'data-logo-src': 'Logo image URL.',
        'data-logo-alt':
          "Alt text for the logo; also becomes the logo link's accessible name.",
        'data-logo-href':
          'Where the logo links to, e.g. /ar/ for a language-prefixed root (default /).',
        'data-logo-width': 'Explicit logo width, to avoid layout shift.',
        'data-logo-height': 'Explicit logo height, to avoid layout shift.',
        'data-enable-filter':
          'Set to "true" for a menu-wide desktop dialog opened from the expanded left-column footer and the mobile drawer finder.',
        'data-enable-site-search':
          'Set to "false" to disable full-site search fallback (default "true").',
        'data-search-url':
          'Base URL for full-site search fallback (default /search, formatting to #query=).',
      },
      events: [],
      example: hydrationExample({
        name: 'MegaMenu',
        selector: '[data-mg-mega-menu]',
        markup: `<div data-mg-mega-menu
  data-delay="300"
  data-hover-delay="180"
  data-logo-src="https://assets.undrr.org/logos/pw/pw-logo.svg"
  data-logo-alt="PreventionWeb"
  data-logo-href="/"
  data-sections='[
    {"title":"Knowledge base","items":[{"title":"Sendai Framework","url":"/sendai-framework"},{"title":"Terminology","url":"/terminology"}]},
    {"title":"News and events","items":[{"title":"Latest news","url":"/news"}]}
  ]'></div>`,
      }),
    },
  },
  'components-navigation-pager': {
    description:
      'Pagination for a result list: previous and next controls, numbered pages with ellipses, an optional result-range line and jump-to-page field, and a mini-pager when the total page count is unknown.',
    cssClasses: [
      'mg-pager',
      'mg-pager__list',
      'mg-pager__item',
      'mg-pager__item--ellipsis',
      'mg-pager__item--prev',
      'mg-pager__item--next',
      'mg-pager__link',
      'mg-pager__link--current',
      'mg-pager__link--disabled',
      'mg-pager__link--prev',
      'mg-pager__link--next',
      'mg-pager__icon',
      'mg-pager__text',
      'mg-pager__ellipsis',
      'mg-pager__bar',
      'mg-pager__range',
      'mg-pager__jump',
      'mg-pager__jump-label',
      'mg-pager__jump-input',
      'mg-pager__jump-btn',
      'mg-pager__notice',
      'mg-pager__notice-action',
    ],
    hydration: {
      note: 'renderedHtml shows a pager at a fixed page: its controls change nothing. Hydration does not give you navigation either — onPageChange is deliberately not read from the DOM, because paging is the consuming application\'s job. Do not hydrate Pager with createHydrator alone: onPageChange is a required prop, so a bare hydrated pager logs a PropTypes error and every page click, arrow key and jump-to-page submit throws "onPageChange is not a function". Wrap it: render Pager yourself in a consumer wrapper (a Drupal behavior that re-runs the AJAX view, for example) that reads these attributes and supplies onPageChange. For links that simply navigate, server-rendered <a href> markup is the better answer.',
      selector: '[data-mg-pager]',
      modules: hydrationModules('Pager'),
      dataAttributes: {
        'data-mg-pager': 'Marks the container to hydrate (required).',
        'data-page': 'Current page, 1-based (default 1).',
        'data-total-pages':
          'Total pages. Omit it for the mini-pager, which shows previous, the current page number and next.',
        'data-layout': '"centered" (default) or "bar".',
        'data-show-jump-to': '"true" to render the jump-to-page field.',
        'data-aria-label':
          'Accessible name of the pager nav (default "Pagination").',
        'data-range-label':
          'Template for the result range line, with {start} and {end} placeholders, e.g. "Showing {start}-{end} of 200". Bar layout only, and inert on its own: the line renders only when a range prop is also supplied, and no data attribute sets one — pass range from a consumer wrapper.',
        'data-jump-to-label': 'Label for the jump-to-page field.',
        'data-jump-to-action': 'Label for the jump-to-page submit button.',
        'data-prev-label': 'Visible "Previous" text.',
        'data-next-label': 'Visible "Next" text.',
        'data-go-prev-label': 'Accessible name of the previous control.',
        'data-go-next-label': 'Accessible name of the next control.',
        'data-page-label': 'Accessible name pattern for a page link.',
        'data-current-page-label':
          'Accessible name pattern for the current page.',
        'data-page-of-label': 'Pattern for the "page X of Y" text.',
      },
      events: [],
      example: hydrationExample({
        name: 'Pager',
        selector: '[data-mg-pager]',
        markup: `<div data-mg-pager
  data-page="3"
  data-total-pages="20"
  data-layout="bar"
  data-show-jump-to="true"
  data-aria-label="Pagination"></div>`,
      }),
    },
  },
  'components-navigation-drawer': {
    summary:
      'Prototype. Slide-over off-canvas drawer and floating panel for secondary navigation, filters or details, with focus management, backdrop and Escape dismissal.',
    description:
      'Prototype. Slide-over off-canvas drawer and floating panel for secondary navigation, filters, or details. Modal dialog with focus management, backdrop and Escape dismissal; string content renders as text. Two lifecycles, either of which makes the markup work: the dependency-free js/drawer.js module, which enhances your own markup on data-mg-js-drawer (mgDrawer / mgDrawerDestroy), or React hydration via createHydrator on data-mg-drawer, which renders the drawer and sanitises server-rendered body markup. Both need the container to have an id and use data-mg-drawer-trigger buttons. Use one or the other, not both.',
    cssClasses: [
      'mg-drawer',
      'mg-drawer--start',
      'mg-drawer--end',
      'mg-drawer--bottom',
      'is-open',
      'mg-drawer__backdrop',
      'mg-drawer__header',
      'mg-drawer__title',
      'mg-drawer__close',
      'mg-drawer__body',
      'mg-drawer__footer',
      'mg-floating-panel',
      'mg-floating-panel__header',
      'mg-floating-panel__title',
      'mg-floating-panel__close',
      'mg-floating-panel__body',
    ],
    vanillaModule: {
      note: 'Preferred for plain HTML pages: no React, no import map. renderedHtml is a drawer that cannot open or close until js/drawer.js runs. Unlike the hydration path, the module never builds markup — it enhances the drawer you already wrote, so the close button\'s aria-label, the title and the body stay in your HTML and translation stays with the page. Mark the container with data-mg-js-drawer, give it an id, and point one or more data-mg-drawer-trigger buttons at that id. The module adds role="dialog" and tabindex="-1" when the markup omits them, names the dialog from its own .mg-drawer__title (or .mg-floating-panel__title) when you have set no aria-label or aria-labelledby, keeps a closed drawer inert and aria-hidden, moves focus to the close button on open and back to the opener on close, closes on Escape, and traps Tab in a modal drawer. A floating panel (the mg-floating-panel class) is never modal: no backdrop, no aria-modal and no Tab trap. The only element the module creates is the .mg-drawer__backdrop, which carries no text and is removed again on close. Already-initialised containers are skipped, so mgDrawer(scope) is safe to call again after inserting markup; call mgDrawerDestroy(scope) before removing a drawer from the page.',
      selector: '[data-mg-js-drawer]',
      modules: vanillaModules('drawer'),
      dataAttributes: {
        id: 'Required, so data-mg-drawer-trigger buttons can find the drawer.',
        'data-mg-js-drawer':
          'Marks the container for the vanilla module (required). Distinct from data-mg-drawer, which is the React hydration marker — use one or the other, not both.',
        'data-backdrop':
          '"false" to drop the backdrop. With a backdrop an edge drawer is a modal dialog with a focus trap.',
        'data-mg-js-drawer-skip-auto-init':
          'Skips this container on page-load auto-init. An explicit mgDrawer(scope) call still enhances it.',
        'data-mg-js-drawer-initialized': 'Set by the module. Do not author it.',
        'is-open':
          'A class, not an attribute: on the container it means the drawer starts open, and the module keeps it in step with the open state.',
        'mg-floating-panel':
          'A class on the container: renders and behaves as a non-modal floating panel rather than a modal edge drawer.',
        'data-mg-drawer-trigger':
          'On a button elsewhere in the page: its value is the drawer container id. Clicking toggles the drawer, and the button gets aria-expanded and aria-controls.',
      },
      events: [
        {
          name: 'mg-drawer:open',
          target: 'The data-mg-js-drawer container',
          bubbles: false,
          when: 'Dispatch it yourself to open the drawer from script.',
        },
        {
          name: 'mg-drawer:close',
          target: 'The data-mg-js-drawer container',
          bubbles: false,
          when: 'Dispatch it yourself to close the drawer from script.',
        },
        {
          name: 'mg-drawer:toggle',
          target: 'The data-mg-js-drawer container',
          bubbles: false,
          when: 'Dispatch it yourself to toggle the drawer from script.',
        },
        {
          name: 'mg-drawer:opened',
          target: 'The data-mg-js-drawer container',
          bubbles: true,
          when: 'After the drawer has opened. Listen for it; do not dispatch it.',
        },
        {
          name: 'mg-drawer:closed',
          target: 'The data-mg-js-drawer container',
          bubbles: true,
          when: 'After the drawer has closed. Listen for it; do not dispatch it.',
        },
      ],
      example: `${STYLESHEET_TAG}

<button type="button" data-mg-drawer-trigger="filters" class="mg-button mg-button-primary">
  Filter publications
</button>

<div id="filters" class="mg-drawer mg-drawer--start" data-mg-js-drawer role="dialog" tabindex="-1">
  <div class="mg-drawer__header">
    <h2 class="mg-drawer__title">Filter publications</h2>
    <button type="button" class="mg-icon-button mg-icon-button--small mg-drawer__close" aria-label="Close">
      <span class="mg-icon mg-icon-close" aria-hidden="true"></span>
    </button>
  </div>
  <div class="mg-drawer__body">
    <p>Narrow the publications list by hazard, region and year.</p>
  </div>
  <div class="mg-drawer__footer">
    <button type="button" class="mg-button mg-button-primary">Show 128 results</button>
  </div>
</div>

<script type="module" src="${CDN}/js/drawer.js"></script>`,
    },
    hydration: {
      note: 'React alternative to js/drawer.js — use one or the other, not both. renderedHtml is a drawer that cannot open or close: nothing opens it, Escape does nothing and focus is not managed. Give the container an id, point one or more data-mg-drawer-trigger buttons at that id, and hydrate. The default export of components/Drawer.js is HydratedDrawer, which owns the open state; the named Drawer export is the controlled component. Body and footer markup inside .mg-drawer__body / .mg-drawer__footer is passed as bodyHtml / footerHtml and sanitised with DOMPurify; the title is read as text.',
      selector: '[data-mg-drawer]',
      modules: hydrationModules('Drawer'),
      dataAttributes: {
        'data-labels':
          'JSON object of UI label overrides. Missing keys use the selected catalogue, then English. Existing individual label attributes win.',
        dir: 'Explicit direction on the hydration container: ltr, rtl or auto. Overrides the direction inferred from a supported UI language.',
        'data-lang':
          'UI language tag: en, ar, es, fr, ja, ru or zh, including regional tags. Takes precedence over nearest HTML lang, then English. Preserves custom language metadata.',
        id: 'Required, so data-mg-drawer-trigger buttons can find the drawer.',
        'data-mg-drawer': 'Marks the container to hydrate (required).',
        'data-position':
          '"start" (default), "end" or "bottom". start and end follow text direction and swap in RTL.',
        'data-title':
          'Header title text. Falls back to the text of a child .mg-drawer__title (or .mg-floating-panel__title).',
        'data-backdrop':
          '"false" to drop the backdrop. With a backdrop the drawer is a modal dialog with a focus trap.',
        'data-is-floating-panel':
          '"true" for a non-modal floating panel. The mg-floating-panel class on the container has the same effect.',
        'data-is-open':
          '"true" to start open. The is-open class on the container has the same effect.',
        'data-close-label': 'Translated close button label (default "Close").',
        'data-class-name': 'Extra class on the drawer.',
        'data-mg-drawer-trigger':
          'On a button elsewhere in the page: its value is the drawer container id. Clicking toggles the drawer, and the button gets aria-expanded and aria-controls.',
        '.mg-drawer__body':
          'Optional server-rendered body markup, sanitised on mount. The whole container innerHTML is used as the body only when there is no .mg-drawer__body, no .mg-drawer__title and no .mg-drawer__footer; with any one of those present, content outside .mg-drawer__body is dropped. Floating panels read .mg-floating-panel__body instead.',
        '.mg-drawer__footer':
          'Optional server-rendered footer markup, sanitised on mount. Floating panels read .mg-floating-panel__footer instead.',
      },
      events: [
        {
          name: 'mg-drawer:open',
          target: 'The data-mg-drawer container',
          bubbles: false,
          when: 'Dispatch it yourself to open the drawer from script.',
        },
        {
          name: 'mg-drawer:close',
          target: 'The data-mg-drawer container',
          bubbles: false,
          when: 'Dispatch it yourself to close the drawer from script.',
        },
        {
          name: 'mg-drawer:toggle',
          target: 'The data-mg-drawer container',
          bubbles: false,
          when: 'Dispatch it yourself to toggle the drawer from script.',
        },
      ],
      example: hydrationExample({
        name: 'Drawer',
        selector: '[data-mg-drawer]',
        markup: `<button type="button" data-mg-drawer-trigger="filters" class="mg-button mg-button-primary">
  Filter publications
</button>

<div id="filters"
  data-mg-drawer
  data-position="start"
  data-title="Filter publications"
  data-backdrop="true"
  data-is-open="false"
  data-close-label="Close">
  <div class="mg-drawer__body">
    <p>Narrow the publications list by hazard, region and year.</p>
  </div>
  <div class="mg-drawer__footer">
    <button type="button" class="mg-button mg-button-primary">Show 128 results</button>
  </div>
</div>`,
        extra: `

  // Open or close it from your own code:
  // document.getElementById('filters').dispatchEvent(new CustomEvent('mg-drawer:open'));`,
      }),
    },
  },
  'components-navigation-tree': {
    summary:
      'Prototype. Accessible tree view for a nested hierarchy, following the ARIA treeview pattern: roving tabindex, full keyboard navigation and collapsible parents.',
    description:
      'Prototype. Accessible tree and nested hierarchy view conforming to the ARIA Treeview pattern. Supports roving tabindex, full keyboard navigation (arrows, Home, End, Enter, Space), guides, controlled/uncontrolled state, a configurable toggle icon (toggleIcon), and separate toggle buttons for linked parent sections. Requires React or hydration via createHydrator with data-mg-tree around a nested list; see the hydration field.',
    cssClasses: [
      'mg-tree',
      'mg-tree__group',
      'mg-tree--guides',
      'mg-tree__item',
      'mg-tree__item--selected',
      'mg-tree__label-container',
      'mg-tree__toggle',
      'mg-tree__icon',
      'is-expanded',
      'mg-tree__label',
    ],
    hydration: {
      note: 'renderedHtml has the tree roles but no keyboard support or expand/collapse. Render a plain nested <ul>/<li> list of links inside a data-mg-tree container and hydrate it; before JavaScript runs, the list still works as ordinary links. Theme classes (mg-theme-*) need the brand stylesheet or style-all.css.',
      selector: '[data-mg-tree]',
      modules: {
        hydrate:
          'https://assets.undrr.org/mangrove/{{version}}/components/hydrate.js',
        component:
          'https://assets.undrr.org/mangrove/{{version}}/components/Tree.js',
      },
      dataAttributes: {
        'data-mg-tree': 'Marks the container to hydrate (required).',
        'data-aria-label':
          'Accessible name for the tree. Set this or data-aria-labelledby.',
        'data-aria-labelledby': 'id of a visible heading that names the tree.',
        'data-toggle-icon':
          'Icon class for the expand toggles (default mg-icon-right).',
        'data-guides': 'Show indentation guides, "true" (default) or "false".',
        'data-selected-id':
          'Selected item id, used when no item is marked selected.',
        'data-class-name': 'Extra class on the tree.',
        'li data-id':
          'Item id. Must be unique in the tree; a repeated id gets a numeric suffix. Falls back to the li id, then its position (1-2).',
        'li > a[href]':
          'Link item, direct child or wrapped once (li > span > a). Its text is the label, or its aria-label or image alt if it has no text. javascript:, data: and vbscript: URLs are dropped.',
        'li data-expanded / aria-expanded="true"':
          'Starts expanded (items with children only).',
        'li data-selected / a[aria-current]':
          'Starts selected and its parent items start expanded. The first match wins. aria-current is kept on the rendered link.',
      },
      events: [],
      example: hydrationExample({
        name: 'Tree',
        selector: '[data-mg-tree]',
        markup: `<div data-mg-tree data-aria-label="Section navigation">
  <ul>
    <li data-id="about">
      <a href="/about">About</a>
      <ul>
        <li data-id="team"><a href="/about/team" aria-current="page">Team</a></li>
        <li data-id="history"><a href="/about/history">History</a></li>
      </ul>
    </li>
    <li data-id="topics">
      Topics
      <ul>
        <li data-id="floods"><a href="/topics/floods">Floods</a></li>
      </ul>
    </li>
  </ul>
</div>`,
      }),
    },
  },
};

export default COMPONENT_DATA;
