/**
 * Visible required or optional marker rendered as real text inside a field's
 * label or legend. Shared by the Mangrove form components.
 *
 * Accessibility rule: `(required)` is hidden from assistive technology only
 * when the control itself carries native `required` or `aria-required="true"`,
 * so screen readers do not say "required" twice. A marker that names a
 * requirement nothing else exposes (such as a fieldset legend) stays audible.
 * `(optional)` is always exposed, because HTML has no optional state.
 */
import React from 'react';
import PropTypes from 'prop-types';

/**
 * Whether an `aria-required` value passed through to a control marks it
 * required. A field given `aria-required="true"` instead of `required` still
 * shows the marker, hidden because the control exposes the state itself.
 *
 * @param {*} value The `aria-required` prop
 * @returns {boolean}
 */
export const isAriaRequired = value => value === true || value === 'true';

/**
 * @param {Object} props
 * @param {boolean} [props.required=false] The field must be completed
 * @param {boolean} [props.optional=false] Mark the field as optional (ignored when required)
 * @param {boolean} [props.controlExposesRequired=false] The control carries native `required` or `aria-required="true"`
 * @param {{required: string, optional: string}} props.labels Resolved marker labels
 */
export function FieldMarker({
  required = false,
  optional = false,
  controlExposesRequired = false,
  labels,
}) {
  if (required) {
    return (
      <>
        {' '}
        <span
          className="mg-form-label__required"
          aria-hidden={controlExposesRequired ? 'true' : undefined}
        >
          {labels.required}
        </span>
      </>
    );
  }
  if (optional) {
    return (
      <>
        {' '}
        <span className="mg-form-label__optional">{labels.optional}</span>
      </>
    );
  }
  return null;
}

FieldMarker.propTypes = {
  required: PropTypes.bool,
  optional: PropTypes.bool,
  controlExposesRequired: PropTypes.bool,
  labels: PropTypes.shape({
    required: PropTypes.string,
    optional: PropTypes.string,
  }).isRequired,
};
