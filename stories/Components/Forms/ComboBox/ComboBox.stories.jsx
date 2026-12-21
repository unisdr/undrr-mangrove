import { useRef, useState } from 'react';
import { I18nProvider } from 'react-aria-components';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { resolveLanguage } from '../../../../.storybook/language';
import ComboBox from './ComboBox';
import { Drawer } from '../../Navigation/Drawer/Drawer';
import '../../../assets/scss/combo-box.scss';

const hazards = [
  { id: 'cyclone', label: 'Tropical cyclone' },
  { id: 'drought', label: 'Drought' },
  { id: 'flood', label: 'Flood' },
];

const moreHazards = [
  ...hazards,
  { id: 'earthquake', label: 'Earthquake' },
  { id: 'wildfire', label: 'Wildfire' },
];

export default {
  title: 'Components/Forms/ComboBox',
  component: ComboBox,
  decorators: [
    (Story, { globals }) => (
      <I18nProvider locale={resolveLanguage(globals).lang}>
        <Story />
      </I18nProvider>
    ),
  ],
  args: {
    label: 'Hazard type',
    placeholder: 'Search hazards',
    items: hazards,
    openButtonLabel: 'Show suggested hazards',
  },
};

export const Default = {};

export const CustomValue = {
  args: { allowsCustomValue: true },
};

export const Invalid = {
  args: { error: true, errorText: 'Choose a hazard type.' },
};

export const Disabled = {
  args: { disabled: true },
};

export const InDrawer = {
  render: args => {
    const [open, setOpen] = useState(false);
    const [host, setHost] = useState(null);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open drawer
        </button>
        <Drawer
          isOpen={open}
          onClose={() => setOpen(false)}
          title="Choose a hazard"
        >
          <div ref={setHost}>
            <ComboBox {...args} popoverContainer={host} />
          </div>
        </Drawer>
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Open drawer' }));
    const drawer = await canvas.findByRole('dialog', {
      name: 'Choose a hazard',
    });
    await userEvent.click(
      within(drawer).getByRole('button', { name: /Show suggested hazards/ })
    );
    const listbox = await within(drawer).findByRole('listbox');
    const popover = listbox.closest('.mg-combobox__popover');
    const field = drawer.querySelector('.mg-combobox__control');
    // With room below, the list opens below the field at its full height.
    await waitFor(() => {
      expect(popover.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        field.getBoundingClientRect().bottom
      );
      expect(popover.clientHeight).toBe(popover.scrollHeight);
    });
  },
};

// A short modal <dialog> scrolls on its own. With the field at its bottom
// edge, the list flips above the field or shrinks so it stays visible.
export const InShortDialog = {
  args: { items: moreHazards },
  render: args => {
    const dialogRef = useRef(null);
    const [host, setHost] = useState(null);
    return (
      <>
        <button type="button" onClick={() => dialogRef.current.showModal()}>
          Open dialog
        </button>
        <dialog
          ref={dialogRef}
          aria-labelledby="combobox-dialog-title"
          style={{ blockSize: '20rem', inlineSize: '22rem', overflow: 'auto' }}
        >
          <h2 id="combobox-dialog-title">Edit hazard settings</h2>
          <p>Choose the hazard this event covers.</p>
          <p>
            The list of suggestions opens above the field when there is more
            room there.
          </p>
          <div ref={setHost}>
            <ComboBox {...args} popoverContainer={host} />
          </div>
        </dialog>
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Open dialog' }));
    const dialog = canvasElement.querySelector('dialog');
    dialog.scrollTop = dialog.scrollHeight;
    const scrollHeight = dialog.scrollHeight;
    await userEvent.click(
      within(dialog).getByRole('button', { name: /Show suggested hazards/ })
    );
    const listbox = await within(dialog).findByRole('listbox');
    const popover = listbox.closest('.mg-combobox__popover');
    await waitFor(() => {
      const outer = dialog.getBoundingClientRect();
      const inner = popover.getBoundingClientRect();
      expect(inner.top).toBeGreaterThanOrEqual(outer.top + dialog.clientTop);
      expect(inner.bottom).toBeLessThanOrEqual(
        outer.top + dialog.clientTop + dialog.clientHeight
      );
    });
    // The open list adds no scroll range to the dialog.
    expect(dialog.scrollHeight).toBe(scrollHeight);
  },
};

// A right-to-left page whose React Aria locale is still left to right, as in
// a Drupal page without an I18nProvider. The list lines up with the field's
// inline start edge, its right edge, and stays inside the dialog.
export const InShortDialogRightToLeft = {
  name: 'In short dialog, right to left',
  args: { items: moreHazards },
  render: args => (
    <I18nProvider locale="en-GB">
      <div dir="rtl">{InShortDialog.render(args)}</div>
    </I18nProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Open dialog' }));
    const dialog = canvasElement.querySelector('dialog');
    await userEvent.click(
      within(dialog).getByRole('button', { name: /Show suggested hazards/ })
    );
    const listbox = await within(dialog).findByRole('listbox');
    const popover = listbox.closest('.mg-combobox__popover');
    const field = dialog.querySelector('.mg-combobox__control');
    await waitFor(() => {
      const list = popover.getBoundingClientRect();
      const anchor = field.getBoundingClientRect();
      const outer = dialog.getBoundingClientRect();
      const left = outer.left + dialog.clientLeft;
      expect(Math.abs(list.right - anchor.right)).toBeLessThanOrEqual(1);
      expect(list.left).toBeGreaterThanOrEqual(left - 1);
      expect(list.right).toBeLessThanOrEqual(left + dialog.clientWidth + 1);
    });
    expect(getComputedStyle(listbox).direction).toBe('rtl');
  },
};

export const Controlled = {
  render: args => {
    const [inputValue, setInputValue] = useState('');
    return (
      <ComboBox
        {...args}
        inputValue={inputValue}
        onInputChange={setInputValue}
      />
    );
  },
};
