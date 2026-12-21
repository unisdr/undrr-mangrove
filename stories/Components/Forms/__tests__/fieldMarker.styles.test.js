const sass = require('sass');
const path = require('path');
const postcss = require('postcss');

// The deprecated class-only asterisk is CSS only, and jsdom paints no
// pseudo-elements, so these guard the compiled output and the selectors.
const SCSS_DIR = path.resolve(__dirname, '../../../assets/scss');

let root;
beforeAll(() => {
  const { css } = sass.compile(path.join(SCSS_DIR, 'style.scss'), {
    loadPaths: [SCSS_DIR],
    silenceDeprecations: ['import'],
    logger: sass.Logger.silent,
  });
  const comboBox = sass.compile(path.join(SCSS_DIR, 'combo-box.scss')).css;
  root = postcss.parse(css + comboBox);
});

const normalise = selector => selector.replace(/\s+/g, ' ').trim();

/** Rules whose selector list includes `selector`, ignoring whitespace. */
const rulesFor = selector => {
  const rules = [];
  root.walkRules(rule => {
    if (rule.selectors.map(normalise).includes(selector)) rules.push(rule);
  });
  return rules;
};

const contentOf = rules =>
  rules.flatMap(rule => rule.nodes.filter(n => n.prop === 'content'));

const MARKERS = '.mg-form-label__required, .mg-form-label__optional';

describe.each([
  ['.mg-form-label--required'],
  ['.mg-combobox__label--required'],
])('deprecated %s fallback', base => {
  test('a class-only label still shows the asterisk', () => {
    const values = contentOf(rulesFor(`${base}::after`)).map(d => d.value);
    expect(values).toEqual([
      '" *"',
      expect.stringMatching(/^" \*"\s*\/\s*""$/),
    ]);
  });

  test('a label with the text marker drops the asterisk', () => {
    const suppress = rulesFor(`${base}:has(${MARKERS})::after`);
    expect(contentOf(suppress).map(d => d.value)).toEqual(['none']);
    // Kept in its own rule: a browser without :has() drops only this rule,
    // never the fallback asterisk itself.
    for (const rule of suppress) {
      expect(rule.selectors).toHaveLength(1);
    }
  });
});

test('the suppression selector matches only labels that carry a marker', () => {
  document.body.innerHTML = `
    <label id="class-only" class="mg-form-label mg-form-label--required">Name</label>
    <label id="both" class="mg-form-label mg-form-label--required">Name
      <span class="mg-form-label__required" aria-hidden="true">(required)</span></label>
    <label id="optional" class="mg-form-label mg-form-label--required">Name
      <span class="mg-form-label__optional">(optional)</span></label>
    <label id="marker-only" class="mg-form-label">Name
      <span class="mg-form-label__required" aria-hidden="true">(required)</span></label>`;
  const suppressed = `.mg-form-label--required:has(${MARKERS})`;
  const matches = id => document.getElementById(id).matches(suppressed);
  expect(matches('class-only')).toBe(false);
  expect(matches('both')).toBe(true);
  expect(matches('optional')).toBe(true);
  expect(matches('marker-only')).toBe(false);
});

test('the text markers do not wrap and are not painted as errors', () => {
  for (const selector of [
    '.mg-form-label__required',
    '.mg-form-label__optional',
    '.mg-combobox__label .mg-form-label__required',
    '.mg-combobox__label .mg-form-label__optional',
  ]) {
    const decls = rulesFor(selector).flatMap(rule => rule.nodes);
    const value = prop => decls.find(d => d.prop === prop)?.value;
    expect(value('white-space')).toBe('nowrap');
    expect(value('color')).not.toMatch(/red|error/);
  }
});

// tokens-contract.test.js measures neutral-600 on every form surface. If these
// drift back to neutral-500 the register no longer describes what ships.
test('help text and the text markers use the colour the contrast register measures', () => {
  const colourOf = selector =>
    rulesFor(selector)
      .flatMap(rule => rule.nodes)
      .filter(d => d.prop === 'color')
      .map(d => d.value);
  for (const selector of [
    '.mg-form-help',
    '.mg-form-label__required',
    '.mg-form-label__optional',
  ]) {
    expect(colourOf(selector)).toEqual(['rgb(var(--mg-color-neutral-600))']);
  }
  for (const selector of [
    '.mg-combobox .mg-form-help',
    '.mg-combobox__label .mg-form-label__required',
    '.mg-combobox__label .mg-form-label__optional',
  ]) {
    expect(colourOf(selector)).toEqual(['var(--mg-control-secondary-text)']);
  }
});

describe('a form where every field is required', () => {
  test('the form-level class hides the text marker and the deprecated asterisk', () => {
    const display = rulesFor('.mg-form--all-required .mg-form-label__required')
      .flatMap(rule => rule.nodes)
      .find(d => d.prop === 'display');
    expect(display.value).toBe('none');
    for (const selector of [
      '.mg-form--all-required .mg-form-label--required::after',
      '.mg-form--all-required .mg-combobox__label--required::after',
    ]) {
      expect(contentOf(rulesFor(selector)).map(d => d.value)).toEqual(['none']);
    }
    const comboBox = rulesFor(
      '.mg-form--all-required .mg-combobox .mg-form-label__required'
    ).flatMap(rule => rule.nodes);
    expect(comboBox.find(d => d.prop === 'display').value).toBe('none');
  });

  test('the class reaches markers in labels and legends, not optional ones', () => {
    document.body.innerHTML = `
      <form class="mg-form--all-required">
        <label id="label">Name <span class="mg-form-label__required" aria-hidden="true">(required)</span></label>
        <fieldset><legend id="legend">Topic <span class="mg-form-label__required">(required)</span></legend></fieldset>
        <label id="optional">Org <span class="mg-form-label__optional">(optional)</span></label>
      </form>
      <label id="outside">Name <span class="mg-form-label__required">(required)</span></label>`;
    const hidden = '.mg-form--all-required .mg-form-label__required';
    const marker = id => document.querySelector(`#${id} span`).matches(hidden);
    expect(marker('label')).toBe(true);
    expect(marker('legend')).toBe(true);
    expect(marker('optional')).toBe(false);
    expect(marker('outside')).toBe(false);
  });
});
