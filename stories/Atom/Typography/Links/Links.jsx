import React from 'react';

export const variant_options = {
  default: '',
};

const cls = (...classes) =>
  classes.filter(Boolean).length > 0 ? classes.filter(Boolean).join(' ') : null;

/**
 * Demonstrate link typography.
 *
 * @param {Object} props
 * @param {string} props.label Link text and title.
 * @param {string} [props.variant='default'] Link style from variant_options.
 */
export function Link({ label, variant = 'default', ...args }) {
  const variant_link = variant_options[variant];
  return (
    <a href="#" title={label} className={cls(`${variant_link}`)}>
      {label}
    </a>
  );
}
