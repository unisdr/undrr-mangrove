import React, { StrictMode, useState } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { axe } from 'jest-axe';
import Dialog, { getDialogLabels } from '../Dialog';
import { mgDialog } from '../../../assets/js/dialog';

let showModal;
let close;
beforeEach(() => {
  showModal = HTMLDialogElement.prototype.showModal;
  close = HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.showModal = function showModalMock() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function closeMock() {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});
afterEach(() => {
  cleanup();
  HTMLDialogElement.prototype.showModal = showModal;
  HTMLDialogElement.prototype.close = close;
  for (const name of ['overflow', 'overflow-x', 'overflow-y'])
    document.documentElement.style.removeProperty(name);
});

const locked = () => document.documentElement.style.overflow === 'hidden';
const dialog = container => container.querySelector('dialog');
const escape = (target = document.activeElement) => {
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
};

const footer = (
  <>
    <button type="button" data-mg-dialog-close="">
      Cancel
    </button>
    <button type="submit">Save changes</button>
  </>
);

/** A parent that owns `open`, with its own opener and a way to close. */
function Controlled({ initial = false, ...props }) {
  const [open, setOpen] = useState(initial);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open settings
      </button>
      <button type="button" onClick={() => setOpen(false)}>
        Parent close
      </button>
      <Dialog
        mode="transactional"
        title="Edit settings"
        footer={footer}
        open={open}
        {...props}
        onOpenChange={next => {
          props.onOpenChange?.(next);
          setOpen(next);
        }}
      >
        <label htmlFor="name">Instance name</label>
        <input id="name" defaultValue="Delta" />
      </Dialog>
    </>
  );
}

