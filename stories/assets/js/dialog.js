/** Native modal enhancement for authored disclosures. See Dialog.mdx. */
const KEY = Symbol.for('@undrr/mangrove/dialog');
// A separate symbol keeps root[KEY] a plain teardown function, which older
// copies of this module on the same page still call through mgDialogDestroy.
const CLOSE = Symbol.for('@undrr/mangrove/dialog-close');
const OPEN = Symbol.for('@undrr/mangrove/dialog-open');
import { lockDialogScroll } from './dialog-scroll-lock.js';
const SELECTOR = '[data-mg-dialog]';
const BEFORE_CLOSE = 'mg-dialog:beforeclose';
const CLOSED = 'mg-dialog:close';

// Announce a completed close. `native` covers routes the module did not start,
// such as a method="dialog" form or a direct close() call.
function announceClose(root, { reason = 'native', source } = {}) {
  root.dispatchEvent(
    new CustomEvent(CLOSED, {
      bubbles: true,
      detail: { reason, ...(source ? { source } : {}) },
    })
  );
}

function elements(scope) {
  return [
    ...(scope.matches?.(SELECTOR) ? [scope] : []),
    ...scope.querySelectorAll(SELECTOR),
  ];
}

/** Enhance a document, element or Drupal behaviour scope. Idempotent. */
export function mgDialog(scope = document) {
  for (const root of elements(scope)) {
    // Nesting is unsupported: leave every involved disclosure readable rather
    // than moving a descendant root's content outside its language/context.
    if (
      root[KEY] ||
      root.parentElement?.closest(SELECTOR) ||
      root.querySelector(SELECTOR)
    )
      continue;
    if (
      root.getAttribute('data-mg-dialog').trim().toLowerCase() ===
      'transactional'
    ) {
      transactional(root);
      continue;
    }
    const fallback = root.querySelector('[data-mg-dialog-fallback]');
    const summary = fallback?.querySelector(':scope > summary');
    const content = fallback?.querySelector('[data-mg-dialog-content]');
    const trigger = root.querySelector('[data-mg-dialog-trigger]');
    const closeButtons = [
      ...(content?.querySelectorAll('[data-mg-dialog-close]') || []),
    ];
    const close = closeButtons[0];
    const title = content?.querySelector('[data-mg-dialog-title]');
    const doc = root.ownerDocument;
    const dialog = doc.createElement('dialog');
    // Incomplete markup and unsupported browsers retain the disclosure.
    if (
      !summary ||
      !content ||
      !trigger ||
      !close ||
      !title ||
      !title.id ||
      typeof dialog.showModal !== 'function'
    )
      continue;
    dialog.className = 'mg-dialog';
    dialog.setAttribute('aria-labelledby', title.id);
    // A sticky header must leave useful space for reading. Normal flow is the
    // safe base when measurements cannot follow font/viewport/content changes.
    const header = title.closest('.mg-dialog__header');
    const ResizeObserver = doc.defaultView?.ResizeObserver;
    const updateHeader = () => {
      dialog.classList.toggle(
        'mg-dialog--sticky-header',
        Boolean(
          ResizeObserver &&
          dialog.open &&
          header &&
          header.getBoundingClientRect().height <= dialog.clientHeight / 2
        )
      );
    };
    const observer =
      header && ResizeObserver ? new ResizeObserver(updateHeader) : null;
    observer?.observe(dialog);
    if (header) observer?.observe(header);
    const placeholder = doc.createComment('mg-dialog content');
    content.before(placeholder);
    const original = [fallback.hidden, trigger.hidden];
    const originalClose = closeButtons.map(button => button.hidden);
    dialog.append(content);
    root.append(dialog);
    fallback.hidden = true;
    trigger.hidden = false;
    for (const button of closeButtons) button.hidden = false;
    const oldPopup = trigger.getAttribute('aria-haspopup');
    trigger.setAttribute('aria-haspopup', 'dialog');
    let release;
    let opener;
    let pointerOutside = false;
    let closing;
    let silent = false;
    const finish = event => {
      if (event && dialog.open) return;
      if (!release) return;
      release();
      release = undefined;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      // A cancel that another listener prevented did not close the dialog,
      // so a later close by another route must not report it as Escape.
      const detail = closing?.cancel?.defaultPrevented ? undefined : closing;
      closing = undefined;
      if (!silent) announceClose(root, detail);
    };
    // `returnTo` is set by mgDialogOpen; a trigger click returns to the trigger.
    const open = (event, returnTo = trigger) => {
      // Native close events are queued: settle a prior close before reopening.
      if (dialog.open) return;
      finish();
      closing = undefined;
      // Pointer activation does not focus buttons in every browser (Safari).
      opener = returnTo;
      try {
        dialog.showModal();
      } catch {
        // A disconnected/inactive document must not strand the content.
        root[KEY]();
        fallback.open = true;
        return;
      }
      release = lockDialogScroll(doc);
      dialog.scrollTop = 0;
      updateHeader();
      const initial = dialog.querySelector('[data-mg-dialog-initial-focus]');
      (initial || close).focus({ preventScroll: true });
    };
    const dismiss = (reason, source) => {
      if (dialog.open) {
        closing = { reason, source };
        dialog.close();
      }
      finish();
    };
    const closeClick = event => dismiss('close-button', event.currentTarget);
    // Native Escape and other close requests close a reading dialog directly.
    const cancel = event => {
      // A file input's cancel event bubbles; only the dialog's own is a close request.
      if (event.target !== dialog) return;
      closing = { reason: 'escape', cancel: event };
    };
    const outside = event => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.target === dialog &&
        (event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom)
      );
    };
    const pointerdown = event => {
      pointerOutside = outside(event);
    };
    const click = event => {
      if (pointerOutside && outside(event)) dismiss('backdrop');
      pointerOutside = false;
    };
    trigger.addEventListener('click', open);
    for (const button of closeButtons)
      button.addEventListener('click', closeClick);
    dialog.addEventListener('cancel', cancel);
    dialog.addEventListener('close', finish);
    dialog.addEventListener('pointerdown', pointerdown);
    dialog.addEventListener('click', click);
    root[CLOSE] = () => {
      dismiss('programmatic');
      return true;
    };
    root[OPEN] = returnTo => {
      open(undefined, returnTo);
      return dialog.open;
    };
    root[KEY] = () => {
      const restoreFocus =
        dialog.contains(doc.activeElement) || doc.activeElement === trigger;
      observer?.disconnect();
      // Teardown is not a user close, so it announces nothing.
      silent = true;
      dismiss();
      trigger.removeEventListener('click', open);
      for (const button of closeButtons)
        button.removeEventListener('click', closeClick);
      dialog.removeEventListener('cancel', cancel);
      dialog.removeEventListener('close', finish);
      dialog.removeEventListener('pointerdown', pointerdown);
      dialog.removeEventListener('click', click);
      placeholder.replaceWith(content);
      dialog.remove();
      [fallback.hidden, trigger.hidden] = original;
      closeButtons.forEach((button, index) => {
        button.hidden = originalClose[index];
      });
      if (oldPopup === null) trigger.removeAttribute('aria-haspopup');
      else trigger.setAttribute('aria-haspopup', oldPopup);
      delete root[KEY];
      delete root[CLOSE];
      delete root[OPEN];
      // The enhanced opener is hidden again. Keep keyboard position in the
      // restored disclosure instead of leaving focus on that hidden button.
      if (
        restoreFocus &&
        root.isConnected &&
        !fallback.hidden &&
        trigger.hidden
      )
        summary.focus({ preventScroll: true });
    };
  }
}

