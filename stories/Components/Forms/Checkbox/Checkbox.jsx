/**
 * @file Checkbox.jsx
 * @description Checkbox input with label support and accessible states.
 *
 * @module Checkbox
 */

import React, { useId } from 'react';
import PropTypes from 'prop-types';
import { FieldMarker, isAriaRequired } from '../_FieldMarker';
import { getFormFieldLabels } from '../_labels';

export { DEFAULT_FORM_FIELD_LABELS, getFormFieldLabels } from '../_labels';

/**
 * Checkbox component.
 *
 * @param {Object} props
 * @param {string} [props.id]                  Custom id for the checkbox
 * @param {string} [props.name]                Name attribute
 * @param {string} [props.label]               Label text
 * @param {string} [props.value]               Value attribute
 * @param {boolean} [props.checked]            Controlled checked state
 * @param {boolean} [props.defaultChecked]     Uncontrolled default checked state
 * @param {Function} [props.onChange]           Change handler
 * @param {boolean} [props.disabled=false]      Disable the checkbox
 * @param {boolean} [props.required=false]      Require this checkbox to be checked, such as agreeing to terms: sets native `required` and shows a visible `(required)` marker in the label. For a group of checkboxes, set `required` on FormGroup instead
 * @param {boolean} [props.optional=false]      Show a visible `(optional)` marker in the label. Ignored when `required` is set. Mark only the minority on a form
 * @param {string} [props.uiLang]              Language of the marker text, such as `fr` or `fr-CA`. Separate from `lang`, which still applies to the input
 * @param {{required?: string, optional?: string}} [props.labels] Override the marker text
 * @param {boolean} [props.error=false]        Whether the checkbox is in an error state
 * @param {string} [props.errorText]           Error message displayed below the checkbox
 * @param {'before'|'after'} [props.labelPosition='after'] Label position: 'before' or 'after'
 * @param {boolean} [props.row=false]          Draw the checkbox as a full-width option row (`mg-form-check--row`): the whole row selects, and hover, keyboard focus and the checked state mark the row
 * @param {string} [props.className]           Additional CSS class for the wrapper
 * @param {string} [props.analyticsLabel]      Fixed `data-vf-analytics-label` for the input and its label, so click tracking does not report the visible text or a generated id
 */
export function Checkbox({
  id,
  name,
  label,
  value,
  checked,
  defaultChecked,
  onChange,
  disabled = false,
  required = false,
  optional = false,
  uiLang,
  labels,
  error = false,
  errorText,
  labelPosition = 'after',
  row = false,
  className,
  analyticsLabel,
  ...rest
}) {
  const autoId = useId();
  const checkboxId = id || autoId;
  const errorId = error && errorText ? `${checkboxId}-error` : undefined;

  const inputClassName = [
    'mg-form-check__input',
    'mg-form-check__input--checkbox',
    disabled && 'mg-form-check__input--disabled',
    error && 'mg-form-check__input--error',
  ]
    .filter(Boolean)
    .join(' ');

  const labelElement = label && (
    <label
      className="mg-form-check__label"
      htmlFor={checkboxId}
      data-vf-analytics-label={analyticsLabel}
    >
      {label}
      {/* The input carries native `required`, or the `aria-required="true"`
          it was given, so the visual marker can be hidden from assistive
          technology without loss. */}
      <FieldMarker
        required={required || isAriaRequired(rest['aria-required'])}
        optional={optional}
        controlExposesRequired
        labels={getFormFieldLabels(uiLang, labels)}
      />
    </label>
  );

  return (
    <div
      className={['mg-form-check', row && 'mg-form-check--row', className]
        .filter(Boolean)
        .join(' ')}
    >
      {labelPosition === 'before' && labelElement}

      <input
        className={inputClassName}
        type="checkbox"
        id={checkboxId}
        name={name}
        value={value}
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={onChange}
        disabled={disabled}
        required={required}
        aria-invalid={error || undefined}
        aria-describedby={errorId}
        {...(!label ? { 'aria-label': value } : {})}
        data-vf-analytics-label={analyticsLabel}
        {...rest}
      />

      {labelPosition === 'after' && labelElement}

      {error && errorText && (
        <p className="mg-form-error" id={errorId} role="alert">
          {errorText}
        </p>
      )}
    </div>
  );
}

Checkbox.propTypes = {
  id: PropTypes.string,
  name: PropTypes.string,
  label: PropTypes.string,
  value: PropTypes.string,
  checked: PropTypes.bool,
  defaultChecked: PropTypes.bool,
  onChange: PropTypes.func,
  disabled: PropTypes.bool,
  /** Require the checkbox to be checked and show a `(required)` marker. */
  required: PropTypes.bool,
  /** Show a visible `(optional)` marker. Ignored when `required` is set. */
  optional: PropTypes.bool,
  /** Language of the marker text. Does not set `lang` on the input. */
  uiLang: PropTypes.string,
  /** Override the `(required)` and `(optional)` marker text. */
  labels: PropTypes.shape({
    required: PropTypes.string,
    optional: PropTypes.string,
  }),
  error: PropTypes.bool,
  errorText: PropTypes.string,
  labelPosition: PropTypes.oneOf(['before', 'after']),
  /** Draw the control as a full-width option row (`mg-form-check--row`). */
  row: PropTypes.bool,
  className: PropTypes.string,
  /** Fixed `data-vf-analytics-label` for the input and its label. */
  analyticsLabel: PropTypes.string,
};

export default Checkbox;
