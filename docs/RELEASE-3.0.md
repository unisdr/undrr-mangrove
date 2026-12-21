# Mangrove 3.0 upgrade notes

> **Draft.** Mangrove 3.0 is still being assembled on the `release/3.0` branch, and its scope is tracked in [#1379](https://github.com/unisdr/undrr-mangrove/issues/1379). Each breaking change adds its consumer migration note here when it merges, so this file grows into the final upgrade guide. Until then, the **Unreleased** section of the [changelog](../CHANGELOG.md) is the complete list of 3.0 changes.

## Upgrade checklist

Work through these in order. Each step says when it applies; skip the ones that don't.

1. **Swap sequential chart colour stops.** Applies if your code reads `--mg-dataviz-sequential-blue-*` or `--mg-dataviz-sequential-magenta-*` by stop number. See [Sequential chart colours run light to dark](#sequential-chart-colours-run-light-to-dark).
2. **Move required-field labels to the "(required)" text marker.** Applies to every site with forms. React fields change on their own; Drupal, Webform and hand-written labels keep the deprecated asterisk until you migrate. See [Required fields say "(required)"](#required-fields-say-required).
3. **Update visual baselines for form help text.** Applies if you have visual tests over forms or override `.mg-form-help`. See [Form help text is darker](#form-help-text-is-darker).

## Breaking changes

### Sequential chart colours run light to dark

**What changed.** The five-stop sequential ramps are reversed. `--mg-dataviz-sequential-blue-1` and `--mg-dataviz-sequential-magenta-1` are now the lightest stop, and `-5` the darkest. In 2.x, `-1` was the darkest. The colours themselves are unchanged. ([#1597](https://github.com/unisdr/undrr-mangrove/pull/1597))

**Why.** Every other ordered scale runs light to dark: Mangrove's map ramp (`--mg-dataviz-sequential-map-50` to `-900`), DELTA's `chart-magnitude-1` to `-5`, and common charting palettes. The 2.x order was copied from the DELTA application's chart code, which lists colours darkest first.

**Who is affected.** No Mangrove component reads these tokens. Your code is affected if it maps values to them by number, for example a heatmap or choropleth that sets low values to `-1`. Stop 3 is the middle of the ramp and does not move.

**What to do.** Swap the stop numbers you use: `-1` ↔ `-5` and `-2` ↔ `-4`.

| 2.x token | 3.0 token with the same colour |
| --- | --- |
| `--mg-dataviz-sequential-blue-1` | `--mg-dataviz-sequential-blue-5` |
| `--mg-dataviz-sequential-blue-2` | `--mg-dataviz-sequential-blue-4` |
| `--mg-dataviz-sequential-blue-3` | `--mg-dataviz-sequential-blue-3` |
| `--mg-dataviz-sequential-blue-4` | `--mg-dataviz-sequential-blue-2` |
| `--mg-dataviz-sequential-blue-5` | `--mg-dataviz-sequential-blue-1` |

The magenta ramp changes the same way. If your code reverses the ramp to get light-to-dark order, remove the reversal. Also reverse any hard-coded fallback colours that you keep in 2.x order beside the tokens. Otherwise the order changes depending on whether Mangrove's CSS has loaded.

**How to check.** Render a chart with known low and high values. Low values should be light and high values dark, and the legend should run the same way.

### Required fields say "(required)"

**What changed.** Required form fields now show the word "(required)" in their label, in the page language, instead of a red asterisk.

- TextInput, Textarea, Select, ComboBox, a single Checkbox and FormAction (for a required control) render `<span class="mg-form-label__required" aria-hidden="true">(required)</span>`. They no longer add `mg-form-label--required` or `mg-combobox__label--required`.
- Fields can opt in to "(optional)" with the `optional` prop.
- FormGroup can mark its legend.
- A form where every field is required shows one "All fields are required." note instead of any markers: add `mg-form--all-required` to the form and a `mg-form__note` paragraph.
- The class-only asterisk still works through 3.x, but it is deprecated.

([#1590](https://github.com/unisdr/undrr-mangrove/issues/1590))

**Why.** The asterisk had no legend, couldn't be translated, relied on red and was missed by people who skip between fields. A word explains itself in every language and in forced colours. Marking only the minority keeps forms quiet.

**Who is affected.**

- React apps that use these fields: the labels change with no code change. Visual tests will differ, as will any CSS or scripts that target the old classes on React-rendered labels. A test that finds a required field with `getByLabelText('Full name')` no longer matches, because the label text now includes the marker. Use `getByRole('textbox', { name: 'Full name' })`, which leaves the hidden marker out.
- Drupal and Webform sites and hand-written HTML: nothing breaks, because labels with only `.mg-form-label--required` still show the asterisk. Move to the text marker before the asterisk is removed in a later major release.

**What to do.**

1. **Decide each form's marker.**
   - A few required fields: mark them "(required)".
   - Mostly required fields: mark the optional ones "(optional)".
   - Every field required: use the note and no markers.
   - Never mix "(required)" and "(optional)". Keep native `required` on every required control.
2. **React.**
   - Pass `uiLang` (for example `uiLang="fr"`) so the marker matches your form's language. ComboBox follows its React Aria locale.
   - Use `optional` for the "(optional)" case.
   - For a single consent checkbox, use Checkbox's `required`. For a group, use FormGroup's `required`.
   - For an all-required form, add `className="mg-form--all-required"` to the form and render `<p className="mg-form__note">{getFormFieldLabels(uiLang).allRequired}</p>` before the first field.
3. **Hand-written HTML.**
   - Add the span to the label and remove `mg-form-label--required`.
   - Keep `aria-hidden="true"` only when the control has `required` or `aria-required="true"`. Leave it off for script-only validation and for fieldset legends. Never put it on "(optional)".
   - For an all-required form, add the class and the note.
4. **Drupal.**
   - Override `form-element-label.html.twig` and `fieldset.html.twig` with the snippets in [Required and optional fields](FORM-REQUIRED-FIELDS.md). The label template prints the marker, with `aria-hidden`, from core's `required` variable, which mirrors `#required`. The legend marker stays audible.
   - Translate `(required)`, `(optional)` and `All fields are required.`, with the context `Mangrove form field marker`, in Drupal's interface translation. Use the values from Mangrove's catalogue table.
   - For all-required forms, add the class and the note in a `hook_form_alter`. In Webform, add the class in the form settings and the note as a processed text element.
   - Remove the `form-required` class, or its base-theme asterisk, and any Webform "\* Indicates required field" legend.
   - Check fields that use `#states` or custom validation by hand.

**How to check.**

- Each required field shows "(required)" once, in the page language, with no asterisk. Or, on an all-required form, the note shows once and no field has a marker.
- A screen reader says "required" once per required field, not twice and not never.
- Required radio and checkbox groups say "(required)" in the legend. On an all-required form it is hidden from view but still announced.
- In Windows high contrast mode the marker is still visible.
- In Arabic, the parentheses face the right way.

## Visible changes

### Form help text is darker

**What changed.** Form help text (`.mg-form-help`) and the "(required)" and "(optional)" markers use `neutral-600` (`#4d4d4d`) instead of `neutral-500` (`#666666`). ([#1605](https://github.com/unisdr/undrr-mangrove/pull/1605))

**Why.** The lighter grey passed WCAG 2 but was under Mangrove's perceptual body-text threshold on every tinted surface a form sits on: the FormGroup tint, a blue-50 section and the soft CTA washes. The darker grey passes both measures on all of them, in every theme.

**Who is affected.** Help text already shows in 2.x forms, so this is a visible change on existing pages, with no markup change. It shows wherever `.mg-form-help` renders: TextInput, Textarea, Select, Checkbox (the switch pending note), FormAction, FormGroup contents, the QuizQuestion no-JavaScript note and the SyndicationSearchWidget export panel. ComboBox already used this grey. Placeholder text is unchanged.

**What to do.** Nothing, unless you override `.mg-form-help`'s colour or have visual tests that cover help text. Update those baselines. If you set a lighter help-text colour yourself, check it on tinted surfaces.

**How to check.** Help text under a field is a slightly darker grey than before and still lighter than the label.
