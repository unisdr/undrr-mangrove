# Delta 2027 token mapping

Mapping between the [DELTA design reference](DELTA-2027.md#which-version-is-this-based-on), Mangrove's existing CSS custom-property adapters, and the shared DTCG 2025.10 semantic contract tracked by [#1495](https://github.com/unisdr/undrr-mangrove/issues/1495).

For the full side-by-side Mangrove vs. Delta DTCG specification and Anders's v0.7.2 migration table, see the [shared token reference](proposals/shared-token-specification.md) and [v0.7.2 migration guide](proposals/delta-poc-migration-guide.md).

## Shared Contract Groups

Both [`tokens/mangrove.tokens.json`](../tokens/mangrove.tokens.json) (+ [`tokens/undrr.tokens.json`](../tokens/undrr.tokens.json)) and [`tokens/delta-2027.tokens.json`](../tokens/delta-2027.tokens.json) author the same top-level contract:

- `primitive`: `neutral`, `surface` (was `warm`), `brand.primary` (was `accent`), `brand.secondary`, `green`, `amber`, `red`
- `semantic`: `background` (`default`, `surface`, `inset`, `disabled`, `overlay`, `toast`), `border` (`default`, `subtle`, `strong`, `control`), `text` (`primary`, `secondary`, `disabled`, `inverse`), `action` (`default`, `hover`, `active`, `disabled`, `selected`, `secondary`, `secondaryHover`), `status` (`positive`, `warning`, `critical`, `informational`), `focus` (`ring`, `ringInverse`)
- `typography`: `font.{sans,mono}`, `size.{caption,label,body,subheading,title,kpi,display}`, `weight`, `lineHeight`
- `spacing`: `2xs`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl`
- `radius.{sm,md,lg,xl,full}`, `shadow.{sm,md,lg}`, `motion.{duration,easing}`, `layout.maxWidth`, `accessibility.targetMin`

In `mangrove.tokens.json` and `undrr.tokens.json`, these shared groups are marked `private: true` for CSS emission so the five existing brand CSS bundles remain 100% byte-identical while [`scripts/build-tokens.cjs`](../scripts/build-tokens.cjs) exports the full shared contract to `dist/tokens/*.tokens.json`. In `delta-2027.tokens.json`, they emit directly as `--mg-semantic-*`, `--mg-typography-*`, `--mg-spacing-*`, `--mg-radius-*`, `--mg-shadow-*`, `--mg-motion-*`, `--mg-layout-max-width`, and `--mg-accessibility-target-min`.

## DELTA additions and upstream checks

The [v0.7.5 application sync](https://github.com/PreventionWeb/delta/pull/908) adds `primitive.green.300`, `semantic.status.positive.onDark`, three `semantic.chart.category-*` roles and five `semantic.chart.magnitude-*` roles relative to v0.7.2. The [v0.7.6 proposal](https://github.com/unisdr/delta-design/pull/6) reuses the scale for maps. Only the nine semantic additions emit CSS. See [usage and accessibility guidance](DELTA-2027.md#use-the-delta-colours).

To compare a candidate with the pinned handoff, run the following from the repository root with GitHub CLI access to DELTA design. Set `ref=main` to check the merged source. While the proposal is open, a difference from main is expected.

```sh
ref=b385b5901c322e295a8ccc1d88eeb214680b6831
mkdir -p .cache
gh api -H 'Accept: application/vnd.github.raw+json' \
  "repos/unisdr/delta-design/contents/docs/tokens.json?ref=$ref" > .cache/delta-candidate.json &&
node scripts/check-delta-handoff.mjs .cache/delta-candidate.json
```

A mismatch signals a review, including when only metadata changes. Compare the candidate with the pinned revision in `handoff.source`. Check the accompanying DESIGN.md and the application’s [read-only copy](https://github.com/PreventionWeb/delta/tree/dev/_docs/design) before updating the source, checksum and tests together. Run `yarn build:tokens` and `yarn jest dtcg-source --runInBand`. Track behaviour decisions in [#1590](https://github.com/unisdr/undrr-mangrove/issues/1590).

## Mapping to Legacy Mangrove CSS Roles

Existing Mangrove components still read legacy `--mg-color-*`, `--mg-surface-*`, `--mg-form-input-*`, and `--mg-font-size-*` custom properties. `delta-2027.tokens.json` bridges the shared semantic contract to those existing adapter tokens:

| Shared semantic token | Delta 2027 CSS property | Legacy Mangrove adapter target(s) |
| --- | --- | --- |
| `semantic.background.surface` | `--mg-semantic-background-surface` | `--mg-surface-raised`, `--mg-card-background`, `--mg-form-input-background`, `--mg-control-surface`, `--mg-control-surface-focus` |
| `semantic.background.overlay` | `--mg-semantic-background-overlay` | `--mg-color-modal-scrim` |
| `semantic.background.inset` | `--mg-semantic-background-inset` | `--mg-color-button-secondary-background--hover`, `--mg-color-tag-accent`, `--mg-control-option-hover` |
| `semantic.background.disabled` | `--mg-semantic-background-disabled` | Disabled inputs and checkboxes in `_delta-2027-components.scss` |
| `semantic.border.control` | `--mg-semantic-border-control` | `--mg-form-input-border-color`, `--mg-control-border` |
| `semantic.text.primary` | `--mg-semantic-text-primary` | `--mg-color-text`, `--mg-color-button-outline-secondary`, `--mg-control-text` |
| `semantic.text.secondary` | `--mg-semantic-text-secondary` | `--mg-color-secondary`, `--mg-empty-state-text-color`, `--mg-control-secondary-text` for readable `<input>` placeholders |
| `semantic.text.disabled` | `--mg-semantic-text-disabled` | Disabled/decorative ink only (renamed from v0.7.2 `semantic.text.placeholder`) |
| `semantic.text.inverse` | `--mg-semantic-text-inverse` | `--mg-color-button`, `--mg-color-text-button`, `--mg-color-hero-title` |
| `semantic.action.default` | `--mg-semantic-action-default` | `--mg-color-interactive`, `--mg-border-color-button`, `--mg-notice-action-secondary`, `--mg-control-accent` |
| `semantic.action.selected` | `--mg-semantic-action-selected` | `--mg-control-option-selected` |
| `semantic.action.hover` | `--mg-semantic-action-hover` | `--mg-color-interactive-active`, `--mg-color-button-background--hover` |
| `semantic.status.critical.text` | `--mg-semantic-status-critical-text` | Notice negative tone, `--mg-control-error` |
| `semantic.focus.ring` | `--mg-semantic-focus-ring` | `--mg-color-focus-ring`, `--mg-color-form-focus`, `--mg-control-border-focus` |
| `typography.size.{caption..display}` | `--mg-typography-size-*` | `--mg-font-size-button`, `--mg-font-size-form-input`, `--mg-font-size-tab` |
| `spacing.{2xs..3xl}` | `--mg-spacing-*` | `--mg-card-padding`, `--mg-padding-button`, `--mg-form-input-padding` |

## Component Work Beyond Aliasing

The Delta 2027 theme rules in [`stories/assets/scss/_delta-2027-components.scss`](../stories/assets/scss/_delta-2027-components.scss) also handle behaviour and geometry differences that token values alone cannot express:

- The optional ComboBox keeps its shared selected fill. The separate [checkmark experiment](https://github.com/unisdr/undrr-mangrove/blob/khawkins98/delta-2027-combobox-proof/docs/DELTA-2027-COMBOBOX-PROOF.md) remains outside this theme.
- Native fields use Delta's 1px inset focus treatment rather than an offset ring, and explicit disabled surface/text tokens rather than whole-control opacity.
- Legacy `--mg-color-*` three-channel adapters (`45 111 163`) are computed from `{semantic.*}` at build time so components using `rgb(var(--mg-color-interactive) / <alpha>)` continue working seamlessly alongside direct `--mg-semantic-*` consumers.
