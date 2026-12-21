/**
 * @file TextInput.jsx
 * @description Single-line text input with label, help text, and error states.
 *
 * @module TextInput
 */

import React, { useId } from 'react';
import PropTypes from 'prop-types';
import { FieldMarker, isAriaRequired } from '../_FieldMarker';
import { getFormFieldLabels } from '../_labels';

export { DEFAULT_FORM_FIELD_LABELS, getFormFieldLabels } from '../_labels';

/**
 * TextInput component.
 *
 * @param {Object} props
 * @param {string} [props.id]              Custom id for the input element
 * @param {string} [props.name]            Name attribute
 * @param {'text'|'email'|'password'|'number'|'tel'|'search'|'date'|'url'} [props.type='text']     Input type: text, email, password, number, tel, search, date, url
 * @param {string} [props.label]           Visible label text
 * @param {boolean} [props.hideLabel=false] Visually hide the label (still accessible)
 * @param {string} [props.placeholder]     Placeholder text
 * @param {string} [props.value]           Controlled value
 * @param {string} [props.defaultValue]    Uncontrolled default value
 * @param {Function} [props.onChange]       Change handler
 * @param {boolean} [props.disabled=false]  Disable the input
 * @param {boolean} [props.required=false]  Require a value: sets native `required` and shows a visible `(required)` marker in the label
 * @param {boolean} [props.optional=false]  Show a visible `(optional)` marker in the label. Ignored when `required` is set. Mark only the minority on a form
 * @param {string} [props.uiLang]      Language of the marker text, such as `fr` or `fr-CA`. Separate from `lang`, which still describes the control's own content
 * @param {{required?: string, optional?: string}} [props.labels] Override the marker text
 * @param {string} [props.helpText]        Help text displayed below the input
 * @param {boolean} [props.error=false]    Whether the input is in an error state
 * @param {string} [props.errorText]       Error message displayed below the input
 * @param {string} [props.className]       Additional CSS class for the wrapper
 * @param {string} [props.analyticsLabel]  Fixed `data-vf-analytics-label` for the input and its label, so click tracking does not report the visible text or a generated id
 */
export function TextInput({
  id,
  name,
  type = 'text',
  label,
  hideLabel = false,
  placeholder,
  value,
  defaultValue,
  onChange,
  disabled = false,
  required = false,
  optional = false,
  uiLang,
  labels,
  helpText,
  error = false,
  errorText,
  className,
  analyticsLabel,
  ...rest
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const helpId = helpText ? `${inputId}-help` : undefined;
  const errorId = error && errorText ? `${inputId}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(' ') || undefined;
  // The control carries native `required`, or the `aria-required="true"` it
  // was given, whenever the marker shows, so the marker can be hidden from
  // assistive technology without loss.
  const showRequired = required || isAriaRequired(rest['aria-required']);
  const markerLabels = getFormFieldLabels(uiLang, labels);

  const inputClassName = [
    'mg-form-input',
    disabled && 'mg-form-input--disabled',
    error && 'mg-form-input--error',
  ]
    .filter(Boolean)
    .join(' ');

  const labelClassName = [
    'mg-form-label',
    hideLabel && 'mg-u-sr-only',
    disabled && 'mg-form-label--disabled',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={['mg-form-field', className].filter(Boolean).join(' ')}>
      {label && (
        <label
          className={labelClassName}
          htmlFor={inputId}
          data-vf-analytics-label={analyticsLabel}
        >
          {label}
          <FieldMarker
            required={showRequired}
            optional={optional}
            controlExposesRequired
            labels={markerLabels}
          />
        </label>
      )}

      <input
        className={inputClassName}
        type={type}
        id={inputId}
        name={name}
        placeholder={placeholder}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        disabled={disabled}
        required={required}
        aria-describedby={describedBy}
        aria-invalid={error || undefined}
        {...(!label ? { 'aria-label': placeholder } : {})}
        data-vf-analytics-label={analyticsLabel}
        {...rest}
      />

      {helpText && (
        <p className="mg-form-help" id={helpId}>
          {helpText}
        </p>
      )}

      {error && errorText && (
        <p className="mg-form-error" id={errorId} role="alert">
          {errorText}
        </p>
      )}
    </div>
  );
}

TextInput.propTypes = {
  id: PropTypes.string,
  name: PropTypes.string,
  type: PropTypes.oneOf([
    'text',
    'email',
    'password',
    'number',
    'tel',
    'search',
    'date',
    'url',
  ]),
  label: PropTypes.string,
  hideLabel: PropTypes.bool,
  placeholder: PropTypes.string,
  value: PropTypes.string,
  defaultValue: PropTypes.string,
  onChange: PropTypes.func,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  /** Show a visible `(optional)` marker. Ignored when `required` is set. */
  optional: PropTypes.bool,
  /** Language of the marker text. Does not set `lang` on the control. */
  uiLang: PropTypes.string,
  /** Override the `(required)` and `(optional)` marker text. */
  labels: PropTypes.shape({
    required: PropTypes.string,
    optional: PropTypes.string,
  }),
  helpText: PropTypes.string,
  error: PropTypes.bool,
  errorText: PropTypes.string,
  className: PropTypes.string,
  /** Fixed `data-vf-analytics-label` for the input and its label. */
  analyticsLabel: PropTypes.string,
};

export default TextInput;