describe('markup contract', () => {
  test('renders the vanilla transactional markup and lets dialog.js enhance it', () => {
    const { container } = render(
      <Dialog
        mode="transactional"
        destructive
        closeButton={false}
        title="Delete this event?"
        description="This permanently deletes the event."
        footer={footer}
        id="delete-event"
        className="my-app"
      />
    );
    const root = container.querySelector('[data-mg-dialog]');
    expect(root).toHaveAttribute('data-mg-dialog', 'transactional');
    expect(root).toHaveAttribute('data-mg-dialog-destructive', '');
    expect(root).toHaveAttribute('id', 'delete-event');
    expect(root).toHaveClass('my-app');
    expect(dialog(container)).toHaveClass('mg-dialog--transactional');
    expect(dialog(container)).toHaveAttribute('role', 'alertdialog');
    expect(dialog(container).open).toBe(false);
    expect(root.querySelector('details')).toBeNull();
    fireEvent.click(container.querySelector('[data-mg-dialog-trigger]'));
    expect(dialog(container)).toHaveAccessibleName('Delete this event?');
    expect(dialog(container)).toHaveAccessibleDescription(
      'This permanently deletes the event.'
    );
    // A destructive confirmation starts on Cancel.
    expect(document.activeElement).toHaveTextContent('Cancel');
  });

  test('a reading dialog keeps the disclosure fallback and a visible trigger', () => {
    const { container, getByRole } = render(
      <Dialog title="Case study" trigger="Read the case study">
        <p>Optional reading</p>
      </Dialog>
    );
    const root = container.querySelector('[data-mg-dialog]');
    expect(root).toHaveAttribute('data-mg-dialog', '');
    expect(root.querySelector('details')).not.toBeVisible();
    const trigger = getByRole('button', { name: 'Read the case study' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(dialog(container)).not.toHaveAttribute('role');
    expect(
      dialog(container).querySelector('.mg-dialog__body.mg-content')
    ).toHaveTextContent('Optional reading');
  });

  test('without a trigger prop the required trigger stays out of view', () => {
    const { container } = render(<Controlled />);
    const trigger = container.querySelector('[data-mg-dialog-trigger]');
    expect(trigger.hidden).toBe(false);
    expect(trigger).not.toBeVisible();
  });

  test('localises the Close label from lang, with overrides', () => {
    const { container, rerender } = render(
      <Dialog title="Étude de cas" lang="fr" />
    );
    expect(container.querySelector('[data-mg-dialog-close]')).toHaveTextContent(
      'Fermer'
    );
    expect(container.querySelector('[data-mg-dialog]')).toHaveAttribute(
      'lang',
      'fr'
    );
    rerender(
      <Dialog title="دراسة حالة" lang="ar" labels={{ closeLabel: 'رجوع' }} />
    );
    expect(container.querySelector('[data-mg-dialog-close]')).toHaveTextContent(
      'رجوع'
    );
    expect(container.querySelector('[data-mg-dialog]')).toHaveAttribute(
      'dir',
      'rtl'
    );
    expect(getDialogLabels('es').closeLabel).toBe('Cerrar');
  });
});

describe('open and close through props', () => {
  test('opening and closing from the parent goes through the module', () => {
    const onClose = jest.fn();
    const onBeforeClose = jest.fn();
    const onOpenChange = jest.fn();
    const { container, getByRole } = render(
      <Controlled
        onClose={onClose}
        onBeforeClose={onBeforeClose}
        onOpenChange={onOpenChange}
      />
    );
    const opener = getByRole('button', { name: 'Open settings' });
    opener.focus();
    fireEvent.click(opener);
    expect(dialog(container).open).toBe(true);
    expect(locked()).toBe(true);
    // The first field in the body, as in the vanilla transactional mode.
    expect(document.activeElement).toHaveAttribute('id', 'name');
    // The parent's own change of `open` is not reported back.
    expect(onOpenChange).not.toHaveBeenCalled();

    // A parent close is authoritative: onBeforeClose is not asked.
    act(() => {
      fireEvent.click(
        getByRole('button', { name: 'Parent close', hidden: true })
      );
    });
    expect(dialog(container).open).toBe(false);
    expect(locked()).toBe(false);
    expect(onBeforeClose).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose.mock.calls[0][0]).toBe('programmatic');
    expect(onOpenChange).not.toHaveBeenCalled();
    // Focus returns to the element that had it when the parent opened it.
    expect(document.activeElement).toBe(opener);
  });

  test('defaultOpen opens on mount, uncontrolled', () => {
    const { container } = render(
      <Dialog title="Case study" defaultOpen>
        <p>Optional reading</p>
      </Dialog>
    );
    expect(dialog(container).open).toBe(true);
    expect(document.activeElement).toHaveTextContent('Case study');
  });

  test('an uncontrolled trigger opens and reports the change', () => {
    const onOpenChange = jest.fn();
    const onClose = jest.fn();
    const { container, getByRole } = render(
      <Dialog
        title="Case study"
        trigger="Read"
        onOpenChange={onOpenChange}
        onClose={onClose}
      >
        <p>Optional reading</p>
      </Dialog>
    );
    const trigger = getByRole('button', { name: 'Read' });
    fireEvent.click(trigger);
    expect(dialog(container).open).toBe(true);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(container.querySelector('[data-mg-dialog-close]'));
    expect(dialog(container).open).toBe(false);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onClose).toHaveBeenCalledWith('close-button', expect.any(Event));
    // The module returns focus to its own visible trigger.
    expect(document.activeElement).toBe(trigger);
    // Reopens: the uncontrolled state followed the close.
    fireEvent.click(trigger);
    expect(dialog(container).open).toBe(true);
  });

  test('the parent can reopen after a user close it was told about', () => {
    const { container, getByRole } = render(<Controlled />);
    fireEvent.click(getByRole('button', { name: 'Open settings' }));
    escape();
    expect(dialog(container).open).toBe(false);
    fireEvent.click(getByRole('button', { name: 'Open settings' }));
    expect(dialog(container).open).toBe(true);
  });
});