/**
 * Opt-in transactional (edit or confirm) mode. There is no disclosure
 * fallback: the authored content stays hidden until enhanced, and the trigger
 * is either a real link to a server-rendered page or a hidden button.
 */
function transactional(root) {
  const content = root.querySelector('[data-mg-dialog-content]');
  const trigger = root.querySelector('[data-mg-dialog-trigger]');
  const closeButtons = [
    ...(content?.querySelectorAll('[data-mg-dialog-close]') || []),
  ];
  const title = content?.querySelector('[data-mg-dialog-title]');
  const doc = root.ownerDocument;
  const dialog = doc.createElement('dialog');
  // A disclosure fallback would show the form as a broken half-dialog without
  // JavaScript, so this mode refuses it. Incomplete markup stays as authored.
  if (
    !content ||
    !trigger ||
    !closeButtons.length ||
    !title?.id ||
    root.querySelector('[data-mg-dialog-fallback]') ||
    typeof dialog.showModal !== 'function'
  )
    return;
  const destructive = root.hasAttribute('data-mg-dialog-destructive');
  const description = content.querySelector('[data-mg-dialog-description]');
  dialog.className = 'mg-dialog mg-dialog--transactional';
  // Ordinary edit dialogs keep the native dialog role.
  if (destructive) dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-labelledby', title.id);
  if (description?.id) dialog.setAttribute('aria-describedby', description.id);
  const header = title.closest('.mg-dialog__header');
  const footer = content.querySelector('.mg-dialog__footer');
  const ResizeObserver = doc.defaultView?.ResizeObserver;
  // Pinned header and footer together may use at most half the dialog
  // height; otherwise both scroll with the body (WCAG 1.4.10 reflow).
  const updateChrome = () => {
    const chrome =
      (header?.getBoundingClientRect().height || 0) +
      (footer?.getBoundingClientRect().height || 0);
    const sticky = Boolean(
      ResizeObserver && dialog.open && chrome <= dialog.clientHeight / 2
    );
    dialog.classList.toggle('mg-dialog--sticky-header', sticky && !!header);
    dialog.classList.toggle('mg-dialog--sticky-footer', sticky && !!footer);
  };
  const observer =
    (header || footer) && ResizeObserver
      ? new ResizeObserver(updateChrome)
      : null;
  for (const element of [dialog, header, footer])
    if (element) observer?.observe(element);
  const placeholder = doc.createComment('mg-dialog content');
  content.before(placeholder);
  const original = [content.hidden, trigger.hidden];
  const originalClose = closeButtons.map(button => button.hidden);
  dialog.append(content);
  root.append(dialog);
  content.hidden = false;
  trigger.hidden = false;
  for (const button of closeButtons) button.hidden = false;
  const oldPopup = trigger.getAttribute('aria-haspopup');
  trigger.setAttribute('aria-haspopup', 'dialog');
  let release;
  let opener;
  let closing;
  let silent = false;
  const finish = event => {
    if (event && dialog.open) return;
    if (!release) return;
    release();
    release = undefined;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    const detail = closing;
    closing = undefined;
    if (!silent) announceClose(root, detail);
  };
  const initialFocus = () => {
    const authored = dialog.querySelector('[data-mg-dialog-initial-focus]');
    if (authored) return authored;
    // A destructive confirmation starts on its least destructive action.
    if (destructive)
      return footer?.querySelector('[data-mg-dialog-close]') || closeButtons[0];
    return (
      dialog.querySelector(
        [
          'input:not([type="hidden"]):not(:disabled)',
          'select:not(:disabled)',
          'textarea:not(:disabled)',
        ]
          .map(field => `.mg-dialog__body ${field}`)
          .join()
      ) || closeButtons[0]
    );
  };
  const open = (event, returnTo = trigger) => {
    // Modified clicks keep the link behaviour, such as opening a new tab. A
    // button trigger has no link to keep, so it opens on any click.
    if (
      event &&
      trigger.matches('a[href], area[href]') &&
      (event.button > 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey)
    )
      return;
    event?.preventDefault();
    if (dialog.open) return;
    finish();
    closing = undefined;
    opener = returnTo;
    try {
      dialog.showModal();
    } catch {
      // Without a usable modal, restore the markup. A link trigger is then a
      // plain link again, so clicking it follows it to the fallback page.
      root[KEY]();
      if (trigger.hasAttribute('href')) trigger.click();
      return;
    }
    release = lockDialogScroll(doc);
    dialog.scrollTop = 0;
    updateChrome();
    initialFocus().focus({ preventScroll: true });
  };
  let asking = false;
  // Returns true when the dialog is closed afterwards.
  const requestClose = (reason, source) => {
    if (!dialog.open) {
      finish();
      return true;
    }
    // A listener that closes the dialog while it is being asked has decided:
    // close without asking again, rather than recursing.
    if (!asking) {
      asking = true;
      let allowed;
      try {
        allowed = root.dispatchEvent(
          new CustomEvent(BEFORE_CLOSE, {
            bubbles: true,
            cancelable: true,
            detail: { reason, ...(source ? { source } : {}) },
          })
        );
      } finally {
        asking = false;
      }
      if (!allowed || !dialog.open) return !dialog.open;
    }
    closing = { reason, source };
    dialog.close();
    finish();
    return true;
  };
  const closeClick = event => requestClose('close-button', event.currentTarget);
  // Cancelling keydown stops Escape becoming a close request at all, so
  // Chrome's close watcher cannot skip a second cancel event and close anyway.
  // The listener is on the document, so it runs after widgets inside the
  // dialog, including ones whose library delegates events to a container
  // above the dialog (React). Escape they already handled is left alone.
  const keydown = event => {
    if (
      !dialog.open ||
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      event.isComposing ||
      event.keyCode === 229
    )
      return;
    // Another open modal owns keys pressed inside it.
    const owner = event.target?.closest?.('dialog');
    if (owner && owner !== dialog) return;
    event.preventDefault();
    requestClose('escape');
  };
  // Other close requests, such as the Android back gesture. Chrome sends a
  // non-cancellable cancel for a repeated request without user activation;
  // the dialog then closes regardless, so do not ask a question it ignores.
  const cancel = event => {
    // A file input's cancel event bubbles; only the dialog's own is a close request.
    if (event.target !== dialog) return;
    if (!event.cancelable) {
      closing = { reason: 'escape' };
      return;
    }
    event.preventDefault();
    requestClose('escape');
  };
  trigger.addEventListener('click', open);
  for (const button of closeButtons)
    button.addEventListener('click', closeClick);
  doc.addEventListener('keydown', keydown);
  dialog.addEventListener('cancel', cancel);
  dialog.addEventListener('close', finish);
  root[CLOSE] = () => requestClose('programmatic');
  root[OPEN] = returnTo => {
    open(undefined, returnTo);
    return dialog.open;
  };
  root[KEY] = () => {
    const restoreFocus =
      dialog.contains(doc.activeElement) || doc.activeElement === trigger;
    observer?.disconnect();
    // Teardown is not a user dismissal: no beforeclose and no close event.
    silent = true;
    if (dialog.open) dialog.close();
    finish();
    trigger.removeEventListener('click', open);
    for (const button of closeButtons)
      button.removeEventListener('click', closeClick);
    doc.removeEventListener('keydown', keydown);
    dialog.removeEventListener('cancel', cancel);
    dialog.removeEventListener('close', finish);
    placeholder.replaceWith(content);
    dialog.remove();
    [content.hidden, trigger.hidden] = original;
    closeButtons.forEach((button, index) => {
      button.hidden = originalClose[index];
    });
    if (oldPopup === null) trigger.removeAttribute('aria-haspopup');
    else trigger.setAttribute('aria-haspopup', oldPopup);
    delete root[KEY];
    delete root[CLOSE];
    delete root[OPEN];
    // A link trigger stays visible and is the natural place to resume.
    if (restoreFocus && root.isConnected && !trigger.hidden)
      trigger.focus({ preventScroll: true });
  };
}

