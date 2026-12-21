import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider } from 'react-aria-components';
import { axe } from 'jest-axe';
import ComboBox from '../ComboBox';
import { Drawer } from '../../../Navigation/Drawer/Drawer';

const items = [
  { id: 'flood', label: 'Flood' },
  { id: 'drought', label: 'Drought' },
];

describe('ComboBox', () => {
  test('labels its input and supports translated button text', () => {
    render(
      <ComboBox
        label="Hazard type"
        items={items}
        openButtonLabel="Show hazards"
      />
    );
    expect(screen.getByRole('combobox', { name: 'Hazard type' })).toBeVisible();
    expect(screen.getByRole('button', { name: /Show hazards/ })).toBeVisible();
  });

  test('passes input changes to a controlled consumer', () => {
    const onInputChange = jest.fn();
    render(
      <ComboBox
        label="Hazard type"
        items={items}
        inputValue=""
        onInputChange={onInputChange}
      />
    );
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'Flood' },
    });
    expect(onInputChange).toHaveBeenCalledWith('Flood');
  });

  test('filters suggestions as the user types', async () => {
    render(<ComboBox label="Hazard type" items={items} />);
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(
      await screen.findByRole('option', { name: 'Drought' })
    ).toBeVisible();
    fireEvent.change(input, {
      target: { value: 'flo' },
    });
    expect(await screen.findByRole('option', { name: 'Flood' })).toBeVisible();
    expect(screen.queryByRole('option', { name: 'Drought' })).toBeNull();
  });

  test('exposes keyboard navigation and selection to assistive technology', async () => {
    render(<ComboBox label="Hazard" items={items} />);
    const input = screen.getByRole('combobox', { name: 'Hazard' });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const list = await screen.findByRole('listbox');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveAttribute('aria-controls', list.id);
    const activeOption = () =>
      document.getElementById(input.getAttribute('aria-activedescendant'));
    expect(activeOption()).toBe(screen.getByRole('option', { name: 'Flood' }));
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(activeOption()).toBe(
      screen.getByRole('option', { name: 'Drought' })
    );
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).toHaveValue('Drought');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(
      await screen.findByRole('option', { name: 'Drought', selected: true })
    ).toBeVisible();
  });

  test('omits a disabled selection from the submitted form', () => {
    const { container } = render(
      <form>
        <ComboBox
          label="Hazard"
          name="hazard"
          items={items}
          disabled
          defaultSelectedKey="flood"
        />
      </form>
    );
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(new FormData(container.firstChild).has('hazard')).toBe(false);
  });

  test('requires a selected key even when search text is present at submission', async () => {
    const onSubmit = jest.fn(event => event.preventDefault());
    const { container } = render(
      <I18nProvider locale="fr-CA">
        <form onSubmit={onSubmit}>
          <ComboBox
            label="Aléa"
            name="hazard"
            items={items}
            required
            error={false}
          />
          <button type="submit">Enregistrer</button>
        </form>
      </I18nProvider>
    );
    const input = screen.getByRole('combobox');
    expect(
      screen.getByRole('button', { name: /Afficher les suggestions/ })
    ).toBeVisible();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'absent' } });
    fireEvent.click(screen.getByText('Enregistrer'));
    expect(onSubmit).not.toHaveBeenCalled();
    const message = await screen.findByText(
      'Sélectionnez un élément de la liste.'
    );
    expect(input).toHaveAttribute('aria-describedby', message.id);

    fireEvent.change(input, { target: { value: 'flo' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await screen.findByRole('option', { name: 'Flood' });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
    fireEvent.click(screen.getByText('Enregistrer'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(new FormData(container.querySelector('form')).get('hazard')).toBe(
      'flood'
    );
  });

  test('submits free text when custom values are enabled', () => {
    const { container } = render(
      <form>
        <ComboBox
          label="Hazard"
          name="hazard"
          items={items}
          allowsCustomValue
          required
        />
      </form>
    );
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'Earthquake' } });
    expect(input).toBeValid();
    expect(new FormData(container.firstChild).get('hazard')).toBe('Earthquake');
  });

  test('shows native required validation feedback after an empty submit', async () => {
    render(
      <form>
        <ComboBox
          label="Hazard type"
          items={items}
          required
          errorText="Pick a hazard"
        />
        <button type="submit">Submit</button>
      </form>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    const input = screen.getByRole('combobox', { name: 'Hazard type' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(await screen.findByText('Pick a hazard')).toBeVisible();
    expect(input).toHaveAttribute('aria-describedby');
  });

  test('a controlled form can clear an earlier error', () => {
    const props = {
      label: 'Hazard type',
      items,
      errorText: 'Pick a hazard',
    };
    const { rerender } = render(
      <ComboBox {...props} selectedKey={null} error />
    );
    const input = screen.getByRole('combobox', { name: 'Hazard type' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    rerender(<ComboBox {...props} selectedKey="flood" error={false} />);
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('Pick a hazard')).toBeNull();
  });

  test('shares Mangrove field props and describes help text', () => {
    render(
      <ComboBox
        id="hazard-type"
        label="Hazard type"
        hideLabel
        items={items}
        required
        helpText="Choose one hazard"
        defaultSelectedKey="flood"
      />
    );
    const input = screen.getByRole('combobox', { name: 'Hazard type' });
    const label = document.querySelector('.mg-combobox__label');
    expect(input).toHaveAttribute('id', 'hazard-type');
    expect(label).toHaveAttribute('for', input.id);
    expect(input).toHaveValue('Flood');
    expect(input).toBeRequired();
    expect(label).not.toHaveClass('mg-combobox__label--required');
    expect(label.querySelector('.mg-form-label__required')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
    expect(input).toHaveAttribute('aria-describedby');
    expect(screen.getByText('Choose one hazard')).toBeVisible();
    expect(label).toHaveClass('mg-u-sr-only');
  });

  test('Escape closes suggestions before their containing Drawer', async () => {
    const onClose = jest.fn();
    render(
      <Drawer isOpen title="Choose a hazard" onClose={onClose}>
        <ComboBox label="Hazard type" items={items} />
      </Drawer>
    );
    const input = screen.getByRole('combobox', { name: 'Hazard type' });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyUp(input, { key: 'ArrowDown' });
    expect(await screen.findByRole('option', { name: 'Flood' })).toBeVisible();
    expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
    fireEvent.keyUp(input, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('option', { name: 'Flood' })).toBeNull();
    expect(fireEvent.keyDown(input, { key: 'Escape' })).toBe(true);
    fireEvent.keyUp(input, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('has no accessibility violations at rest', async () => {
    const { container } = render(
      <ComboBox label="Hazard type" items={items} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
