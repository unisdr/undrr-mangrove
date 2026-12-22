import {
  mgDialog,
  mgDialogClose,
  mgDialogDestroy,
  mgDialogOpen,
} from '../../../assets/js/dialog';

const transactional = `<div data-mg-dialog="transactional" id="edit"><button type="button" data-mg-dialog-trigger hidden>Edit</button><div data-mg-dialog-content hidden><header class="mg-dialog__header"><h2 id="edit-title" data-mg-dialog-title>Edit settings</h2><button type="button" data-mg-dialog-close hidden>Close</button></header><div class="mg-dialog__body"><label for="name">Name</label><input id="name"></div><footer class="mg-dialog__footer"><button type="button" data-mg-dialog-close hidden>Cancel</button></footer></div></div>`;
const reading = `<div data-mg-dialog id="read"><button type="button" data-mg-dialog-trigger hidden>Read</button><details data-mg-dialog-fallback><summary>Read</summary><div data-mg-dialog-content><header class="mg-dialog__header"><h2 id="read-title" tabindex="-1" data-mg-dialog-title data-mg-dialog-initial-focus>Case study</h2><button type="button" data-mg-dialog-close hidden>Close</button></header><p>Optional reading</p></div></details></div>`;

let show;
let close;
beforeEach(() => {
  show = HTMLDialogElement.prototype.showModal;
  close = HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});
afterEach(() => {
  mgDialogDestroy();
  document.body.innerHTML = '';
  HTMLDialogElement.prototype.showModal = show;
  HTMLDialogElement.prototype.close = close;
  for (const name of ['overflow', 'overflow-x', 'overflow-y'])
    document.documentElement.style.removeProperty(name);
});

const setup = markup => {
  document.body.innerHTML = `<button id="opener">Open</button><button id="other">Other</button>${markup}`;
  mgDialog();
  return document.querySelector('[data-mg-dialog]');
};
const dialog = () => document.querySelector('dialog');
const locked = () => document.documentElement.style.overflow === 'hidden';

describe.each([
  ['transactional', transactional, 'name'],
  ['reading', reading, 'read-title'],
])('mgDialogOpen in %s mode', (mode, markup, initial) => {
  test('opens like a trigger click and returns focus to the focused element', () => {
    const root = setup(markup);
    const opener = document.getElementById('opener');
    opener.focus();
    const events = [];
    root.addEventListener('mg-dialog:close', event =>
      events.push(event.detail.reason)
    );
    expect(mgDialogOpen(root)).toBe(true);
    expect(dialog().open).toBe(true);
    expect(locked()).toBe(true);
    // The mode's own starting focus.
    expect(document.activeElement.id).toBe(initial);
    expect(mgDialogClose(root)).toBe(true);
    expect(locked()).toBe(false);
    expect(document.activeElement).toBe(opener);
    expect(events).toEqual(['programmatic']);
  });

  test('returnFocus overrides the focused element', () => {
    const root = setup(markup);
    document.getElementById('opener').focus();
    const other = document.getElementById('other');
    mgDialogOpen(root, { returnFocus: other });
    mgDialogClose(root);
    expect(document.activeElement).toBe(other);
  });

  test('with nothing focused, focus returns to the trigger', () => {
    const root = setup(markup);
    document.activeElement?.blur();
    mgDialogOpen(root);
    mgDialogClose(root);
    expect(document.activeElement).toBe(
      root.querySelector('[data-mg-dialog-trigger]')
    );
  });

  test('opening an open dialog does nothing', () => {
    const root = setup(markup);
    const opener = document.getElementById('opener');
    opener.focus();
    mgDialogOpen(root);
    const focused = document.activeElement;
    // A second call neither moves focus nor replaces the return target.
    expect(
      mgDialogOpen(root, { returnFocus: document.getElementById('other') })
    ).toBe(true);
    expect(document.activeElement).toBe(focused);
    mgDialogClose(root);
    expect(locked()).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  test('is safe before init and after destroy', () => {
    document.body.innerHTML = markup;
    const root = document.querySelector('[data-mg-dialog]');
    expect(mgDialogOpen(root)).toBe(false);
    expect(mgDialogOpen(null)).toBe(false);
    expect(mgDialogOpen(undefined)).toBe(false);
    expect(document.querySelector('dialog')).toBeNull();
    mgDialog(root);
    mgDialogDestroy(root);
    expect(mgDialogOpen(root)).toBe(false);
    expect(document.querySelector('dialog')).toBeNull();
    expect(locked()).toBe(false);
  });
});

test('the trigger still opens and returns focus to itself', () => {
  const root = setup(transactional);
  const trigger = root.querySelector('[data-mg-dialog-trigger]');
  trigger.click();
  expect(dialog().open).toBe(true);
  mgDialogClose(root);
  expect(document.activeElement).toBe(trigger);
});