describe('event mapping', () => {
  test('beforeclose and close map to onBeforeClose, onClose and onOpenChange', () => {
    const order = [];
    const onBeforeClose = jest.fn(event => order.push(['before', event]));
    const onOpenChange = jest.fn(next => order.push(['change', next]));
    const onClose = jest.fn((reason, event) =>
      order.push(['close', reason, event])
    );
    const { container, getByRole } = render(
      <Controlled
        onBeforeClose={onBeforeClose}
        onOpenChange={onOpenChange}
        onClose={onClose}
      />
    );
    fireEvent.click(getByRole('button', { name: 'Open settings' }));

    escape();
    expect(onBeforeClose).toHaveBeenCalledTimes(1);
    const [, before] = order[0];
    expect(before.type).toBe('mg-dialog:beforeclose');
    expect(before.cancelable).toBe(true);
    expect(before.detail.reason).toBe('escape');
    expect(order.map(([name, value]) => [name, value])).toEqual([
      ['before', before],
      ['change', false],
      ['close', 'escape'],
    ]);
    expect(order[2][2].type).toBe('mg-dialog:close');
    expect(dialog(container).open).toBe(false);

    order.length = 0;
    fireEvent.click(getByRole('button', { name: 'Open settings' }));
    const cancel = getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancel);
    expect(order[0][1].detail).toEqual({
      reason: 'close-button',
      source: cancel,
    });
    expect(order[2][1]).toBe('close-button');
    expect(order[2][2].detail.source).toBe(cancel);
  });

  test('the latest callbacks are used after a re-render', () => {
    const first = jest.fn();
    const second = jest.fn();
    const { rerender, container } = render(
      <Dialog title="Read" defaultOpen onClose={first} />
    );
    rerender(<Dialog title="Read" defaultOpen onClose={second} />);
    fireEvent.click(container.querySelector('[data-mg-dialog-close]'));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('close-button', expect.any(Event));
  });

  test('a reading dialog reports Escape through onClose without onBeforeClose', () => {
    const onBeforeClose = jest.fn();
    const onClose = jest.fn();
    const { container } = render(
      <Dialog
        title="Read"
        defaultOpen
        onBeforeClose={onBeforeClose}
        onClose={onClose}
      />
    );
    act(() => {
      const cancel = new Event('cancel', { cancelable: true });
      dialog(container).dispatchEvent(cancel);
      dialog(container).close();
    });
    expect(onBeforeClose).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledWith('escape', expect.any(Event));
  });
});

describe('veto', () => {
  test('onBeforeClose keeps the dialog open for user closes only', () => {
    const onClose = jest.fn();
    const onOpenChange = jest.fn();
    const { container, getByRole } = render(
      <Controlled
        onBeforeClose={event => event.preventDefault()}
        onClose={onClose}
        onOpenChange={onOpenChange}
      />
    );
    fireEvent.click(getByRole('button', { name: 'Open settings' }));

    const press = escape();
    expect(press.defaultPrevented).toBe(true);
    fireEvent.click(getByRole('button', { name: 'Cancel' }));
    fireEvent.click(container.querySelector('.mg-dialog__close'));
    expect(dialog(container).open).toBe(true);
    expect(locked()).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();

    // Setting `open` to false is authoritative and cannot be vetoed.
    act(() => {
      fireEvent.click(
        getByRole('button', { name: 'Parent close', hidden: true })
      );
    });
    expect(dialog(container).open).toBe(false);
    expect(onClose).toHaveBeenCalledWith('programmatic', expect.any(Event));
  });

  test('a parent close still wins over a listener elsewhere on the page', () => {
    const block = event => event.preventDefault();
    document.addEventListener('mg-dialog:beforeclose', block);
    try {
      const { container, getByRole } = render(<Controlled initial />);
      expect(dialog(container).open).toBe(true);
      act(() => {
        fireEvent.click(
          getByRole('button', { name: 'Parent close', hidden: true })
        );
      });
      expect(dialog(container).open).toBe(false);
      expect(locked()).toBe(false);
    } finally {
      document.removeEventListener('mg-dialog:beforeclose', block);
    }
  });

  test('a parent close is not reported back when the native close event is queued', async () => {
    // Browsers queue the close event, so it arrives after the prop change.
    HTMLDialogElement.prototype.close = function queuedClose() {
      if (!this.open) return;
      this.open = false;
      setTimeout(() => this.dispatchEvent(new Event('close')));
    };
    const block = event => event.preventDefault();
    document.addEventListener('mg-dialog:beforeclose', block);
    try {
      const onOpenChange = jest.fn();
      const onClose = jest.fn();
      const { container, getByRole } = render(
        <Controlled initial onOpenChange={onOpenChange} onClose={onClose} />
      );
      act(() => {
        fireEvent.click(
          getByRole('button', { name: 'Parent close', hidden: true })
        );
      });
      await act(() => new Promise(resolve => setTimeout(resolve, 5)));
      expect(dialog(container).open).toBe(false);
      expect(onClose).toHaveBeenCalledWith('native', expect.any(Event));
      expect(onOpenChange).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener('mg-dialog:beforeclose', block);
    }
  });

  test('Escape that a child widget handled leaves the dialog open', () => {
    const onBeforeClose = jest.fn();
    const { container } = render(
      <Dialog
        mode="transactional"
        title="Edit"
        footer={footer}
        defaultOpen
        onBeforeClose={onBeforeClose}
      >
        <input
          aria-label="Hazard"
          onKeyDown={event => {
            if (event.key === 'Escape') event.preventDefault();
          }}
        />
      </Dialog>
    );
    escape(container.querySelector('input'));
    expect(onBeforeClose).not.toHaveBeenCalled();
    expect(dialog(container).open).toBe(true);
    escape(container.querySelector('button'));
    expect(onBeforeClose).toHaveBeenCalledTimes(1);
    expect(dialog(container).open).toBe(false);
  });
});

