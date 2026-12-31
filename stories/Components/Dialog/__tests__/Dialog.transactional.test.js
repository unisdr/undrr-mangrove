import { axe } from 'jest-axe';
import {
  mgDialog,
  mgDialogClose,
  mgDialogDestroy,
} from '../../../assets/js/dialog';

function edit(id = 'edit') {
  return `<div data-mg-dialog="transactional"><a href="/settings/edit" data-mg-dialog-trigger>Edit settings</a><div data-mg-dialog-content hidden><header class="mg-dialog__header"><h2 id="${id}" class="mg-dialog__title" data-mg-dialog-title>Edit settings</h2><button type="button" data-mg-dialog-close hidden>Close</button></header><form action="/settings/edit" method="post"><div class="mg-dialog__body"><label for="${id}-name">Instance name</label><input id="${id}-name" name="name" value="Delta"></div><footer class="mg-dialog__footer"><button type="button" data-mg-dialog-close hidden>Cancel</button><button type="submit">Save changes</button></footer></form></div></div>`;
}
function destructive() {
  return `<div data-mg-dialog="transactional" data-mg-dialog-destructive><button type="button" data-mg-dialog-trigger hidden>Delete</button><div data-mg-dialog-content hidden><header class="mg-dialog__header"><h2 id="delete" data-mg-dialog-title>Delete this event?</h2><button type="button" data-mg-dialog-close hidden>Close</button></header><div class="mg-dialog__body"><p id="delete-description" data-mg-dialog-description>This permanently deletes the event.</p></div><footer class="mg-dialog__footer"><button type="button" data-mg-dialog-close hidden>Cancel</button><button type="button" data-delete>Delete event</button></footer></div></div>`;
}
function reading() {
  return `<div data-mg-dialog><button type="button" data-mg-dialog-trigger hidden>Read</button><details data-mg-dialog-fallback><summary>Read</summary><div data-mg-dialog-content><header class="mg-dialog__header"><h2 id="read" tabindex="-1" data-mg-dialog-title data-mg-dialog-initial-focus>Case study</h2><button type="button" data-mg-dialog-close hidden>Close</button></header><p>Optional reading</p></div></details></div>`;
}

let show;
let close;
let resizeObserver;
beforeEach(() => {
  document.body.innerHTML = edit();
  resizeObserver = window.ResizeObserver;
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
  HTMLDialogElement.prototype.showModal = show;
  HTMLDialogElement.prototype.close = close;
  window.ResizeObserver = resizeObserver;
  for (const name of ['overflow', 'overflow-x', 'overflow-y'])
    document.documentElement.style.removeProperty(name);
});

const root = () => document.querySelector('[data-mg-dialog]');
const trigger = () => document.querySelector('[data-mg-dialog-trigger]');
const dialog = () => document.querySelector('dialog');
const closes = () => document.querySelectorAll('[data-mg-dialog-close]');
const escape = (target = document.activeElement) => {
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
};
const record = ({ block = false } = {}) => {
  const events = [];
  root().addEventListener('mg-dialog:beforeclose', event => {
    events.push(event);
    if (block) event.preventDefault();
  });
  return events;
};
const closed = () => {
  const events = [];
  root().addEventListener('mg-dialog:close', event => events.push(event));
  return events;
};
const reasons = events =>
  events.map(({ detail }) =>
    detail.source ? [detail.reason, detail.source] : detail.reason
  );
const click = (element, init = {}) => {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  element.dispatchEvent(event);
  return event;
};

describe('no-JS and incomplete markup', () => {
  test('before enhancement the content is hidden and only the fallback link shows', () => {
    expect(document.querySelector('[data-mg-dialog-content]')).toHaveAttribute(
      'hidden'
    );
    expect(trigger()).toHaveAttribute('href', '/settings/edit');
    expect(trigger()).not.toHaveAttribute('hidden');
  });

  test.each([
    '[data-mg-dialog-close]',
    '[data-mg-dialog-title]',
    '[data-mg-dialog-trigger]',
  ])('incomplete %s markup is left as authored', selector => {
    document.querySelectorAll(selector).forEach(element => element.remove());
    mgDialog();
    expect(dialog()).toBeNull();
    expect(document.querySelector('[data-mg-dialog-content]')).toHaveAttribute(
      'hidden'
    );
  });

  test('a disclosure fallback is refused rather than showing a half-dialog', () => {
    const details = document.createElement('details');
    details.setAttribute('data-mg-dialog-fallback', '');
    root().append(details);
    mgDialog();
    expect(dialog()).toBeNull();
  });

  test('unsupported native dialog keeps the link and hidden content', () => {
    HTMLDialogElement.prototype.showModal = undefined;
    mgDialog();
    expect(dialog()).toBeNull();
    expect(trigger()).toHaveAttribute('href', '/settings/edit');
    expect(document.querySelector('[data-mg-dialog-content]').hidden).toBe(
      true
    );
  });
});

