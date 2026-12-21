import React from 'react';
import { render, screen } from '@testing-library/react';
import { I18nProvider } from 'react-aria-components';
import { axe } from 'jest-axe';
import { TextInput } from '../TextInput/TextInput';
import { Textarea } from '../Textarea/Textarea';
import { Select } from '../Select/Select';
import { ComboBox } from '../ComboBox/ComboBox';
import { FormGroup } from '../FormGroup/FormGroup';
import { Checkbox } from '../Checkbox/Checkbox';
import { Radio } from '../Radio/Radio';
import {
  DEFAULT_FORM_FIELD_LABELS,
  getFormFieldLabels,
} from '../TextInput/TextInput';

const OPTIONS = [{ value: 'flood', label: 'Flood' }];

// Each field with a native control: how to render it, and the role its
// control exposes.
const FIELDS = [
  ['TextInput', props => <TextInput label="Full name" {...props} />, 'textbox'],
  ['Textarea', props => <Textarea label="Full name" {...props} />, 'textbox'],
  [
    'Select',
    props => <Select label="Full name" options={OPTIONS} {...props} />,
    'combobox',
  ],
  [
    'Checkbox',
    props => <Checkbox label="Full name" value="agree" {...props} />,
    'checkbox',
  ],
  [
    'ComboBox',
    props => (
      <ComboBox label="Full name" items={[{ id: 1, label: 'A' }]} {...props} />
    ),
    'combobox',
  ],
];

const markerOf = container =>
  container.querySelector('.mg-form-label__required, .mg-form-label__optional');

describe.each(FIELDS)(
  '%s required and optional markers',
  (_, renderField, role) => {
    test('a required field shows a visible (required) marker hidden from assistive technology', async () => {
      const { container } = render(renderField({ required: true }));
      const control = screen.getByRole(role, { name: 'Full name' });
      expect(control).toBeRequired();

      const marker = container.querySelector('.mg-form-label__required');
      expect(marker).toHaveTextContent('(required)');
      // Only safe because the control exposes its own required state.
      expect(marker).toHaveAttribute('aria-hidden', 'true');
      expect(marker.closest('label')).not.toBeNull();
      expect(container.querySelector('.mg-form-label--required')).toBeNull();
      expect(
        container.querySelector('.mg-combobox__label--required')
      ).toBeNull();
      expect(await axe(container)).toHaveNoViolations();
    });

    test('an optional field shows an audible (optional) marker', async () => {
      const { container } = render(renderField({ optional: true }));
      const control = screen.getByRole(role, { name: 'Full name (optional)' });
      expect(control).not.toBeRequired();
      const marker = markerOf(container);
      expect(marker).toHaveClass('mg-form-label__optional');
      expect(marker).not.toHaveAttribute('aria-hidden');
      expect(await axe(container)).toHaveNoViolations();
    });

    test('required wins over optional, and an unmarked field has no marker', () => {
      const { container, rerender } = render(
        renderField({ required: true, optional: true })
      );
      expect(
        container.querySelectorAll(
          '.mg-form-label__required, .mg-form-label__optional'
        )
      ).toHaveLength(1);
      expect(markerOf(container)).toHaveClass('mg-form-label__required');

      rerender(renderField({}));
      expect(markerOf(container)).toBeNull();
      expect(screen.getByRole(role, { name: 'Full name' })).not.toBeRequired();
    });

    test('uiLang selects the catalogue and labels override it', () => {
      const { container, rerender } = render(
        renderField({ required: true, uiLang: 'fr-CA' })
      );
      expect(markerOf(container)).toHaveTextContent('(obligatoire)');

      rerender(
        renderField({
          optional: true,
          uiLang: 'zh',
          labels: { optional: '（可不填）' },
        })
      );
      expect(markerOf(container)).toHaveTextContent('（可不填）');

      rerender(renderField({ optional: true, uiLang: 'ar' }));
      expect(markerOf(container)).toHaveTextContent('(اختياري)');
    });
  }
);

// The fields that pass other props through to their native control.
describe.each(FIELDS.filter(([name]) => name !== 'ComboBox'))(
  '%s required state passed through as aria-required',
  (_, renderField, role) => {
    test('aria-required="true" without required still shows a hidden marker', () => {
      const { container } = render(renderField({ 'aria-required': 'true' }));
      const control = screen.getByRole(role, { name: 'Full name' });
      expect(control).toHaveAttribute('aria-required', 'true');
      const marker = container.querySelector('.mg-form-label__required');
      expect(marker).toHaveTextContent('(required)');
      expect(marker).toHaveAttribute('aria-hidden', 'true');
    });

    test('aria-required cannot remove native required from a required field', () => {
      render(renderField({ required: true, 'aria-required': false }));
      expect(screen.getByRole(role, { name: 'Full name' })).toHaveAttribute(
        'required'
      );
    });
  }
);

