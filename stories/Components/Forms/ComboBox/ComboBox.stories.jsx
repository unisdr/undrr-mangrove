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

// The marker follows the locale toolbar through the React Aria locale.
export const Required = {
  args: { required: true },
};

export const Optional = {
  args: { optional: true },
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

// Waits for the browser to run its scroll steps, which is when React Aria
// closes a list whose field scrolled.
const nextFrames = (view, count = 3) =>
  new Promise(resolve => {
    const step = left =>
      left ? view.requestAnimationFrame(() => step(left - 1)) : resolve();
    step(count);
  });

// True when the middle of an option, or another element, is inside the list
// and the dialog, so it is on screen and not clipped by either.
const isOptionVisible = (option, dialog) => {
  const box = option.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const hit = option.ownerDocument.elementFromPoint(x, y);
  const outer = dialog.getBoundingClientRect();
  return (
    option.contains(hit) &&
    y >= outer.top + dialog.clientTop &&
    y <= outer.top + dialog.clientTop + dialog.clientHeight
  );
};

// 320 by 180 CSS pixels is a 1280 by 720 window at 400% zoom (WCAG 1.4.10).
const ZOOM_400 = {
  zoom400: {
    name: '400% zoom (320 × 180)',
    styles: { width: '320px', height: '180px' },
    type: 'mobile',
  },
};

// At 400% zoom the dialog is too short for the field and two options. The
// list extends the dialog's scroll area, and the dialog scrolls when the
// field takes focus or an option is scrolled into view. The list stays open.
export const InShortDialogAtHighZoom = {
  name: 'In short dialog at 400% zoom',
  args: { items: moreHazards },
  render: args => InShortDialog.render(args),
  parameters: { viewport: { options: ZOOM_400 } },
  globals: { viewport: { value: 'zoom400', isRotated: false } },
  play: async ({ canvasElement, args }) => {
    const view = canvasElement.ownerDocument.defaultView;
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Open dialog' }));
    const dialog = canvasElement.querySelector('dialog');
    const input = within(dialog).getByRole('combobox');

    // Keyboard: focus the field, open the list, and reach every option in
    // turn. Each step waits for the previous one, so the loop awaits.
    input.focus();
    await userEvent.keyboard('{ArrowDown}');
    /* eslint-disable no-await-in-loop */
    for (const item of args.items) {
      await waitFor(() => {
        const id = input.getAttribute('aria-activedescendant');
        const option = id && canvasElement.ownerDocument.getElementById(id);
        expect(option).toHaveTextContent(item.label);
        expect(isOptionVisible(option, dialog)).toBe(true);
      });
      await nextFrames(view);
      expect(input).toHaveAttribute('aria-expanded', 'true');
      if (item !== args.items.at(-1)) await userEvent.keyboard('{ArrowDown}');
    }
    /* eslint-enable no-await-in-loop */
    await userEvent.keyboard('{Enter}');
    expect(input).toHaveValue(args.items.at(-1).label);

    // Pointer: open the list, then scroll the dialog, as someone does to see
    // the rest of the list. The list moves with the field and stays open.
    await userEvent.click(
      within(dialog).getByRole('button', { name: /Show suggested hazards/ })
    );
    const listbox = await within(dialog).findByRole('listbox');
    const popover = listbox.closest('.mg-combobox__popover');
    const field = dialog.querySelector('.mg-combobox__control');
    const gap = () =>
      popover.getBoundingClientRect().top - field.getBoundingClientRect().top;
    // React Aria and the fit can move the list for a few frames after it
    // opens. Measure once it holds still.
    let last;
    await waitFor(async () => {
      await nextFrames(view, 1);
      const current = gap();
      const settled = current === last;
      last = current;
      expect(settled).toBe(true);
    });
    const before = { gap: last, scrollTop: dialog.scrollTop };
    dialog.scrollTop = before.scrollTop > 0 ? 0 : dialog.scrollHeight;
    expect(dialog.scrollTop).not.toBe(before.scrollTop);
    await nextFrames(view);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(Math.abs(gap() - before.gap)).toBeLessThanOrEqual(1);
    const lastOption = within(listbox).getAllByRole('option').at(-1);
    lastOption.scrollIntoView({ block: 'nearest' });
    await nextFrames(view);
    expect(isOptionVisible(lastOption, dialog)).toBe(true);
    await userEvent.click(lastOption);
    expect(input).toHaveValue(args.items.at(-1).label);
  },
};

// At 400% zoom the Drawer body scrolls and is too short for the field and two
// options. The list is hosted in the body, so it extends the body's scroll
// area, moves with the field and stays open while the body scrolls. It is
// short enough that the field stays in view beside it.
export const InDrawerAtHighZoom = {
  name: 'In drawer at 400% zoom',
  args: { items: moreHazards },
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
          <p>Choose the hazard this event covers.</p>
          <div ref={setHost}>
            <ComboBox {...args} popoverContainer={host} />
          </div>
          <p>The list of suggestions moves with the field.</p>
        </Drawer>
      </>
    );
  },
  parameters: { viewport: { options: ZOOM_400 } },
  globals: { viewport: { value: 'zoom400', isRotated: false } },
  play: async ({ canvasElement, args }) => {
    const view = canvasElement.ownerDocument.defaultView;
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Open drawer' }));
    const drawer = await canvas.findByRole('dialog', {
      name: 'Choose a hazard',
    });
    const body = drawer.querySelector('.mg-drawer__body');
    const input = within(drawer).getByRole('combobox');
    // Wait for the drawer to finish sliding in.
    await waitFor(() => expect(drawer.getAnimations()).toHaveLength(0));
    // The body must scroll for this story to test anything.
    await waitFor(() =>
      expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    );

    // Keyboard: focus the field, open the list, and reach every option.
    input.focus();
    await userEvent.keyboard('{ArrowDown}');
    /* eslint-disable no-await-in-loop */
    for (const item of args.items) {
      await waitFor(() => {
        const id = input.getAttribute('aria-activedescendant');
        const option = id && canvasElement.ownerDocument.getElementById(id);
        expect(option).toHaveTextContent(item.label);
        expect(isOptionVisible(option, body)).toBe(true);
        // The list leaves room for the field, so the body does not scroll
        // the field out of view to show the option.
        expect(isOptionVisible(input, body)).toBe(true);
      });
      await nextFrames(view);
      expect(input).toHaveAttribute('aria-expanded', 'true');
      if (item !== args.items.at(-1)) await userEvent.keyboard('{ArrowDown}');
    }
    /* eslint-enable no-await-in-loop */
    await userEvent.keyboard('{Enter}');
    expect(input).toHaveValue(args.items.at(-1).label);

    // Pointer: open the list with the button, then scroll the body. The list
    // moves with the field and stays open.
    await userEvent.click(
      within(drawer).getByRole('button', { name: /Show suggested hazards/ })
    );
    const listbox = await within(drawer).findByRole('listbox');
    const popover = listbox.closest('.mg-combobox__popover');
    const field = drawer.querySelector('.mg-combobox__control');
    const gap = () =>
      popover.getBoundingClientRect().top - field.getBoundingClientRect().top;
    let last;
    await waitFor(async () => {
      await nextFrames(view, 1);
      const current = gap();
      const settled = current === last;
      last = current;
      expect(settled).toBe(true);
    });
    const before = { gap: last, scrollTop: body.scrollTop };
    body.scrollTop = before.scrollTop > 0 ? 0 : body.scrollHeight;
    expect(body.scrollTop).not.toBe(before.scrollTop);
    await nextFrames(view);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(Math.abs(gap() - before.gap)).toBeLessThanOrEqual(1);
    const lastOption = within(listbox).getAllByRole('option').at(-1);
    lastOption.scrollIntoView({ block: 'nearest' });
    await nextFrames(view);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(isOptionVisible(lastOption, body)).toBe(true);
    await userEvent.click(lastOption);
    expect(input).toHaveValue(args.items.at(-1).label);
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
