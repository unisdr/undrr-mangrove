# Accessibility

> Edits to this file show up on both [GitHub](https://github.com/PreventionWeb/undrr-mangrove/blob/main/docs/ACCESSIBILITY.md) and in [Storybook](https://mangrove.undrr.org/?path=/docs/getting-started-accessibility--docs).

Accessible design improves usability for everyone. Mangrove components target [WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA, but product-level implementation still determines final accessibility.

For the full specification, see the [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/).

> **Note:** Targeting WCAG 2.2 AA goes beyond the [United Nations web accessibility mandate](https://www.un.org/en/webaccessibility/index.shtml), which sets WCAG 2.1 AA as the minimum standard for United Nations websites.

### 1. Semantic HTML

**Use proper HTML elements**

```html
<!-- Good: Semantic button -->
<button class="mg-cta-button mg-cta-button--primary">
  <span class="mg-cta-button__text">Submit Report</span>
</button>

<!-- Good: Semantic navigation -->
<nav class="mg-breadcrumb" aria-label="Breadcrumb">
  <ol class="mg-breadcrumb__list">
    <li><a href="/">Home</a></li>
    <li><a href="/reports">Reports</a></li>
    <li aria-current="page">Current Report</li>
  </ol>
</nav>
```

**Avoid div-based interactive elements**

```html
<!-- Avoid: Non-semantic clickable div -->
<div class="mg-cta-button" onclick="handleClick()">Submit</div>
```

### 2. ARIA labels and descriptions

**Form fields**

```jsx
<TextInput
  type="email"
  label="Email address"
  helpText="We'll never share your email with anyone"
  error
  errorText="Please enter a valid email address"
  id="email"
  required
/>
```

**Interactive elements**

```jsx
<CtaButton
  label="Download"
  Type="Primary"
  aria-label="Download the Global Assessment Report PDF (2.3MB)"
  onClick={handleDownload}
/>
```

**Links that open a new tab**

- Open links in the same tab by default. Reserve `target="_blank"` for justified exceptions where navigating away risks losing user work or context (such as legal or help links on sign-in or mid-form screens).
- Modern browsers treat `rel="noopener"` as implicit for `target="_blank"`. Add `rel="noreferrer"` only when hiding the referring URL is required.
- Always warn users before opening a new tab. Prefer visible `(opens in new tab)` text in prose. In compact utility footers and dense tables, pair an `external-link` icon (`aria-hidden="true"`) with one standardized localized `opens in new tab` visually hidden phrase (`<span class="mg-u-sr-only"> (opens in new tab)</span>`). `ServiceNotice` keeps its existing `'(opens in a new tab)'` default in `_labels.js` for backwards compatibility. See [Writing guidelines](WRITING.md#links-that-open-a-new-tab) and [UI translations](UI-TRANSLATIONS.md#standardized-new-tab-phrasing).

**Loading states**

Announce loading through a live region that is already in the page, and put `aria-busy` on the region whose content is loading, not on the live region: `aria-busy` holds back announcements from the element it is on. A spinner next to that message is decorative.

```jsx
<div role="status" className="mg-u-sr-only">
  {isLoading ? 'Loading reports' : `Found ${reports.length} reports`}
</div>
<section aria-label="Reports" aria-busy={isLoading}>
  {isLoading && <Loader decorative />}
  <ReportList reports={reports} />
</section>
```

Screen readers often skip a live region that is inserted already filled, and they do not reliably announce a progress bar's value as it changes. See [Announcing a loader that is inserted by script](https://mangrove.undrr.org/?path=/docs/components-loader--docs#announcing-a-loader-that-is-inserted-by-script) for the two patterns that work, and the [progress bar](https://mangrove.undrr.org/?path=/docs/components-progress-bar--docs) for announcing the start, milestones and completion of a measurable task.

### 3. Keyboard navigation

**Focus management**

```jsx
function Modal({ isOpen, onClose, children }) {
  const modalRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      modalRef.current?.focus();
    }
  }, [isOpen]);

  return (
    <div
      className="mg-modal"
      role="dialog"
      aria-modal="true"
      ref={modalRef}
      tabIndex={-1}
    >
      {children}
    </div>
  );
}
```

**Skip links**

```html
<a href="#main-content" class="mg-skip-link">Skip to main content</a>
<nav class="mg-navigation">...</nav>
<main id="main-content" class="mg-main">...</main>
```

### 4. Color and contrast

**Sufficient contrast**

Take colors from the design tokens rather than picking hex values. Each theme redefines the tokens, so a component that reads them keeps its contrast in UNDRR, PreventionWeb, IRP, MCR2030 and DELTA. Color tokens hold sRGB channel triples, so wrap them in `rgb(...)`.

```scss
// Tokens are checked against WCAG 2.2 AA (4.5:1 for normal text)
.mg-component {
  color: rgb(var(--mg-color-text)); // Body text
  background-color: rgb(var(--mg-color-neutral-0)); // Page surface
}

.mg-component__meta {
  color: rgb(var(--mg-color-neutral-500)); // Muted text
}

.mg-component__link {
  color: rgb(var(--mg-color-interactive)); // Link
}

.mg-component__error {
  color: rgb(var(--mg-color-red-900)); // Error
}
```

**Don't rely solely on color**

```jsx
// Good: Color + icon + text
<div className="mg-alert mg-alert--error">
  <span className="mg-icon mg-icon--error" aria-hidden="true">⚠️</span>
  <span className="mg-alert__text">Error: Please check your input</span>
</div>

// Avoid: Color only
<div className="mg-alert mg-alert--error">
  Please check your input
</div>
```

### 5. Focus management for dynamic content

When content appears dynamically (modals, drawers, notification banners), move focus to the new content and return it to the trigger on close.

For modals, trap focus within the dialog and use `aria-modal="true"` with `role="dialog"`.

```jsx
// Return focus to the trigger when a modal closes
function ModalTrigger() {
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);

  const handleClose = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <button ref={triggerRef} onClick={() => setOpen(true)}>
        Open settings
      </button>
      {open && <Modal onClose={handleClose}>...</Modal>}
    </>
  );
}
```

### 6. Reduced motion

Follow the [motion and animation guidance](MOTION.md) for purpose, tokens, CSS and JavaScript patterns, and browser checks. Optional interaction motion runs only when users have not requested reduced motion; loading indicators use the explicit alternatives below.

Loading indicators need a designed pending state rather than a spinner accidentally frozen by a reset. Under reduced motion the shared [loader](https://mangrove.undrr.org/?path=/docs/components-loader--docs) shows a static dashed ring with a visible loading label; decorative use requires visible pending text from the caller. The indeterminate [progress bar](https://mangrove.undrr.org/?path=/docs/components-progress-bar--docs) shows a still, dashed bar instead of a moving segment. Labels and application messages distinguish pending, completed and failed work; movement does not prove that a request is making progress.

```scss
// Only animate when the user allows it
.mg-card__title a::after {
  @media (prefers-reduced-motion: no-preference) {
    transition: translate var(--mg-motion-duration-fast)
      var(--mg-motion-easing-standard);
  }
}
```

### 7. Touch target sizes

WCAG 2.2 criterion 2.5.8 requires interactive targets of at least 24x24 CSS pixels (44x44px recommended).

```scss
// Ensure minimum touch target size
.mg-icon-button {
  min-width: 44px;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
```

If the visual design requires a smaller target (for example, an inline text link), add padding or an invisible hit area rather than shrinking the interactive region.

### 8. Image alt text

Every `<img>` needs an `alt` attribute. Use empty alt (`alt=""`) for decorative images; use meaningful alt text for informative images.

```jsx
// Decorative: icon next to text that already conveys the meaning
<img src="/icons/download.svg" alt="" aria-hidden="true" />
<span>Download report</span>

// Informative: the image carries meaning not available in surrounding text
<img
  src="/photos/sendai-framework.jpg"
  alt="Delegates at the Third UN World Conference adopting the Sendai Framework"
/>
```

Avoid alt text that starts with "Image of" or "Photo of" — screen readers already announce the element as an image.

### 9. Error identification

When validation fails, explain what went wrong, identify the field, and explain how to fix it. Use `aria-describedby` and `aria-invalid="true"` so assistive tech announces the error correctly.

```jsx
<label htmlFor="email">Email address</label>
<input
  id="email"
  type="email"
  aria-invalid={hasError}
  aria-describedby={hasError ? 'email-error' : undefined}
/>
{hasError && (
  <p id="email-error" className="mg-form__error" role="alert">
    Enter a valid email address, for example name@example.org
  </p>
)}
```

For forms with multiple errors, provide a summary at the top of the form that links to each invalid field. The `FormErrorSummary` component handles this pattern.

Follow the shared **validate-on-submit, clear-error-on-edit** baseline: validate fields on form submission rather than interrupting typing prematurely, and clear each field's error immediately when the user edits that field. See the [Form validation example](https://mangrove.undrr.org/?path=/docs/example-form-validation--docs) for the reference implementation.

### 10. Tables and filter controls

Avoid two recurring accessibility anti-patterns in data tables and filter toolbars:

- **No hover-only ellipsis truncation:** Never hide cell text behind `text-overflow: ellipsis` with a `title` attribute or hover-only tooltip as the only way to read the full value. Hover-only reveals exclude touch, keyboard and screen-magnifier users and fail WCAG 2.2 SC 1.4.13 (Content on Hover or Focus). Allow natural text wrapping (the default in [Table](https://mangrove.undrr.org/?path=/docs/components-table--docs)) or provide a keyboard-accessible disclosure or detail view.
- **Keep visible filter text in `aria-label` (WCAG 2.2 SC 2.5.3 Label in Name):** When adding extra context to a filter trigger's `aria-label`, never replace or drop the visible text shown on the button. Voice-control users activate controls by speaking the visible label, so keep the visible text inside `aria-label` (preferably at the start) or combine visible label and active filter value elements with `aria-labelledby`.

For charts, maps and table fallbacks, see [Data visualization guidance](DATA-VISUALIZATION.md).

## Testing methodology

Automated tests catch roughly 30-40% of accessibility issues. The rest require manual testing with a keyboard and screen reader.

### Automated testing with jest-axe

The `jest-axe` library is globally configured in `jest.setup.js`, so `toHaveNoViolations` is available in every test file without additional imports. You only need to import the `axe` function itself.

```jsx
import { render } from '@testing-library/react';
import { axe } from 'jest-axe';
import { MyComponent } from '../MyComponent';

it('has no accessibility violations', async () => {
  const { container } = render(<MyComponent title="Example" />);
  expect(await axe(container)).toHaveNoViolations();
});
```

Include at least one `axe` test for each component. Test multiple states when the component changes structure significantly (for example, expanded vs. collapsed, loading vs. loaded, error vs. valid).

### Storybook a11y panel

The `@storybook/addon-a11y` addon is installed and runs axe-core checks on every story. Open the "Accessibility" panel in Storybook's addon tabs to see violations, passes, and incomplete checks in real time as you develop. This gives you faster feedback than running the full test suite.

### Manual keyboard testing

Automated tools cannot detect whether focus order makes sense or whether a custom widget is actually operable. Test these keyboard interactions for every interactive component:

| Key | Expected behavior |
|-----|-------------------|
| Tab | Moves focus to the next interactive element in logical order |
| Shift+Tab | Moves focus to the previous interactive element |
| Enter / Space | Activates buttons and links |
| Escape | Closes modals, dropdowns, and popover overlays |
| Arrow keys | Navigates within composite widgets (tabs, menus, radio groups) |

### Screen reader testing

Test with at least one screen reader before shipping a new component.

- **macOS**: VoiceOver (built in). Press Cmd+F5 to toggle. Use VO+Right Arrow to step through content.
- **Windows**: NVDA (free, [download from nvaccess.org](https://www.nvaccess.org/download/)). Pair with Firefox or Chrome.

Verify that the screen reader announces: the element role, name/label, current state (expanded, selected, checked), and any live region updates.

### Multi-theme contrast checking

Mangrove ships five themes (UNDRR, PreventionWeb, IRP, MCR2030, DELTA Resilience), each with different color palettes. A color combination that passes AA contrast in one theme may fail in another. When you add or change colors:

1. Use the Storybook theme switcher toolbar to preview each theme.
2. Check foreground/background contrast with a tool such as the [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/).
3. Verify at least 4.5:1 for normal text, 3:1 for large text (18px+ or 14px+ bold), and 3:1 for UI components and graphical objects.

## Next steps

- [Review checklist](REVIEW-CHECKLIST.md) — pre-submission component checklist (12 accessibility items)
- [Best practices](https://mangrove.undrr.org/?path=/docs/getting-started-best-practices--docs) — architecture and styling patterns
- [Component standards](https://mangrove.undrr.org/?path=/docs/contributing-component-standards--docs) — accessibility requirements for component authors
- [Testing](https://mangrove.undrr.org/?path=/docs/contributing-build-a-component-testing--docs) — jest-axe and manual accessibility testing