describe('opening', () => {
  test('a plain click on the link opens the modal instead of navigating', () => {
    mgDialog();
    const event = click(trigger());
    expect(event.defaultPrevented).toBe(true);
    expect(dialog().open).toBe(true);
    expect(dialog()).toHaveClass('mg-dialog', 'mg-dialog--transactional');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(document.documentElement.style.overflow).toBe('hidden');
  });

  test.each([
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
    { button: 1 },
  ])('a modified click %p keeps the link behaviour', init => {
    mgDialog();
    const event = click(trigger(), init);
    expect(event.defaultPrevented).toBe(false);
    expect(dialog().open).toBe(false);
  });

  test.each([{ ctrlKey: true }, { shiftKey: true }])(
    'a button trigger has no link to keep, so a modified click %p still opens',
    init => {
      document.body.innerHTML = destructive();
      mgDialog();
      click(trigger(), init);
      expect(dialog().open).toBe(true);
    }
  );

  test('an edit dialog keeps dialog semantics and focuses the first field', () => {
    mgDialog();
    click(trigger());
    expect(dialog()).not.toHaveAttribute('role');
    expect(dialog()).toHaveAttribute('aria-labelledby', 'edit');
    expect(document.activeElement).toBe(document.getElementById('edit-name'));
  });

  test('an authored initial focus target wins', () => {
    document
      .querySelector('h2')
      .setAttribute('data-mg-dialog-initial-focus', '');
    document.querySelector('h2').tabIndex = -1;
    mgDialog();
    click(trigger());
    expect(document.activeElement).toBe(document.querySelector('h2'));
  });

  test('showModal failure follows the link to its fallback page', () => {
    HTMLDialogElement.prototype.showModal = () => {
      throw new Error('inactive');
    };
    mgDialog();
    const followed = [];
    trigger().addEventListener('click', event => {
      followed.push(event.defaultPrevented);
      // jsdom cannot navigate; a browser would follow the link here.
      event.preventDefault();
    });
    click(trigger());
    // The restored link's own click runs first, inside the intercepted one,
    // and nothing prevents it.
    expect(followed).toEqual([false, true]);
    expect(dialog()).toBeNull();
    expect(document.documentElement.style.overflow).toBe('');
  });
});

describe('alertdialog', () => {
  beforeEach(() => {
    document.body.innerHTML = destructive();
  });

  test('a marked destructive confirmation uses alertdialog and its description', () => {
    mgDialog();
    trigger().click();
    expect(dialog()).toHaveAttribute('role', 'alertdialog');
    expect(dialog()).toHaveAttribute('aria-describedby', 'delete-description');
  });

  test('focus starts on the least destructive action (footer Cancel)', () => {
    mgDialog();
    trigger().click();
    expect(document.activeElement).toHaveTextContent('Cancel');
    expect(document.activeElement).toBe(closes()[1]);
  });

  test('the destructive confirmation has no axe violations', async () => {
    mgDialog();
    trigger().click();
    expect(await axe(dialog())).toHaveNoViolations();
  });
});

