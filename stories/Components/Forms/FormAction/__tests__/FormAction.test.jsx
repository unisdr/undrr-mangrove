import React from 'react';
import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { FormAction } from '../FormAction';
import { TextInput } from '../../TextInput/TextInput';

const renderFormAction = props =>
  render(
    <FormAction
      label="Email address"
      control={<input className="mg-form-input" type="email" />}
      action={
        <button className="mg-button mg-button-primary" type="submit">
          Subscribe
        </button>
      }
      {...props}
    />
  );

describe('FormAction', () => {
  it('associates its label and composes slot classes', () => {
    const { container } = renderFormAction();
    const input = screen.getByLabelText('Email address');

    expect(input).toHaveClass('mg-form-input', 'mg-form-action__control');
    expect(screen.getByRole('button', { name: 'Subscribe' })).toHaveClass(
      'mg-button',
      'mg-form-action__action'
    );
    expect(container.querySelector('.mg-form-action')).toBeInTheDocument();
  });

  it('connects help and error messages without replacing existing descriptions', () => {
    renderFormAction({
      helpText: 'A confirmation email will be sent to this address.',
      errorText: 'Enter a valid email address.',
      control: (
        <input
          className="mg-form-input"
          type="email"
          aria-describedby="external-description"
        />
      ),
    });

    const input = screen.getByLabelText('Email address');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toContain(
      'external-description'
    );
    expect(input.getAttribute('aria-describedby')).toContain('-help');
    expect(input.getAttribute('aria-describedby')).toContain('-error');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a valid email address.'
    );
  });

  it('adds the optional responsive stacking modifier', () => {
    const { container } = renderFormAction({ stackOnMobile: true });

    expect(container.querySelector('.mg-form-action')).toHaveClass(
      'mg-form-action--stack-mobile'
    );
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = renderFormAction({
      helpText: 'A confirmation email will be sent to this address.',
    });

    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('FormAction analytics label', () => {
  it('labels the control and its label for click tracking', () => {
    renderFormAction({
      label: 'Adresse e-mail',
      analyticsLabel: 'Subscribe: Email',
    });
    expect(screen.getByLabelText('Adresse e-mail')).toHaveAttribute(
      'data-vf-analytics-label',
      'Subscribe: Email'
    );
    expect(screen.getByText('Adresse e-mail')).toHaveAttribute(
      'data-vf-analytics-label',
      'Subscribe: Email'
    );
  });

  it("keeps the control's own attribute", () => {
    renderFormAction({
      analyticsLabel: 'Subscribe: Email',
      control: (
        <input
          className="mg-form-input"
          type="email"
          data-vf-analytics-label="Custom"
        />
      ),
    });
    expect(screen.getByLabelText('Email address')).toHaveAttribute(
      'data-vf-analytics-label',
      'Custom'
    );
  });

  it("does not wipe a wrapped component's own analytics label", () => {
    const { container } = renderFormAction({
      control: <TextInput type="email" analyticsLabel="Inner: Email" />,
    });
    expect(container.querySelector('input')).toHaveAttribute(
      'data-vf-analytics-label',
      'Inner: Email'
    );
  });

  it('adds no attribute when unset', () => {
    renderFormAction();
    expect(screen.getByLabelText('Email address')).not.toHaveAttribute(
      'data-vf-analytics-label'
    );
    expect(screen.getByText('Email address')).not.toHaveAttribute(
      'data-vf-analytics-label'
    );
  });
});

describe('FormAction required and optional markers', () => {
  const markerOf = container =>
    container.querySelector(
      '.mg-form-label__required, .mg-form-label__optional'
    );

  it('marks a natively required control and hides the marker from assistive technology', async () => {
    const { container } = renderFormAction({
      control: <input className="mg-form-input" type="email" required />,
    });
    const input = screen.getByRole('textbox', { name: 'Email address' });
    expect(input).toBeRequired();
    const marker = markerOf(container);
    expect(marker).toHaveClass('mg-form-label__required');
    expect(marker).toHaveTextContent('(required)');
    expect(marker).toHaveAttribute('aria-hidden', 'true');
    expect(marker.closest('label')).toHaveAttribute('for', input.id);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('marks a control with aria-required="true" only, hidden like the other fields', () => {
    const { container } = renderFormAction({
      control: (
        <input className="mg-form-input" type="email" aria-required="true" />
      ),
    });
    const input = screen.getByRole('textbox', { name: 'Email address' });
    expect(input).not.toHaveAttribute('required');
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(markerOf(container)).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps the marker audible for a custom component it cannot inspect', () => {
    const { container } = renderFormAction({
      control: <TextInput type="email" required />,
    });
    // FormAction's own label is the first child of its field wrapper.
    const marker = container.querySelector(
      ':scope > .mg-form-field > label .mg-form-label__required'
    );
    expect(marker).toHaveTextContent('(required)');
    expect(marker).not.toHaveAttribute('aria-hidden');
  });

  it('adds nothing to a control that is not required', () => {
    const { container } = renderFormAction();
    expect(markerOf(container)).toBeNull();
    expect(screen.getByText('Email address')).toHaveTextContent(
      /^Email address$/
    );
    expect(
      screen.getByRole('textbox', { name: 'Email address' })
    ).not.toBeRequired();
  });

  it('keeps the marker hidden inside a screen-reader-only label', () => {
    const { container } = renderFormAction({
      hideLabel: true,
      control: <input className="mg-form-input" type="email" required />,
    });
    const marker = markerOf(container);
    expect(marker.closest('label')).toHaveClass('mg-u-sr-only');
    expect(marker).toHaveAttribute('aria-hidden', 'true');
    expect(
      screen.getByRole('textbox', { name: 'Email address' })
    ).toBeRequired();
  });

  it('localises the marker with uiLang and shows (optional) when asked', () => {
    const { container, rerender } = renderFormAction({
      uiLang: 'fr-CA',
      control: <input className="mg-form-input" type="email" required />,
    });
    expect(markerOf(container)).toHaveTextContent('(obligatoire)');

    rerender(
      <FormAction
        label="Email address"
        optional
        uiLang="es"
        control={<input className="mg-form-input" type="email" />}
        action={<button type="submit">Subscribe</button>}
      />
    );
    expect(markerOf(container)).toHaveTextContent('(opcional)');
    expect(
      screen.getByRole('textbox', { name: 'Email address (opcional)' })
    ).toBeInTheDocument();
  });

  it('ignores optional when the control is required', () => {
    const { container } = renderFormAction({
      optional: true,
      control: <input className="mg-form-input" type="email" required />,
    });
    expect(
      container.querySelectorAll(
        '.mg-form-label__required, .mg-form-label__optional'
      )
    ).toHaveLength(1);
    expect(markerOf(container)).toHaveClass('mg-form-label__required');
  });
});