describe('lifecycle', () => {
  test('unmounting while open is silent and releases the scroll lock', () => {
    const onClose = jest.fn();
    const onOpenChange = jest.fn();
    const onBeforeClose = jest.fn();
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    const view = render(
      <Dialog
        mode="transactional"
        title="Edit"
        footer={footer}
        open
        onClose={onClose}
        onOpenChange={onOpenChange}
        onBeforeClose={onBeforeClose}
      />
    );
    expect(locked()).toBe(true);
    expect(view.container.contains(document.activeElement)).toBe(true);
    view.unmount();
    expect(locked()).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onBeforeClose).not.toHaveBeenCalled();
    // Like removing a native <dialog>, unmounting moves no focus: the
    // application decides where focus goes next.
    expect(view.container.contains(document.activeElement)).toBe(false);
    outside.remove();
  });

  test('StrictMode double mounting leaves one working enhancement', () => {
    const onClose = jest.fn();
    const { container, getByRole } = render(
      <StrictMode>
        <Controlled initial onClose={onClose} />
      </StrictMode>
    );
    expect(container.querySelectorAll('dialog')).toHaveLength(1);
    expect(dialog(container).open).toBe(true);
    expect(locked()).toBe(true);
    // The simulated unmount was silent.
    expect(onClose).not.toHaveBeenCalled();
    escape();
    expect(dialog(container).open).toBe(false);
    expect(locked()).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(getByRole('button', { name: 'Open settings' }));
    expect(dialog(container).open).toBe(true);
    expect(container.querySelectorAll('dialog')).toHaveLength(1);
  });

  test('changing the mode re-enhances the new markup and keeps it open', () => {
    const { container, rerender } = render(
      <Dialog title="Edit" footer={footer} open mode="reading" />
    );
    expect(dialog(container)).not.toHaveClass('mg-dialog--transactional');
    rerender(<Dialog title="Edit" footer={footer} open mode="transactional" />);
    expect(container.querySelectorAll('dialog')).toHaveLength(1);
    expect(dialog(container)).toHaveClass('mg-dialog--transactional');
    expect(dialog(container).open).toBe(true);
    expect(locked()).toBe(true);
  });

  test('an uncontrolled dialog opened by its trigger stays open after a mode change', () => {
    const onOpenChange = jest.fn();
    const onClose = jest.fn();
    const props = {
      title: 'Edit',
      trigger: 'Open',
      footer,
      onOpenChange,
      onClose,
    };
    const { container, rerender, getByRole } = render(<Dialog {...props} />);
    fireEvent.click(getByRole('button', { name: 'Open' }));
    expect(dialog(container).open).toBe(true);
    rerender(<Dialog {...props} mode="transactional" />);
    expect(dialog(container)).toHaveClass('mg-dialog--transactional');
    expect(dialog(container).open).toBe(true);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    // Focus returns to the trigger of the new markup.
    fireEvent.click(getByRole('button', { name: 'Cancel' }));
    expect(document.activeElement).toBe(getByRole('button', { name: 'Open' }));
  });

  test('a re-enhanced dialog still returns focus to the parent opener', () => {
    function Parent() {
      const [open, setOpen] = useState(false);
      const [mode, setMode] = useState('reading');
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Opener
          </button>
          <button type="button" onClick={() => setMode('transactional')}>
            Switch mode
          </button>
          <Dialog
            title="Edit"
            footer={footer}
            mode={mode}
            open={open}
            onOpenChange={setOpen}
          />
        </>
      );
    }
    const { container, getByRole } = render(<Parent />);
    const opener = getByRole('button', { name: 'Opener' });
    opener.focus();
    fireEvent.click(opener);
    act(() => {
      getByRole('button', { name: 'Switch mode', hidden: true }).click();
    });
    expect(dialog(container)).toHaveClass('mg-dialog--transactional');
    expect(dialog(container).contains(document.activeElement)).toBe(true);
    fireEvent.click(getByRole('button', { name: 'Cancel' }));
    expect(dialog(container).open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  test('StrictMode keeps the focus return target of a dialog open at mount', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const { container } = render(
      <StrictMode>
        <Dialog title="Read" footer={footer} defaultOpen />
      </StrictMode>
    );
    expect(dialog(container).open).toBe(true);
    fireEvent.click(container.querySelector('[data-mg-dialog-close]'));
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  test('warns when no close control lets the dialog enhance', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { container } = render(
        <Dialog mode="transactional" title="Edit" closeButton={false} open />
      );
      expect(dialog(container)).toBeNull();
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('data-mg-dialog-close')
      );
    } finally {
      warn.mockRestore();
    }
  });

  test('content updates render inside the open dialog', () => {
    const { container, rerender } = render(
      <Dialog title="Edit" open>
        <p>First</p>
      </Dialog>
    );
    rerender(
      <Dialog title="Edited" open>
        <p>Second</p>
      </Dialog>
    );
    expect(dialog(container)).toHaveAccessibleName('Edited');
    expect(dialog(container)).toHaveTextContent('Second');
    expect(dialog(container).open).toBe(true);
  });
});