describe('beforeclose', () => {
  test.each([
    ['escape', () => escape()],
    ['close-button', () => closes()[0].click()],
    ['close-button', () => closes()[1].click()],
    ['programmatic', () => mgDialogClose(root())],
  ])(
    '%s fires a cancellable event that keeps the dialog open',
    (reason, act) => {
      mgDialog();
      click(trigger());
      const events = record({ block: true });
      act();
      expect(events).toHaveLength(1);
      expect(events[0].detail.reason).toBe(reason);
      expect(events[0].cancelable).toBe(true);
      expect(events[0].bubbles).toBe(true);
      expect(dialog().open).toBe(true);
      expect(document.documentElement.style.overflow).toBe('hidden');
    }
  );

  test.each([
    ['escape', () => escape()],
    ['close-button', () => closes()[1].click()],
    ['programmatic', () => mgDialogClose(root())],
  ])('%s closes and returns focus when not prevented', (reason, act) => {
    mgDialog();
    trigger().focus();
    click(trigger());
    const events = record();
    act();
    expect(events.map(event => event.detail.reason)).toEqual([reason]);
    expect(dialog().open).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(document.documentElement.style.overflow).toBe('');
  });

  test('a Close button is reported as the event source', () => {
    mgDialog();
    click(trigger());
    const events = record({ block: true });
    closes()[1].click();
    expect(events[0].detail.source).toBe(closes()[1]);
  });

  test('mgDialogClose reports whether the dialog closed', () => {
    mgDialog();
    click(trigger());
    let block = true;
    root().addEventListener('mg-dialog:beforeclose', event => {
      if (block) event.preventDefault();
    });
    expect(mgDialogClose(root())).toBe(false);
    block = false;
    expect(mgDialogClose(root())).toBe(true);
    expect(mgDialogClose(document.createElement('div'))).toBe(false);
  });

  test('the keydown is cancelled so Escape never becomes a native close request', () => {
    mgDialog();
    click(trigger());
    const events = record({ block: true });
    expect(escape().defaultPrevented).toBe(true);
    // Repeated presses keep asking; none can bypass the listener.
    expect(escape().defaultPrevented).toBe(true);
    expect(escape().defaultPrevented).toBe(true);
    expect(events).toHaveLength(3);
    expect(dialog().open).toBe(true);
  });

  test('an Escape handled by a delegated ancestor listener (React) does not close', () => {
    // React and other delegating libraries listen on a container above the
    // dialog, so their handlers run after listeners on the dialog itself.
    const container = document.createElement('div');
    document.body.append(container);
    container.append(root());
    container.addEventListener('keydown', event => {
      if (event.key === 'Escape') event.preventDefault();
    });
    mgDialog();
    click(trigger());
    const events = record();
    escape(document.getElementById('edit-name'));
    expect(events).toHaveLength(0);
    expect(dialog().open).toBe(true);
  });

  test('Escape is left alone while the dialog is closed and after destroy', () => {
    mgDialog();
    expect(escape(document.body).defaultPrevented).toBe(false);
    click(trigger());
    mgDialogDestroy();
    expect(escape(document.body).defaultPrevented).toBe(false);
  });

  test('mgDialogClose inside a beforeclose listener closes once without asking again', () => {
    mgDialog();
    click(trigger());
    const events = record();
    const done = closed();
    root().addEventListener('mg-dialog:beforeclose', event => {
      event.preventDefault();
      mgDialogClose(root());
    });
    expect(mgDialogClose(root())).toBe(true);
    expect(events).toHaveLength(1);
    expect(dialog().open).toBe(false);
    expect(reasons(done)).toEqual(['programmatic']);
    expect(document.documentElement.style.overflow).toBe('');
  });

  test('an Escape already handled by a child widget does not close', () => {
    mgDialog();
    click(trigger());
    const events = record();
    const input = document.getElementById('edit-name');
    input.addEventListener('keydown', event => event.preventDefault(), {
      once: true,
    });
    escape(input);
    expect(events).toHaveLength(0);
    expect(dialog().open).toBe(true);
  });

  test('Escape during IME composition does not close', () => {
    mgDialog();
    click(trigger());
    const event = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
      isComposing: true,
    });
    document.activeElement.dispatchEvent(event);
    expect(dialog().open).toBe(true);
  });

  test('a native cancel (for example Android back) is held for beforeclose', () => {
    mgDialog();
    click(trigger());
    const events = record({ block: true });
    const cancel = new Event('cancel', { cancelable: true });
    dialog().dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(events[0].detail.reason).toBe('escape');
    expect(dialog().open).toBe(true);
  });

  test('a non-cancellable native cancel is not offered to beforeclose', () => {
    mgDialog();
    click(trigger());
    const events = record({ block: true });
    dialog().dispatchEvent(new Event('cancel', { cancelable: false }));
    expect(events).toHaveLength(0);
  });

  test('a close that bypasses beforeclose still releases the lock and keeps form state', () => {
    mgDialog();
    trigger().focus();
    click(trigger());
    const input = document.getElementById('edit-name');
    input.value = 'Edited';
    dialog().close();
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger());
    click(trigger());
    expect(document.getElementById('edit-name').value).toBe('Edited');
  });

  test('a listener that closes the dialog itself is respected', () => {
    mgDialog();
    click(trigger());
    root().addEventListener(
      'mg-dialog:beforeclose',
      event => {
        event.preventDefault();
        dialog().close();
      },
      { once: true }
    );
    expect(mgDialogClose(root())).toBe(true);
    expect(document.documentElement.style.overflow).toBe('');
  });
});

