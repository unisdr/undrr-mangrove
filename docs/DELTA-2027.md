# Delta 2027 theme

Delta 2027 applies the DELTA design system to existing Mangrove components. It adds a separate theme alongside the existing Delta theme, which keeps its name, stylesheet and appearance.

The implementation is available for review in [draft PR #1523](https://github.com/unisdr/undrr-mangrove/pull/1523), for Mangrove 3. Design approval and validation in the Delta application are still pending.

## Which version is this based on?

[DELTA design v0.7.5](https://github.com/unisdr/delta-design/pull/4) is the merged reference. [DELTA application PR #908](https://github.com/PreventionWeb/delta/pull/908) synced it to the development branch. This preview also records [the proposed v0.7.6 map guidance](https://github.com/unisdr/delta-design/pull/6) at [commit b385b59](https://github.com/unisdr/delta-design/blob/b385b5901c322e295a8ccc1d88eeb214680b6831/docs/DESIGN.md). The proposal adds no colour values.

Mangrove stores DELTA’s component specifications and writing rules as source metadata. Selecting this theme leaves dialog dismissal, notification timing, form labels and tree selection under the control of the existing components and application. [Design review #1590](https://github.com/unisdr/undrr-mangrove/issues/1590) tracks which conventions to share.

## Try the theme

Start with the [local review guide](DELTA-2027-LOCAL-REVIEW.md) to compare both themes and use the buttons, fields and tabs.

In a package built from this branch, load `css/style-delta-2027.css` and add `mg-theme-delta-2027` to the body or a wrapper. For a page that switches between brands, load `css/style-all.css` instead. These paths describe the new build; earlier published packages do not contain the theme.

The repository Sass entry is `stories/assets/scss/style-delta-2027.scss`. The installed-package entry is `scss/assets/scss/style-delta-2027.scss`.

Use separate wrappers or frames for different brands. Nesting another brand inside Delta 2027 does not reset its component sizes and spacing. A popup added outside the themed wrapper also needs the theme class. The wrapper's class does not automatically reach a popup appended to the body.

## How the tokens reach components

A token gives a value a name, such as an action colour or a spacing size. Under the aligned shared contract ([specification](proposals/delta-token-exchange.md)), `tokens/delta-2027.tokens.json` uses the same top-level groups and paths (`primitive`, `semantic`, `typography`, `spacing.{2xs..3xl}`, `radius`, `shadow`, `motion`, `layout`, `accessibility`) as Mangrove's base and UNDRR sources, emitting clean `--mg-semantic-*`, `--mg-typography-*`, and `--mg-spacing-*` properties alongside legacy `--mg-color-*` adapters.

DTCG defines a shared format for token names, types and values. The Mangrove build combines the Delta source with inherited Mangrove values, then produces CSS and a complete JSON file for other tools. See [Design-token sources](DESIGN-TOKENS.md) for the format and build rules.

The source and exported files have similar names but different purposes:

| Location | Purpose |
| --- | --- |
| Repository: `tokens/delta-2027.tokens.json` | Editable source. It depends on inherited Mangrove values. |
| Build output: `dist/tokens/delta-2027.tokens.json` | Complete exchange file, including the values and references other tools need. |
| Built npm package: `tokens/delta-2027.tokens.json` | The same complete exchange file, ready for a consuming application or design tool. |

The original v0.7.2 handoff contains 111 typed values and one accessibility target (WCAG 2.2 AA), stored as metadata. The current reference preserves them and adds ten typed colours, including the green primitive and its success icon alias. The [mapping guide](DELTA-TOKEN-MAPPING.md) explains how to check for upstream changes.

The shared contract also supplies `semantic.action.selected`, `semantic.action.secondary`, `semantic.action.secondaryHover`, `semantic.background.disabled`, `semantic.background.toast` and `semantic.focus.ringInverse` across brands. The source records the upstream file’s SHA-256 separately from the generated values.

## Use the DELTA colours

The following properties are complete CSS colours in the Delta 2027 theme. They extend the shared contract for this brand. The two chart roles are also defined in every other Mangrove theme, using Mangrove's chart palette, so chart code written against them works under any theme. See [shared chart roles](DATA-VISUALIZATION.md#shared-chart-roles-for-multi-theme-applications).

| Role | CSS properties | When to use them |
| --- | --- | --- |
| Success on dark | `--mg-semantic-status-positive-on-dark` | Success icon on a dark Snackbar. Keep the existing positive text colour on light surfaces. |
| Categories | `--mg-semantic-chart-category-1` through `-3` | Distinct series in a fixed order. The third colour falls below 3:1 on white. Provide labels or an equivalent table. |
| Magnitude | `--mg-semantic-chart-magnitude-1` through `-5` | Ordered values, from light to dark. Show the ranges in a legend. |

For a map of figures by area, use the magnitude scale and show missing data separately with `--mg-semantic-background-inset` and a “No data” label. Keep zero in the measured scale. Give the map a place-specific name and offer a keyboard alternative to drawing or selecting areas. For both charts and maps, provide a summary, expose values on focus as well as hover and offer the same data in a table. Mangrove supplies colours and guidance. The application supplies the chart or map implementation.

## Edit values and override colours

Edit the repository source and run `yarn scss` to regenerate the token outputs and rebuild the styles. If only the exchange JSON and generated Sass are needed, run `yarn build:tokens` instead.

The two colour representations need different CSS. For example, within Delta 2027:

| Property | Example value | Read it in CSS |
| --- | --- | --- |
| `--mg-semantic-action-default` | `rgb(45 111 163)` | `color: var(--mg-semantic-action-default)` |
| `--mg-color-interactive` | `45 111 163` | `color: rgb(var(--mg-color-interactive))` |

The first property contains a complete CSS colour. The second keeps Mangrove's existing three-channel format. Do not wrap the complete colour in another `rgb()`.

The build calculates the channel value from the complete colour. Editing the source and rebuilding updates both outputs. Changing only the complete-colour property in the browser updates components that read it directly; it does not update the channel value already calculated by the build. Hover, pressed and disabled colours also have separate tokens. The local review's override control demonstrates this limited runtime change. Its [standalone token example](DELTA-2027-LOCAL-REVIEW.md#check-token-use-without-mangrove-components) separately shows temporary source edits, regenerated exports and an independent HTML consumer.

## Components covered and work still pending

Existing Mangrove components receive the warm page surface, new accent, Inter typography, compact controls, pill tabs, status dots, quieter cards and tables, and related dialog and notification surfaces. Their behaviour and public markup remain shared. Theme-specific rules live in `stories/assets/scss/_delta-2027-components.scss`; some sizes and spacing come from the handoff's component descriptions rather than individual tokens.

The handoff also describes components and variants Mangrove does not currently expose. A native Select keeps its native popup, so it does not demonstrate the handoff's checkmark-only custom menu. New text-button ghost and destructive variants need a separate component API decision. Existing toast placement at the top of the viewport and its lifecycle remain unchanged. The handoff's bottom-positioned toast still needs a separate placement decision.

## Searchable choices

Load `css/combo-box.css` alongside the theme for the optional [ComboBox](../stories/Components/Forms/ComboBox/ComboBox.mdx). The ten `--mg-control-*` colours resolve inside `.mg-theme-delta-2027` from the [shared semantic roles](DELTA-TOKEN-MAPPING.md). Override a semantic colour on that theme boundary or a control role on a closer wrapper. A popup needs the same inheritance path. When the theme is on a wrapper, pass an element inside it as `popoverContainer`, as in the [package example](../examples/react-aria-consumer/README.md).

ComboBox keeps its shared focus treatment, selected fill and disabled state. The earlier checkmark-only experiment remains separate. Native Select keeps its platform popup.

## Accessibility and fonts

Field placeholders use the readable secondary text colour. The handoff's pale placeholder colour remains available for decorative or disabled use. Normal status labels use the supplied 8px dot with visible text; forced-colours mode retains Mangrove's distinguishing status shapes. Fields use inset focus with a system-colour outline in forced-colours mode.

Inter and IBM Plex Mono are self-hosted under `fonts/delta-2027/` in the built npm package, next to `css/`. Keep the OFL licences with the font files when redistributing them. The repository source folder, `stories/assets/fonts/delta-2027/`, contains the licences, original download URLs and checksums.

Sass consumers with another asset layout can configure `$font-path-delta-2027`. Its default, `../fonts/delta-2027`, is relative to the compiled stylesheet. If text falls back to a system font, check the browser's network panel for missing font files. Arabic text continues to use Mangrove's Noto families; English content inside an Arabic section returns to Inter.

The [local review guide](DELTA-2027-LOCAL-REVIEW.md#recorded-review) records the visual and automated checks and their limits. Those checks do not establish Figma approval, complete accessibility conformance or compatibility with the consuming Delta application.