describe('field marker language is separate from the control language', () => {
  test.each([
    ['TextInput', TextInput, 'textbox'],
    ['Textarea', Textarea, 'textbox'],
  ])('%s keeps lang on the control', (_, Field, role) => {
    const { container } = render(
      <Field label="Name in Arabic" lang="ar" required uiLang="en" />
    );
    expect(screen.getByRole(role)).toHaveAttribute('lang', 'ar');
    expect(markerOf(container)).toHaveTextContent('(required)');
  });

  test('Select keeps lang on the control', () => {
    const { container } = render(
      <Select label="Region" options={OPTIONS} lang="fr" required />
    );
    expect(screen.getByRole('combobox')).toHaveAttribute('lang', 'fr');
    // Without uiLang the marker uses the English defaults.
    expect(markerOf(container)).toHaveTextContent('(required)');
  });

  test('ComboBox takes the marker language from the React Aria locale', () => {
    const { container } = render(
      <I18nProvider locale="ja-JP">
        <ComboBox label="災害" items={[]} required />
      </I18nProvider>
    );
    expect(markerOf(container)).toHaveTextContent('（必須）');
  });
});

describe('FormGroup legend markers', () => {
  const renderGroup = props =>
    render(
      <FormGroup legend="Preferred contact method" {...props}>
        <Checkbox label="Email" value="email" />
      </FormGroup>
    );

  test('a required group keeps its (required) marker audible', async () => {
    const { container } = renderGroup({ required: true });
    const marker = markerOf(container);
    expect(marker.closest('legend')).not.toBeNull();
    expect(marker).toHaveTextContent('(required)');
    // A fieldset has no required state, so hiding the text would lose it.
    expect(marker).not.toHaveAttribute('aria-hidden');
    expect(
      screen.getByRole('group', {
        name: 'Preferred contact method (required)',
      })
    ).toBeInTheDocument();
    expect(container.querySelector('fieldset')).not.toHaveAttribute('required');
    expect(await axe(container)).toHaveNoViolations();
  });

  test('an optional group is marked and localised', () => {
    const { container } = renderGroup({ optional: true, uiLang: 'es' });
    expect(markerOf(container)).toHaveTextContent('(opcional)');
  });
});

describe('form field label catalogue', () => {
  const LANGUAGES = ['ar', 'es', 'fr', 'ja', 'ru', 'zh'];

  test('every supported language translates both markers', () => {
    for (const lang of LANGUAGES) {
      const labels = getFormFieldLabels(lang);
      expect(labels.required).not.toBe(DEFAULT_FORM_FIELD_LABELS.required);
      expect(labels.optional).not.toBe(DEFAULT_FORM_FIELD_LABELS.optional);
      expect(labels.allRequired).not.toBe(
        DEFAULT_FORM_FIELD_LABELS.allRequired
      );
      expect(labels.required).not.toBe(labels.optional);
    }
  });

  test('unsupported languages fall back to English', () => {
    expect(getFormFieldLabels('he')).toEqual(DEFAULT_FORM_FIELD_LABELS);
    expect(getFormFieldLabels(undefined)).toEqual({
      required: '(required)',
      optional: '(optional)',
      allRequired: 'All fields are required.',
    });
  });
});

describe('Radio', () => {
  test('required sets native required and leaves the marker to the group legend', () => {
    const { container } = render(
      <FormGroup legend="Priority" required>
        <Radio label="Low" value="low" name="priority" required />
        <Radio label="High" value="high" name="priority" required />
      </FormGroup>
    );
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeRequired();
    }
    expect(screen.getByRole('radio', { name: 'Low' })).toBeInTheDocument();
    const markers = container.querySelectorAll('.mg-form-label__required');
    expect(markers).toHaveLength(1);
    expect(markers[0].closest('legend')).not.toBeNull();
  });
});

describe('a form where every field is required', () => {
  // The form-level class hides the per-field markers in CSS (see
  // fieldMarker.styles.test.js); the controls keep native required.
  test('fields keep native required, and the note is localised', async () => {
    const note = getFormFieldLabels('fr').allRequired;
    const { container } = render(
      <form className="mg-form--all-required" aria-label="Contact">
        <p className="mg-form__note">{note}</p>
        <TextInput label="Nom" required uiLang="fr" />
        <Select label="Région" options={OPTIONS} required uiLang="fr" />
        <Checkbox label="J'accepte" value="yes" required uiLang="fr" />
      </form>
    );
    expect(screen.getByText('Tous les champs sont obligatoires.')).toHaveClass(
      'mg-form__note'
    );
    expect(screen.getByRole('textbox', { name: 'Nom' })).toBeRequired();
    expect(screen.getByRole('combobox', { name: 'Région' })).toBeRequired();
    expect(screen.getByRole('checkbox', { name: "J'accepte" })).toBeRequired();
    expect(await axe(container)).toHaveNoViolations();
  });
});