describe('backdrop', () => {
  const outside = () => {
    dialog().getBoundingClientRect = () => ({
      left: 10,
      top: 10,
      right: 100,
      bottom: 100,
    });
    const event = type =>
      new MouseEvent(type, { bubbles: true, clientX: 0, clientY: 0 });
    dialog().dispatchEvent(event('pointerdown'));
    dialog().dispatchEvent(event('click'));
  };

  test('transactional mode ignores backdrop presses', () => {
    mgDialog();
    click(trigger());
    const events = record();
    outside();
    expect(dialog().open).toBe(true);
    expect(events).toHaveLength(0);
  });

  test('the reading mode on the same page keeps backdrop dismiss', () => {
    document.body.innerHTML = reading();
    mgDialog();
    trigger().click();
    outside();
    expect(dialog().open).toBe(false);
  });
});

describe('close event', () => {
  test.each([
    ['escape', () => escape(), null],
    ['close-button', () => closes()[1].click(), 1],
    ['programmatic', () => mgDialogClose(root()), null],
  ])(
    'transactional %s fires one non-cancellable close after the dialog closed',
    (reason, act, button) => {
      mgDialog();
      trigger().focus();
      click(trigger());
      const events = [];
      root().addEventListener('mg-dialog:close', event => {
        events.push({
          event,
          open: dialog().open,
          focus: document.activeElement,
          lock: document.documentElement.style.overflow,
        });
      });
      act();
      expect(events).toHaveLength(1);
      const [{ event, open, focus, lock }] = events;
      expect(event.cancelable).toBe(false);
      expect(event.bubbles).toBe(true);
      expect(event.detail.reason).toBe(reason);
      if (button !== null) expect(event.detail.source).toBe(closes()[button]);
      else expect(event.detail).not.toHaveProperty('source');
      // The dialog is closed, the lock released and focus returned first.
      expect(open).toBe(false);
      expect(lock).toBe('');
      expect(focus).toBe(trigger());
    }
  );

  test('no close event when beforeclose is cancelled', () => {
    mgDialog();
    click(trigger());
    record({ block: true });
    const events = closed();
    escape();
    closes()[0].click();
    mgDialogClose(root());
    expect(events).toHaveLength(0);
  });

  test('no close event when the dialog never opened', () => {
    mgDialog();
    const events = closed();
    expect(mgDialogClose(root())).toBe(true);
    dialog().dispatchEvent(new Event('close'));
    mgDialogDestroy();
    expect(events).toHaveLength(0);
  });

  test('destroying an open dialog does not announce a close', () => {
    mgDialog();
    click(trigger());
    const events = closed();
    mgDialogDestroy();
    expect(events).toHaveLength(0);
  });

  test('a non-cancellable native cancel closes with reason escape', () => {
    mgDialog();
    click(trigger());
    const events = closed();
    dialog().dispatchEvent(new Event('cancel', { cancelable: false }));
    dialog().close();
    expect(reasons(events)).toEqual(['escape']);
  });

  test('a close the module did not start is reported as native', () => {
    mgDialog();
    click(trigger());
    const events = closed();
    dialog().close();
    expect(reasons(events)).toEqual(['native']);
  });

  test('a form reset in the close listener clears the edit for the next open', () => {
    mgDialog();
    click(trigger());
    root().addEventListener('mg-dialog:close', () =>
      root().querySelector('form').reset()
    );
    document.getElementById('edit-name').value = 'Edited';
    closes()[1].click();
    click(trigger());
    expect(document.getElementById('edit-name').value).toBe('Delta');
  });

  test('a queued close followed by an immediate reopen still announces once', () => {
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    mgDialog();
    click(trigger());
    const events = closed();
    mgDialogClose(root());
    click(trigger());
    dialog().dispatchEvent(new Event('close'));
    expect(reasons(events)).toEqual(['programmatic']);
  });

  describe('reading mode', () => {
    beforeEach(() => {
      document.body.innerHTML = reading();
    });

    test.each([
      ['close-button', () => closes()[0].click()],
      ['programmatic', () => mgDialogClose(root())],
      [
        'escape',
        () => {
          dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
          dialog().close();
        },
      ],
      [
        'backdrop',
        () => {
          dialog().getBoundingClientRect = () => ({
            left: 10,
            top: 10,
            right: 100,
            bottom: 100,
          });
          for (const type of ['pointerdown', 'click'])
            dialog().dispatchEvent(
              new MouseEvent(type, { bubbles: true, clientX: 0, clientY: 0 })
            );
        },
      ],
    ])('%s fires one close event after closing', (reason, act) => {
      mgDialog();
      trigger().click();
      const events = closed();
      act();
      expect(dialog().open).toBe(false);
      expect(events.map(event => event.detail.reason)).toEqual([reason]);
      expect(events[0].cancelable).toBe(false);
      if (reason === 'close-button')
        expect(events[0].detail.source).toBe(closes()[0]);
    });

    test('a cancel that another listener prevented leaves no stale escape reason', () => {
      mgDialog();
      trigger().click();
      const events = closed();
      dialog().addEventListener('cancel', event => event.preventDefault(), {
        once: true,
      });
      dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
      expect(dialog().open).toBe(true);
      dialog().close();
      expect(reasons(events)).toEqual(['native']);
    });

    test('an open transactional dialog elsewhere leaves reading Escape native', () => {
      document.body.innerHTML = edit() + reading();
      mgDialog();
      document.querySelectorAll('[data-mg-dialog-trigger]')[1].click();
      expect(escape().defaultPrevented).toBe(false);
    });

    test('destroying an open reading dialog announces nothing', () => {
      mgDialog();
      trigger().click();
      const events = closed();
      mgDialogDestroy();
      expect(events).toHaveLength(0);
    });
  });
});