/** Restore authored markup before replacing a component or behaviour scope. */
export function mgDialogDestroy(scope = document) {
  for (const root of elements(scope)) root[KEY]?.();
}

/**
 * Open an enhanced dialog without its trigger, through the same path as a
 * trigger click: modal, scroll lock and the mode's starting focus. Focus
 * returns to `returnFocus` on close; it defaults to the focused element, or
 * the trigger when nothing is focused. Opening an open dialog does nothing.
 * Returns true when the dialog is open afterwards, and false for a root that
 * is not enhanced (before mgDialog or after mgDialogDestroy).
 */
export function mgDialogOpen(root, { returnFocus } = {}) {
  if (!root?.[OPEN]) return false;
  const doc = root.ownerDocument;
  const active = doc.activeElement;
  const target =
    returnFocus ||
    (active && active !== doc.body ? active : undefined) ||
    root.querySelector('[data-mg-dialog-trigger]');
  return root[OPEN](target);
}

/**
 * Ask an enhanced dialog to close. A transactional dialog first dispatches a
 * cancellable `mg-dialog:beforeclose` event with the reason `programmatic`.
 * Returns true when the dialog is closed afterwards.
 */
export function mgDialogClose(root) {
  return root?.[CLOSE] ? root[CLOSE]() : false;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mgDialog(), {
      once: true,
    });
  } else mgDialog();
}
