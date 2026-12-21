# Required and optional fields

From Mangrove 3.0, a required field shows the word **(required)** in its label,
as real text in the page language. This replaces the red asterisk, which had no
legend, could not be translated and was hard to see in forced colours. Fields
can opt in to **(optional)** instead, on forms where most fields are required,
and a form where every field is required shows one note at the top instead of
any markers.

The class-only asterisk (`.mg-form-label--required`) still works through 3.x as
a deprecated fallback, so a site that updates Mangrove's CSS without changing
its templates still shows a required cue. It will be removed in a later major
release. The decision and evidence are in
[#1590, section 3](https://github.com/unisdr/undrr-mangrove/issues/1590).

## Rules for form authors

- **Mark the minority.** Count the required fields, then:

  | The form has | Show |
  | --- | --- |
  | A few required fields | "(required)" on each required field |
  | Mostly required fields | "(optional)" on each optional field |
  | Only required fields | One note at the top, "All fields are required.", and no field markers |

- **Never mix (required) and (optional) on one form.** Pick one marker for the
  whole form.
- **Keep native `required` on every required control,** whichever marker you
  show. Screen readers announce it on each field, so people who jump between
  fields or miss the note still hear it.
- **Keep help text visible when an error shows.** The error message explains
  what went wrong; the help text still explains what to enter. Mangrove's
  components render both and connect both to the control with
  `aria-describedby`. Hand-written forms must do the same.
- **Do not rely on colour or a symbol alone.** The marker is a word, so it
  survives forced colours, greyscale and screen magnifiers.

## Markup contract

The marker is a `span` inside the `label` (or `legend`), after the label text
and a space:

```html
<!-- Required: the input has native required, so the marker is aria-hidden -->
<div class="mg-form-field">
  <label class="mg-form-label" for="full-name">
    Full name <span class="mg-form-label__required" aria-hidden="true">(required)</span>
  </label>
  <input class="mg-form-input" type="text" id="full-name" name="full_name" required />
</div>

<!-- Optional: always audible, because HTML has no "optional" state -->
<div class="mg-form-field">
  <label class="mg-form-label" for="organization">
    Organization <span class="mg-form-label__optional">(optional)</span>
  </label>
  <input class="mg-form-input" type="text" id="organization" name="organization" />
</div>

<!-- A group: the legend's marker stays audible -->
<fieldset class="mg-form-group">
  <legend class="mg-form-group__legend">
    Preferred contact method <span class="mg-form-label__required">(required)</span>
  </legend>
  <div class="mg-form-check">
    <input class="mg-form-check__input mg-form-check__input--radio" type="radio"
      id="contact-email" name="contact_method" value="email" required />
    <label class="mg-form-check__label" for="contact-email">Email</label>
  </div>
  <!-- More radios, each with required -->
</fieldset>
```

### A form where every field is required

Put `mg-form--all-required` on the `form` (or on any element that wraps the
fields) and a note before the first field. The class hides every
`(required)` marker inside it from view, and the deprecated asterisk, so the
same field markup works in both kinds of form. Keep `required` on each control.

```html
<form class="mg-form--all-required" action="/contact" method="post">
  <p class="mg-form__note">All fields are required.</p>
  <div class="mg-form-field">
    <label class="mg-form-label" for="name">
      Full name <span class="mg-form-label__required" aria-hidden="true">(required)</span>
    </label>
    <input class="mg-form-input" type="text" id="name" name="name" required />
  </div>
  <!-- More fields, each with required -->
</form>
```

Render the note in the page language. A marker with `aria-hidden="true"` is
removed. A marker without it, such as a legend's, is the only programmatic cue
for its group or field, so the class hides it from view but screen readers
still read it. Do not use the class on a form with any optional field: the
note would be wrong, and an `(optional)` marker still shows.

Do not add `.mg-form-label--required` to a label that has the text marker. In
browsers that support `:has()` Mangrove hides the asterisk on such a label, but
older browsers would show both.

### When to hide (required) from screen readers

Screen readers already say "required" for a control with native `required` or
`aria-required="true"`. If the label also says "(required)", people hear it
twice. Hide the marker only when the control itself carries that state:

| The control has | Marker | `aria-hidden="true"` on the marker |
| --- | --- | --- |
| Native `required` | (required) | Yes |
| `aria-required="true"` (for example on a custom widget) | (required) | Yes |
| Neither, because the server or a script checks the value | (required) | **No**: the marker is the only cue |
| A `legend` on a `fieldset` | (required) | **No**: a fieldset has no required state |
| Any | (optional) | **Never** |

`novalidate` on the form does not change this. It turns off the browser's
validation messages, but the control still reports its required state.

If you hide the marker, the control must carry the state. A form that uses
server-side or script validation without `required` must leave the marker
audible. The React components enforce this pairing for you.

## React

TextInput, Textarea, Select, ComboBox, Checkbox, FormGroup and FormAction
share these props:

| Prop | Effect |
| --- | --- |
| `required` | Fields and Checkbox: sets native `required` and shows `(required)` hidden from screen readers. FormAction has no `required` prop: it reads `required` or `aria-required="true"` from its control and shows the marker, hidden when the control is a native element or has `aria-required="true"`. TextInput, Textarea, Select and Checkbox show the same marker for `aria-required="true"`. FormGroup: shows an audible `(required)` in the legend. |
| `optional` | Shows an audible `(optional)`. Ignored when `required` is set. |
| `uiLang` | Language of the marker text, such as `fr` or `fr-CA`. ComboBox defaults to its React Aria locale. |
| `labels` | Overrides, such as `{ required: '(mandatory)' }`. |

```jsx
<TextInput label="Nom complet" required uiLang="fr" />
<Select label="Région" options={regions} optional uiLang="fr" />
```

`uiLang` is separate from `lang`. On TextInput, Textarea and Select, `lang`
still goes to the control and describes the language of its content, for
example an English form with a field for a name in Arabic. Each field's
published module also exports `getFormFieldLabels(lang, overrides)` and
`DEFAULT_FORM_FIELD_LABELS`.

The marker is part of the label's text, so a test that finds a required field
with `getByLabelText('Full name')` no longer matches it. Find it by its
accessible name, which leaves out the hidden marker:
`getByRole('textbox', { name: 'Full name' })`.

Use Checkbox's `required` for a single checkbox that must be checked, such as
agreeing to terms. For a group of radios or checkboxes, set `required` on
FormGroup for the visible cue instead. Radio's `required` sets native
`required` only and shows no marker, because each radio is one option; set it
on every radio in a group when the browser should insist on a choice.

For a form where every field is required, add the class and the note yourself
and keep `required` on each field:

```jsx
const { allRequired } = getFormFieldLabels('fr');

<form className="mg-form--all-required" noValidate onSubmit={submit}>
  <p className="mg-form__note">{allRequired}</p>
  <TextInput label="Nom complet" required />
  <Select label="Région" options={regions} required />
</form>
```

## Translations

The canonical strings live in `stories/Components/Forms/_labels.js`. Copy them
when translating the marker anywhere else, including Drupal.

| Language | Required | Optional | All required |
| --- | --- | --- | --- |
| English (`en`) | (required) | (optional) | All fields are required. |
| Arabic (`ar`) | (مطلوب) | (اختياري) | جميع الحقول مطلوبة. |
| Spanish (`es`) | (obligatorio) | (opcional) | Todos los campos son obligatorios. |
| French (`fr`) | (obligatoire) | (facultatif) | Tous les champs sont obligatoires. |
| Japanese (`ja`) | （必須） | （任意） | すべての項目が必須です。 |
| Russian (`ru`) | (обязательно) | (необязательно) | Все поля обязательны для заполнения. |
| Chinese (`zh`) | （必填） | （选填） | 所有字段均为必填项。 |

The non-English strings are drafts that need native-speaker review. Translators
own the punctuation for their script: Chinese and Japanese use full-width
parentheses. In Arabic, ordinary parentheses are mirrored by the browser's
bidirectional text handling, so they display correctly in right-to-left text.

## Upgrading server-rendered forms

This section is for Drupal, Webform and hand-written HTML that uses Mangrove's
CSS from the CDN. React components need no changes.

### What keeps working without changes

A label with only `.mg-form-label--required` still shows the red asterisk, with
an empty text alternative so screen readers do not say "star". Nothing breaks
when you update the CSS. Plan to move to the text marker during 3.x.

### Hand-written HTML

Before:

```html
<label class="mg-form-label mg-form-label--required" for="email">Email address</label>
<input class="mg-form-input" type="email" id="email" name="email" required />
```

After:

```html
<label class="mg-form-label" for="email">
  Email address <span class="mg-form-label__required" aria-hidden="true">(required)</span>
</label>
<input class="mg-form-input" type="email" id="email" name="email" required />
```

Render the marker text on the server in the page language. CSS cannot
translate it, and adding it with JavaScript would make the label change after
the page loads.

### Drupal

Drupal core gives the label template a `required` variable, set from the form
element's `#required`. For the same `#required`, core also adds `required` and
`aria-required="true"` to the control. Because both come from one setting, the
template can add `aria-hidden="true"` when it prints the marker for an ordinary
input, select or textarea. Composite elements are the exception: check that the
control the label points to really carries `required`, as described under
"Keep `aria-hidden` paired with `required`" below.

**These snippets are written from Drupal core's documented template variables
and have not been tested on a Drupal site yet. Check them on a real site before
you rely on them.**

#### Labels: `form-element-label.html.twig`

Copy this into your theme's `templates/form/` folder. It keeps core's
`js-form-required` class, which Drupal's JavaScript uses, and drops
`form-required`, which some base themes use to draw their own asterisk.

```twig
{#
/**
 * @file
 * Form element label, with Mangrove's visible required marker.
 *
 * Available variables (Drupal core):
 * - title: The label's text.
 * - title_display: Elements title_display setting.
 * - required: An indicator for whether the associated form element is required.
 * - attributes: A list of HTML attributes for the label.
 */
#}
{%
  set classes = [
    'mg-form-label',
    title_display == 'after' ? 'option',
    title_display == 'invisible' ? 'visually-hidden',
    required ? 'js-form-required',
  ]
%}
{% if title is not empty or required -%}
  <label{{ attributes.addClass(classes) }}>
    {{- title -}}
    {%- if required %} <span class="mg-form-label__required" aria-hidden="true">{{ '(required)'|t({}, {'context': 'Mangrove form field marker'}) }}</span>{% endif -%}
  </label>
{%- endif %}
```

Labels for single checkboxes and radios (`title_display == 'after'`) go through
the same template. Check that the `mg-form-label` class suits them in your
theme, or add it only when `title_display` is not `after`.

#### Groups: `fieldset.html.twig`

Radios, checkboxes and other grouped elements use a fieldset. Copy core's
template and change only the legend. Leave this marker audible: a fieldset has
no required state.

```twig
{%
  set legend_span_classes = [
    'fieldset-legend',
    required ? 'js-form-required',
  ]
%}
<legend{{ legend.attributes.addClass('mg-form-group__legend') }}>
  <span{{ legend_span.attributes.addClass(legend_span_classes) }}>
    {{- legend.title -}}
    {%- if required %} <span class="mg-form-label__required">{{ '(required)'|t({}, {'context': 'Mangrove form field marker'}) }}</span>{% endif -%}
  </span>
</legend>
```

#### Translation source

The marker comes from Drupal's interface translation (`t()`), not from
Mangrove's JavaScript catalogue. Use the English source strings `(required)`,
`(optional)` and `All fields are required.` with the context
`Mangrove form field marker`. Enter the
translations from the table above in Drupal's interface translation screen, or
import them in a `.po` file. When Mangrove's catalogue changes, update Drupal to
match.

#### Webform

Webform elements are rendered with core's `form_element_label` and `fieldset`
templates by default, so the overrides above also cover most webforms. Turn on
Twig debugging to confirm which template each element uses: some composite and
custom elements have their own templates. If a webform shows a legend such as
"\* Indicates required field", turn it off or reword it, because the asterisk
is gone.

#### A form where every field is required

Add the class and the note in a form alter hook. The label templates stay the
same: the class hides their markers. A theme's `.theme` file can implement the
hook; list the form IDs this applies to.

```php
use Drupal\Core\Form\FormStateInterface;

/**
 * Implements hook_form_alter().
 */
function mytheme_form_alter(array &$form, FormStateInterface $form_state, $form_id) {
  $all_required = ['contact_message_feedback_form'];
  if (in_array($form_id, $all_required, TRUE)) {
    $form['#attributes']['class'][] = 'mg-form--all-required';
    $form['mg_all_required_note'] = [
      '#type' => 'html_tag',
      '#tag' => 'p',
      '#value' => t('All fields are required.', [], ['context' => 'Mangrove form field marker']),
      '#attributes' => ['class' => ['mg-form__note']],
      '#weight' => -100,
    ];
  }
}
```

In Webform, add `mg-form--all-required` to the form's CSS classes in the
webform's form settings, and put the note in a processed text element at the
top of the form. Check both on your Webform version: setting names move
between releases. Every element must still have **Required** ticked, so the
controls carry `required`.

#### Keep `aria-hidden` paired with `required`

- Print `aria-hidden="true"` only from the `required` variable. It mirrors
  `#required`, which also puts `required` and `aria-required` on the control.
- A field validated by custom code without `#required` gets no marker from
  these templates. If you add one, leave it audible.
- Composite and enhanced elements, such as date and time pairs, file uploads,
  text formats with an editor and `password_confirm`, can label a control that
  does not itself carry `required`. Inspect the rendered control. If it has
  neither `required` nor `aria-required="true"`, drop `aria-hidden` for that
  element, for example in a template suggestion.
- `#states` can make a field required in the browser. Drupal's JavaScript then
  updates the control's attributes and the label's classes, but not the marker
  text. Check these fields by hand and decide case by case.

#### Check your Drupal forms

- Each required field shows "(required)" in the page language, once, and no
  asterisk.
- A screen reader announces the label and "required" once, not "required,
  required".
- Required radio and checkbox groups say "(required)" in the legend.
- A form where every field is required shows the note once and no field
  markers, and a screen reader still says "required" on each field.
- Forms with `#states` and custom validation behave as you expect.

### Why there is no JavaScript fallback

A script could add the marker to labels on sites that cannot change their
templates. Mangrove does not ship one, because:

- it cannot know the page's translation of "(required)" without its own
  catalogue lookup, and it would duplicate Drupal's translation;
- the label would change after the page loads, which shifts the layout and
  can change what a screen reader has already read;
- it would have to follow Drupal's AJAX form rebuilds and `#states` changes.

The CSS asterisk keeps those sites working until their templates are updated.

## Display and browser support

- **Contrast:** the marker uses the help-text colour (`--mg-color-neutral-600`;
  `--mg-control-secondary-text`, also neutral-600, in ComboBox). It passes
  both of Mangrove's contrast measures in all six themes, on the page and on
  every tinted surface Mangrove puts a form on: the FormGroup tint, a blue-50
  section and the soft CTA washes. The lowest is 6.93:1, with a perceptual
  score of 68 against the body-text floor of 63, for a FormGroup inside a
  blue-50 section. The contrast register measures every case except the soft
  tertiary wash, which DELTA cannot render yet. Mangrove forms are not
  designed for dark surfaces.
- **Forced colours:** the marker is text, so it takes the system text colour
  and stays visible. The old asterisk relied on red.
- **Right-to-left:** the marker follows the label text. Arabic parentheses
  mirror automatically.
- **Zoom and narrow screens:** the marker does not break inside itself
  (`white-space: nowrap`), so a long label wraps before the marker, not inside
  it.
- **Browser support:** hiding the asterisk on a label that also has the text
  marker uses `:has()`, which every browser in Mangrove's
  [support policy](BROWSER-SUPPORT.md) supports. An older browser shows both
  cues on such a label, which is why new markup should not keep the deprecated
  class.