// The reading dialog's only behaviour changes in this release are the
// mg-dialog:close event above and the short-viewport rule in dialog.scss,
// which unpins its sticky header at 30rem tall or less (browser gate).
describe('reading mode keeps its behaviour', () => {
  beforeEach(() => {
    document.body.innerHTML = reading();
  });

  test('no role, no description, no footer state and no beforeclose', () => {
    mgDialog();
    const events = record({ block: true });
    trigger().click();
    expect(dialog()).not.toHaveAttribute('role');
    expect(dialog()).not.toHaveAttribute('aria-describedby');
    expect(dialog().className).toBe('mg-dialog');
    expect(document.activeElement).toBe(document.getElementById('read'));
    closes()[0].click();
    expect(events).toHaveLength(0);
    expect(dialog().open).toBe(false);
  });

  test('Escape is left to the native cancel path', () => {
    mgDialog();
    trigger().click();
    expect(escape().defaultPrevented).toBe(false);
    const cancel = new Event('cancel', { cancelable: true });
    dialog().dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(false);
  });

  test('mgDialogClose dismisses a reading dialog without an event', () => {
    mgDialog();
    const events = record({ block: true });
    trigger().click();
    expect(mgDialogClose(root())).toBe(true);
    expect(dialog().open).toBe(false);
    expect(events).toHaveLength(0);
  });

  test.each(['', 'reading', 'TRANSACTIONALX'])(
    'the value %p stays a reading dialog with its disclosure fallback',
    value => {
      root().setAttribute('data-mg-dialog', value);
      mgDialog();
      expect(dialog().className).toBe('mg-dialog');
      expect(document.querySelector('details')).toHaveAttribute('hidden');
    }
  );

  test('a reading root with the destructive marker still has no alertdialog role', () => {
    root().setAttribute('data-mg-dialog-destructive', '');
    mgDialog();
    trigger().click();
    expect(dialog()).not.toHaveAttribute('role');
  });
});

