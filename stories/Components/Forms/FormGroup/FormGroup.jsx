/**
 * @file FormGroup.jsx
 * @description Accessible fieldset/legend wrapper for grouping related form controls.
 *
 * @module FormGroup
 */

import React, { useId } from 'react';
import PropTypes from 'prop-types';
import { FieldMarker } from '../_FieldMarker';
import { getFormFieldLabels } from '../_labels';

export { DEFAULT_FORM_FIELD_LABELS, getFormFieldLabels } from '../_labels';

/**
 * FormGroup wraps related form controls (checkboxes, radios) in a `<fieldset>`
 * with a `<legend>` for accessible grouping per WAI-ARIA APG.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children     Grouped form controls
 * @param {string} props.legend                Legend text describing the group
 * @param {boolean} [props.disabled=false]     Disable all controls in the group
 * @param {boolean} [props.error=false]        Show error state
 * @param {string} [props.errorText]           Error message text
 * @param {boolean} [props.hideLegend=false]   Visually hide the legend (still accessible)
 * @param {boolean} [props.required=false]     Show a visible `(required)` marker in the legend. A fieldset has no required state, so the marker stays audible; set `required` on the controls too where HTML supports it
 * @param {boolean} [props.optional=false]     Show a visible `(optional)` marker in the legend. Ignored when `required` is set
 * @param {string} [props.labelsLang]          Language of the marker text, such as `fr` or `fr-CA`
 * @param {{required?: string, optional?: string}} [props.labels] Override the marker text
 * @param {string} [props.className]           Additional CSS class
 */
export function FormGroup({
  children,
  legend,
  disabled = false,
  error = false,
  errorText,
  hideLegend = false,
  required = false,
  optional = false,
  labelsLang,
  labels,
  className,
  ...rest
}) {
  const autoId = useId();
  const errorId = error && errorText ? `${autoId}-error` : undefined;

  const wrapperClassName = [
    'mg-form-group',
    disabled && 'mg-form-group--disabled',
    error && 'mg-form-group--error',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const legendClassName = [
    'mg-form-group__legend',
    hideLegend && 'mg-u-sr-only',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <fieldset
      className={wrapperClassName}
      disabled={disabled}
      aria-describedby={errorId}
      {...rest}
    >
      <legend className={legendClassName}>
        {legend}
        {/* A fieldset cannot carry `required` or `aria-required`, so the
            legend's marker is the only group-level cue and stays audible. */}
        <FieldMarker
          required={required}
          optional={optional}
          labels={getFormFieldLabels(labelsLang, labels)}
        />
      </legend>
      {children}
      {error && errorText && (
        <p className="mg-form-error" id={errorId} role="alert">
          {errorText}
        </p>
      )}
    </fieldset>
  );
}

FormGroup.propTypes = {
  children: PropTypes.node.isRequired,
  legend: PropTypes.string.isRequired,
  disabled: PropTypes.bool,
  error: PropTypes.bool,
  errorText: PropTypes.string,
  hideLegend: PropTypes.bool,
  /** Show a visible, audible `(required)` marker in the legend. */
  required: PropTypes.bool,
  /** Show a visible `(optional)` marker. Ignored when `required` is set. */
  optional: PropTypes.bool,
  /** Language of the marker text. */
  labelsLang: PropTypes.string,
  /** Override the `(required)` and `(optional)` marker text. */
  labels: PropTypes.shape({
    required: PropTypes.string,
    optional: PropTypes.string,
  }),
  className: PropTypes.string,
};

export default FormGroup;
