import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider } from 'react-aria-components';
import { axe } from 'jest-axe';
import ComboBox from '../ComboBox';
import {
  getPhysicalPlacement,
  getPopoverBoundary,
  getPopoverFit,
  keepFocusedOptionInView,
  scrollCarriesPopover,
} from '../popoverFit';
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

describe('suggestion list fitting', () => {
  const rect = (top, height) => ({
    top,
    bottom: top + height,
    height,
    left: 0,
    right: 300,
    width: 300,
  });

  // A dialog at the top of the viewport, 300px inside by default, with a 1px
  // border, and a field whose top edge is at `fieldTop`.
  function setup({
    fieldTop,
    listHeight = 200,
    optionHeight = 40,
    boxHeight = 300,
  }) {
    document.body.innerHTML = `
      <dialog style="overflow-y: auto">
        <div class="field"></div>
        <div class="host"><div class="list"><div role="option"></div></div></div>
      </dialog>`;
    const dialog = document.querySelector('dialog');
    const field = document.querySelector('.field');
    const list = document.querySelector('.list');
    dialog.getBoundingClientRect = () => rect(0, boxHeight + 2);
    Object.defineProperty(dialog, 'clientTop', { value: 1 });
    Object.defineProperty(dialog, 'clientHeight', { value: boxHeight });
    field.getBoundingClientRect = () => rect(fieldTop, 40);
    Object.defineProperty(list, 'scrollHeight', { value: listHeight });
    Object.defineProperty(list.firstChild, 'offsetHeight', {
      value: optionHeight,
    });
    return { host: document.querySelector('.host'), dialog, field, list };
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('finds the nearest clipping ancestor of the portal container', () => {
    const { host, dialog } = setup({ fieldTop: 10 });
    expect(getPopoverBoundary(host)).toBe(dialog);
    expect(getPopoverBoundary(document.body)).toBeUndefined();
    expect(getPopoverBoundary(undefined)).toBeUndefined();
  });

  test('leaves the list alone without a clipping ancestor', () => {
    const { field, list } = setup({ fieldTop: 10 });
    expect(getPopoverFit(undefined, field, list)).toBeNull();
  });

  test('keeps the list below the field when it fits', () => {
    const { host, field, list } = setup({ fieldTop: 10 });
    // 301 (inner bottom) - 50 (field bottom) - 20 (padding and offset)
    expect(getPopoverFit(host, field, list)).toEqual({
      placement: 'bottom start',
      maxHeight: 231,
    });
  });

  test('flips the list above the field near the bottom edge', () => {
    const { host, field, list } = setup({ fieldTop: 220 });
    // 220 (field top) - 1 (inner top) - 20 (padding and offset)
    expect(getPopoverFit(host, field, list)).toEqual({
      placement: 'top start',
      maxHeight: 199,
    });
  });

  test('shrinks the list below the field when that side has more room', () => {
    const { host, field, list } = setup({ fieldTop: 100, listHeight: 400 });
    expect(getPopoverFit(host, field, list)).toEqual({
      placement: 'bottom start',
      maxHeight: 141,
    });
  });

  test('falls back when neither side has room for two options', () => {
    const { host, field, list } = setup({ fieldTop: 100, optionHeight: 90 });
    expect(getPopoverFit(host, field, list)).toBeNull();
  });

  // Positioned inside the box, as in a <dialog> or a Drawer body, the list is
  // clipped by it and can only be seen where the box can scroll to.
  test('opens above into scrolled content when the box positions the list', () => {
    const { host, dialog, field, list } = setup({
      fieldTop: 100,
      optionHeight: 90,
    });
    Object.defineProperty(list, 'offsetParent', { value: dialog });
    Object.defineProperty(dialog, 'scrollTop', { value: 200 });
    // 100 (field top) - 1 (inner top) + 200 (scrolled) - 20 = 279 above,
    // capped at 300 (box) - 40 (field) - 8 (offset) so the field stays in view
    expect(getPopoverFit(host, field, list)).toEqual({
      placement: 'top start',
      maxHeight: 252,
      extendsBoundary: true,
    });
  });

  test('opens above only when the content above holds two options', () => {
    const { host, dialog, field, list } = setup({
      fieldTop: 100,
      optionHeight: 90,
    });
    Object.defineProperty(list, 'offsetParent', { value: dialog });
    let scrollTop = 101;
    Object.defineProperty(dialog, 'scrollTop', { get: () => scrollTop });
    // 100 - 1 + 101 - 20 = 180, two options
    expect(getPopoverFit(host, field, list)).toEqual({
      placement: 'top start',
      maxHeight: 180,
      extendsBoundary: true,
    });
    scrollTop = 100;
    expect(getPopoverFit(host, field, list)).toMatchObject({
      placement: 'bottom start',
    });
  });

  test('extends the scroll area below without content above the field', () => {
    const { host, dialog, field, list } = setup({
      fieldTop: 100,
      optionHeight: 90,
    });
    Object.defineProperty(list, 'offsetParent', { value: dialog });
    // 300 (box) - 40 (field) - 8 (offset)
    expect(getPopoverFit(host, field, list)).toEqual({
      placement: 'bottom start',
      maxHeight: 252,
      extendsBoundary: true,
    });
  });

  test('keeps room for one option in a box shorter than the field and list', () => {
    const { host, dialog, field, list } = setup({
      fieldTop: 40,
      optionHeight: 90,
      boxHeight: 120,
    });
    Object.defineProperty(list, 'offsetParent', { value: dialog });
    // 120 - 40 - 8 = 72 would cut the 90px option, so the list keeps 90
    expect(getPopoverFit(host, field, list)).toEqual({
      placement: 'bottom start',
      maxHeight: 90,
      extendsBoundary: true,
    });
  });
});

describe('suggestion list scrolling', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('keeps the list open only when a scroll carries it along', () => {
    document.body.innerHTML = `
      <div class="page">
        <dialog class="dialog" style="position: fixed">
          <div class="field"></div>
          <div class="list"></div>
        </dialog>
      </div>`;
    const dialog = document.querySelector('.dialog');
    const field = document.querySelector('.field');
    const list = document.querySelector('.list');
    Object.defineProperty(list, 'offsetParent', {
      value: dialog,
      configurable: true,
    });
    expect(scrollCarriesPopover(dialog, field, list)).toBe(true);
    // Scrolling inside the list, or a box outside the dialog.
    expect(scrollCarriesPopover(list, field, list)).toBe(false);
    expect(
      scrollCarriesPopover(document.querySelector('.page'), field, list)
    ).toBe(true);
    expect(scrollCarriesPopover(document, field, list)).toBe(false);
    // No open list, or a list positioned against an outside element.
    expect(scrollCarriesPopover(dialog, field, null)).toBe(false);
    Object.defineProperty(list, 'offsetParent', {
      value: document.body,
      configurable: true,
    });
    expect(scrollCarriesPopover(dialog, field, list)).toBe(false);
  });

  test('closes the list when the page scrolls inside <body>', () => {
    // Some pages make <body> the scroller. A list portalled to a static
    // <body> reports it as offsetParent, but is positioned against the
    // viewport, so it would be left behind.
    document.body.innerHTML = `
      <div class="field"></div>
      <div class="list"></div>`;
    const field = document.querySelector('.field');
    const list = document.querySelector('.list');
    Object.defineProperty(list, 'offsetParent', {
      value: document.body,
      configurable: true,
    });
    expect(scrollCarriesPopover(document.body, field, list)).toBe(false);
    document.body.style.position = 'relative';
    expect(scrollCarriesPopover(document.body, field, list)).toBe(true);
    document.body.style.position = '';
  });

  test('closes the list when its containing block does not hold the field', () => {
    // A positioned host beside the field, for example a fixed toolbar inside
    // the scroller, does not move with the field.
    document.body.innerHTML = `
      <div class="scroller">
        <div class="field"></div>
        <div class="host" style="position: fixed"><div class="list"></div></div>
      </div>`;
    const scroller = document.querySelector('.scroller');
    const field = document.querySelector('.field');
    const list = document.querySelector('.list');
    Object.defineProperty(list, 'offsetParent', {
      value: document.querySelector('.host'),
    });
    expect(scrollCarriesPopover(scroller, field, list)).toBe(false);
  });

  test('removes its scroll listener when it unmounts', () => {
    const add = jest.spyOn(window, 'addEventListener');
    const remove = jest.spyOn(window, 'removeEventListener');
    const { unmount } = render(<ComboBox label="Hazard" items={items} />);
    const added = add.mock.calls.filter(([type]) => type === 'scroll');
    expect(added).toHaveLength(1);
    unmount();
    expect(remove).toHaveBeenCalledWith('scroll', added[0][1], true);
    add.mockRestore();
    remove.mockRestore();
  });

  test('scrolls the list back to its focused option', () => {
    document.body.innerHTML = `
      <div class="list">
        <div role="option"></div>
        <div role="option" data-focused="true"></div>
      </div>`;
    const list = document.querySelector('.list');
    const focused = list.lastElementChild;
    // The list shows 100px to 180px of the viewport.
    list.getBoundingClientRect = () => ({ top: 100 });
    Object.defineProperty(list, 'clientHeight', { value: 80 });
    list.scrollTop = 50;
    focused.getBoundingClientRect = () => ({ top: 120, bottom: 160 });
    keepFocusedOptionInView(list);
    expect(list.scrollTop).toBe(50);
    focused.getBoundingClientRect = () => ({ top: 70, bottom: 110 });
    keepFocusedOptionInView(list);
    expect(list.scrollTop).toBe(20);
    focused.getBoundingClientRect = () => ({ top: 170, bottom: 210 });
    keepFocusedOptionInView(list);
    expect(list.scrollTop).toBe(50);
  });
});

describe('suggestion list placement', () => {
  test('opens from the field edge that matches the page direction', () => {
    expect(getPhysicalPlacement('bottom start', 'ltr')).toBe('bottom left');
    expect(getPhysicalPlacement('bottom start', 'rtl')).toBe('bottom right');
    expect(getPhysicalPlacement('top start', 'rtl')).toBe('top right');
    expect(getPhysicalPlacement('top end', 'rtl')).toBe('top left');
  });
});