describe('sticky header and footer', () => {
  test('both pin only while together they use at most half the height', () => {
    let notify;
    const observe = jest.fn();
    const disconnect = jest.fn();
    window.ResizeObserver = class {
      constructor(callback) {
        notify = callback;
      }
      observe = observe;
      disconnect = disconnect;
    };
    mgDialog();
    const modal = dialog();
    const header = modal.querySelector('.mg-dialog__header');
    const footer = modal.querySelector('.mg-dialog__footer');
    expect(observe.mock.calls.map(([element]) => element)).toEqual([
      modal,
      header,
      footer,
    ]);
    let available = 600;
    Object.defineProperty(modal, 'clientHeight', { get: () => available });
    header.getBoundingClientRect = () => ({ height: 76 });
    footer.getBoundingClientRect = () => ({ height: 80 });
    click(trigger());
    expect(modal).toHaveClass('mg-dialog--sticky-header');
    expect(modal).toHaveClass('mg-dialog--sticky-footer');
    modal.scrollTop = 40;
    const focused = document.activeElement;
    // 400% zoom on 1280x720 leaves about 148px of dialog height.
    available = 148;
    notify();
    expect(modal).not.toHaveClass('mg-dialog--sticky-header');
    expect(modal).not.toHaveClass('mg-dialog--sticky-footer');
    expect(modal.scrollTop).toBe(40);
    expect(document.activeElement).toBe(focused);
    mgDialogDestroy();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  test('without ResizeObserver both stay in normal flow', () => {
    window.ResizeObserver = undefined;
    mgDialog();
    click(trigger());
    expect(dialog()).not.toHaveClass('mg-dialog--sticky-header');
    expect(dialog()).not.toHaveClass('mg-dialog--sticky-footer');
  });
});

describe('lifecycle', () => {
  test('destroy restores the same nodes, hidden states and link, without beforeclose', () => {
    const input = document.getElementById('edit-name');
    mgDialog();
    mgDialog();
    expect(document.querySelectorAll('dialog')).toHaveLength(1);
    click(trigger());
    input.value = 'Edited';
    const events = record({ block: true });
    mgDialogDestroy();
    expect(events).toHaveLength(0);
    expect(dialog()).toBeNull();
    expect(document.querySelector('[data-mg-dialog-content]').hidden).toBe(
      true
    );
    expect(document.getElementById('edit-name')).toBe(input);
    expect(input.value).toBe('Edited');
    expect([...closes()].every(button => button.hidden)).toBe(true);
    expect(trigger()).not.toHaveAttribute('aria-haspopup');
    expect(document.activeElement).toBe(trigger());
    expect(document.documentElement.style.overflow).toBe('');
    expect(mgDialogClose(root())).toBe(false);
  });

  test('a hidden button trigger is hidden again on destroy', () => {
    document.body.innerHTML = destructive();
    mgDialog();
    expect(trigger().hidden).toBe(false);
    mgDialogDestroy();
    expect(trigger().hidden).toBe(true);
  });

  test('queued native close followed by immediate reopen does not leak its lock', () => {
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    mgDialog();
    click(trigger());
    mgDialogClose(root());
    click(trigger());
    dialog().dispatchEvent(new Event('close'));
    expect(document.documentElement.style.overflow).toBe('hidden');
    mgDialogClose(root());
    expect(document.documentElement.style.overflow).toBe('');
  });

  test('a transactional and a reading dialog share one scroll lock', () => {
    document.body.innerHTML = edit() + reading();
    mgDialog();
    const [editTrigger, readTrigger] = document.querySelectorAll(
      '[data-mg-dialog-trigger]'
    );
    click(editTrigger);
    readTrigger.click();
    const [editRoot] = document.querySelectorAll('[data-mg-dialog]');
    mgDialogClose(editRoot);
    expect(document.documentElement.style.overflow).toBe('hidden');
    document.querySelectorAll('dialog')[1].close();
    expect(document.documentElement.style.overflow).toBe('');
  });

  test('the edit dialog has no axe violations', async () => {
    mgDialog();
    click(trigger());
    expect(await axe(dialog())).toHaveNoViolations();
  });
});

test('a cancel from a control inside, such as a file picker, is not a close request', () => {
  mgDialog();
  click(trigger());
  const asked = record();
  const events = closed();
  const input = document.querySelector('input');
  input.dispatchEvent(new Event('cancel', { bubbles: true }));
  input.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));
  expect(asked).toHaveLength(0);
  expect(dialog().open).toBe(true);
  dialog().close();
  expect(reasons(events)).toEqual(['native']);
});
