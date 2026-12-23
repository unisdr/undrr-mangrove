# Migrate the Delta v0.7.2 PoC

1. Use `tokens/delta-2027.tokens.json` from the assembled Mangrove 3 package. To run against a checkout, run `yarn build:tokens` and load `dist/tokens/delta-2027.tokens.json`. This export includes the shared role paths and resolves its references within the file.
2. Update the PoC’s token loader and styles using the rename table below. The [token reference](shared-token-specification.md) gives the meanings and current values. Earlier standalone review files for [Delta 2027](https://github.com/unisdr/undrr-mangrove/blob/99e641c22d4ed92f52d2f246f43097246c5999c5/docs/proposals/delta-shared-contract.dtcg.tokens.json) and [Mangrove](https://github.com/unisdr/undrr-mangrove/blob/99e641c22d4ed92f52d2f246f43097246c5999c5/docs/proposals/mangrove-shared-contract.dtcg.tokens.json) remain available for reproducing the original handoff.
3. Verify that controls in the PoC use the expected values and states, including keyboard focus, readable placeholders and disabled fields. The repository checks the generated Delta export against all 111 typed values in the [normalised v0.7.2 fixture](delta-v0.7.2.dtcg.tokens.json).

## Renamed and added tokens

| Category           | Original v0.7.2 path                           | New shared contract path                                      | Notes                                                                                                                                                                        |
| ------------------ | ---------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surface ramp       | `primitive.warm.{50,100,200,300,400,700,1000}` | `primitive.surface.{50,100,200,300,400,700,1000}`             | Hue-neutral name so cool UNDRR brands fit cleanly                                                                                                                            |
| Brand primary      | `primitive.accent.{100..1100}`                 | `primitive.brand.primary.{100..1100}`                         | Grouped under `brand` to make room for secondary brand colours                                                                                                               |
| Brand secondary    | _(none)_                                       | `primitive.brand.secondary.{600,700}`                         | Set to UNDRR teal (`#007B7A` / `#006968`) in Delta 2027                                                                                                                      |
| Neutral ramp       | `primitive.neutral.{100..1100}`                | `primitive.neutral.{50,100..1100}`                            | Step `50` (`#F0F3F6`) added for cross-brand parity                                                                                                                           |
| Disabled ink       | `semantic.text.placeholder`                    | `semantic.text.disabled`                                      | **Important:** keep `#9BA3B8` for disabled/decorative text only; style actual `<input>` placeholders with `semantic.text.secondary` (`#5E5D59`) so placeholders pass WCAG AA |
| Disabled fill      | _(shared `semantic.background.inset`)_         | `semantic.background.disabled`                                | Decoupled from row hover (`inset`); set to `{primitive.surface.100}`                                                                                                         |
| Toast surface      | _(prose spec: `primitive.neutral.900`)_        | `semantic.background.toast`                                   | Promoted to a formal semantic token                                                                                                                                          |
| Selected row tint  | _(prose spec: `primitive.accent.100`)_         | `semantic.action.selected`                                    | Promoted to `{primitive.brand.primary.100}`                                                                                                                                  |
| Secondary action   | _(none)_                                       | `semantic.action.secondary`, `semantic.action.secondaryHover` | Backed by `primitive.brand.secondary.{600,700}`                                                                                                                              |
| Inverse focus ring | _(none)_                                       | `semantic.focus.ringInverse`                                  | White focus ring (`{semantic.text.inverse}`) for dark surfaces                                                                                                               |
| Type scale         | `typography.scale.11`                          | `typography.size.caption`                                     | `11px` in Delta (`11.25px` in UNDRR)                                                                                                                                         |
| Type scale         | `typography.scale.12`                          | `typography.size.label`                                       | `12px` in Delta (`12.5px` in UNDRR)                                                                                                                                          |
| Type scale         | `typography.scale.14`                          | `typography.size.body`                                        | `14px` in Delta (`16px` in UNDRR)                                                                                                                                            |
| Type scale         | _(prose role: `section-title`, 16px)_          | `typography.size.subheading`                                  | Promoted to formal token: `16px` in Delta (`18px` in UNDRR)                                                                                                                  |
| Type scale         | `typography.scale.20`                          | `typography.size.title`                                       | `20px` in Delta (`23px` in UNDRR)                                                                                                                                            |
| Type scale         | `typography.scale.24`                          | `typography.size.kpi`                                         | `24px` in Delta (`32px` in UNDRR)                                                                                                                                            |
| Type scale         | `typography.scale.30`                          | `typography.size.display`                                     | `30px` in Delta (`40px` in UNDRR)                                                                                                                                            |
| Font weight        | `typography.weight.{regular,medium,semibold}`  | `typography.weight.{regular,medium,semibold,bold}`            | `bold` (`700`) added to shared scale                                                                                                                                         |
| Spacing            | `spacing.{1,2,3,4,6,8,12,16}`                  | `spacing.{2xs,xs,sm,md,lg,xl,2xl,3xl}`                        | `4, 8, 12, 16, 24, 32, 48, 64px` in Delta                                                                                                                                    |

**Everything else kept its exact v0.7.2 path:**
`semantic.background.{default,surface,inset,overlay}`, `semantic.border.{default,subtle,strong,control}`, `semantic.text.{primary,secondary,inverse}`, `semantic.action.{default,hover,active,disabled}`, `semantic.status.*`, `semantic.focus.ring`, `typography.font.{sans,mono}`, `typography.lineHeight.{tight,normal}`, `radius.{sm,md,lg,xl,full}`, `shadow.{sm,md,lg}`, `motion.duration.{fast,normal,slow}`, `motion.easing.{default,in,out}`, `layout.maxWidth`, and `accessibility.targetMin`.

---

## Update CSS that reads the old names

If your PoC generates CSS custom properties (`--*`) or reads the JSON tokens in JS/TS:

```css
/* Before (v0.7.2 paths) */
.delta-field {
  font-size: var(--typography-scale-14);
  padding: 0 var(--spacing-3);
  border: 1px solid var(--semantic-border-control);
}
.delta-field::placeholder {
  color: var(--semantic-text-placeholder); /* failed WCAG AA at 2.52:1 */
}
.delta-field:disabled {
  background: var(--semantic-background-inset);
  color: var(--semantic-text-placeholder);
}

/* After (shared contract — same names used in Mangrove's .mg-theme-delta-2027) */
.delta-field {
  font-size: var(--mg-typography-size-body);
  padding: 0 var(--mg-spacing-sm);
  border: 1px solid var(--mg-semantic-border-control);
}
.delta-field::placeholder {
  color: var(--mg-semantic-text-secondary);
}
.delta-field:disabled {
  background: var(--mg-semantic-background-disabled);
  color: var(--mg-semantic-text-disabled);
}
```