describe('server rendering', () => {
  test('server markup hydrates even when the module scans the page first', async () => {
    const element = (
      <Dialog mode="transactional" title="Edit" footer={footer} />
    );
    const html = renderToString(element);
    // The root is marked on the client, so the module's own document scan
    // (it runs when the bundle is imported) cannot rewrite it before React
    // hydrates. The content stays hidden without JavaScript.
    expect(html).not.toContain('data-mg-dialog=');
    expect(html).toContain('data-mg-dialog-content="" hidden=""');
    const host = document.createElement('div');
    host.innerHTML = html;
    document.body.append(host);
    mgDialog();
    const errors = [];
    let root;
    await act(async () => {
      root = hydrateRoot(host, element, {
        onRecoverableError: error => errors.push(error),
      });
    });
    expect(errors).toEqual([]);
    expect(host.querySelector('[data-mg-dialog]')).toHaveAttribute(
      'data-mg-dialog',
      'transactional'
    );
    expect(host.querySelectorAll('dialog')).toHaveLength(1);
    act(() => root.unmount());
    host.remove();
  });
});

describe('accessibility', () => {
  test('closed and open dialogs have no axe violations', async () => {
    const { container, getByRole } = render(
      <main>
        <Controlled />
        <Dialog
          mode="transactional"
          destructive
          closeButton={false}
          title="Delete this event?"
          description="This permanently deletes the event."
          footer={footer}
          trigger="Delete event"
        />
      </main>
    );
    expect(await axe(container)).toHaveNoViolations();
    fireEvent.click(getByRole('button', { name: 'Open settings' }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
