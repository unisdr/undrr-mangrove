/**
 * @file Dialog.jsx
 * @description Thin React wrapper for the vanilla dialog module (js/dialog.js).
 *
 * The wrapper renders the same markup contract that Drupal and static HTML
 * author, and lets `dialog.js` enhance it. Focus, the scroll lock, Escape and
 * the backdrop stay in that one module. React only maps props to the module's
 * entry points and its `mg-dialog:*` events back to callbacks.
 *
 * @module Dialog
 */

import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { getLanguageProps } from '../../../src/i18n';
import {
  mgDialog,
  mgDialogClose,
  mgDialogDestroy,
} from '../../assets/js/dialog';
import { getDialogLabels } from './_labels';

export { getDialogLabels, DEFAULT_DIALOG_LABELS } from './_labels';

// The trigger the module requires when the parent opens the dialog. Inline,
// because the module sets `hidden` to false when it enhances the trigger.
const HIDDEN_TRIGGER = { display: 'none' };

/** The `<dialog>` the module appended to this root, once it is enhanced. */
const dialogOf = root =>
  root ? root.querySelector(':scope > dialog') : undefined;

/**
 * Remounted (through its key) when a prop changes the enhanced structure,
 * because the module reads the markup once, when it enhances it.
 */
function DialogRoot({
  open,
  defaultOpen,
  onOpenChange,
  onBeforeClose,
  onClose,
  mode,
  destructive,
  title,
  description,
  footer,
  children,
  trigger,
  triggerClassName,
  closeButton,
  formProps,
  className,
  id,
  lang,
  dir,
  labels,
}) {
  const { closeLabel } = getDialogLabels(lang, labels);
  const titleId = `${useId()}title`;
  const descriptionId = `${titleId}-description`;
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const controlled = open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(
    Boolean(defaultOpen)
  );
  const desired = controlled ? Boolean(open) : uncontrolledOpen;

  // Latest callbacks for the long-lived native listeners.
  const latest = useRef(null);
  latest.current = { onOpenChange, onBeforeClose, onClose, controlled };
  // Set while this wrapper opens or closes the dialog for a prop change.
  const opening = useRef(false);
  const parentClosing = useRef(false);
  // Where focus goes back to after a dialog the parent opened, which has no
  // visible trigger for the module to return focus to.
  const returnFocus = useRef(null);

  const report = next => {
    if (!latest.current.controlled) setUncontrolledOpen(next);
    latest.current.onOpenChange?.(next);
  };

  const restoreFocus = () => {
    const target = returnFocus.current;
    returnFocus.current = null;
    const root = rootRef.current;
    const doc = root?.ownerDocument;
    if (!doc || !target?.isConnected) return;
    const active = doc.activeElement;
    // Leave focus alone if something outside the dialog already took it.
    if (!active || active === doc.body || root.contains(active))
      target.focus({ preventScroll: true });
  };

  // Enhance on mount and restore the authored markup on unmount. Layout
  // effects run before paint and, on unmount, before React removes the root.
  useLayoutEffect(() => {
    const root = rootRef.current;
    mgDialog(root);
    const beforeClose = event => {
      // A close the parent asked for through `open` is authoritative.
      if (parentClosing.current) return;
      latest.current.onBeforeClose?.(event);
    };
    const closed = event => {
      if (!parentClosing.current) report(false);
      restoreFocus();
      latest.current.onClose?.(event.detail?.reason, event);
    };
    root.addEventListener('mg-dialog:beforeclose', beforeClose);
    root.addEventListener('mg-dialog:close', closed);
    return () => {
      root.removeEventListener('mg-dialog:beforeclose', beforeClose);
      root.removeEventListener('mg-dialog:close', closed);
      const wasOpen = Boolean(dialogOf(root)?.open);
      // Teardown is silent: no beforeclose, no close event, no onClose.
      mgDialogDestroy(root);
      if (wasOpen) restoreFocus();
    };
    // Mount only: `report` and `restoreFocus` read refs and a stable setter.
  }, []);

  // Drive the enhanced dialog from the desired open state.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const dialog = dialogOf(root);
    if (!dialog) return;
    if (desired && !dialog.open) {
      const doc = root.ownerDocument;
      const active = doc.activeElement;
      returnFocus.current =
        active && active !== doc.body && !root.contains(active) ? active : null;
      // The module opens from its trigger; there is no separate open call.
      opening.current = true;
      try {
        triggerRef.current.click();
      } finally {
        opening.current = false;
      }
    } else if (!desired && dialog.open) {
      parentClosing.current = true;
      let closed;
      try {
        closed = mgDialogClose(root);
      } finally {
        parentClosing.current = false;
      }
      // Another listener on the page kept it open. The parent decides.
      if (!closed && dialog.open) dialog.close();
    }
  }, [desired]);

  const triggerClick = event => {
    if (opening.current) {
      // A click this wrapper made to open the dialog is not a user click.
      event.stopPropagation();
      return;
    }
    if (dialogOf(rootRef.current)?.open) {
      returnFocus.current = null;
      report(true);
    }
  };

  const transactional = mode === 'transactional';
  const header = (
    <header className="mg-dialog__header">
      <h2
        id={titleId}
        className="mg-dialog__title"
        data-mg-dialog-title=""
        {...(transactional
          ? {}
          : { 'data-mg-dialog-initial-focus': '', tabIndex: -1 })}
      >
        {title}
      </h2>
      {closeButton && (
        <button
          type="button"
          className="mg-button mg-button-secondary mg-dialog__close"
          data-mg-dialog-close=""
          hidden
        >
          {closeLabel}
        </button>
      )}
    </header>
  );
  const body = (
    <div
      className={
        transactional ? 'mg-dialog__body' : 'mg-dialog__body mg-content'
      }
    >
      {description && (
        <p id={descriptionId} data-mg-dialog-description="">
          {description}
        </p>
      )}
      {children}
    </div>
  );
  const footerElement = footer ? (
    <footer className="mg-dialog__footer">{footer}</footer>
  ) : null;
  const main = formProps ? (
    <form {...formProps}>
      {body}
      {footerElement}
    </form>
  ) : (
    <>
      {body}
      {footerElement}
    </>
  );

  return (
    <div
      ref={rootRef}
      id={id}
      className={className}
      data-mg-dialog={transactional ? 'transactional' : ''}
      data-mg-dialog-destructive={transactional && destructive ? '' : undefined}
      {...getLanguageProps(lang, dir)}
    >
      <button
        ref={triggerRef}
        type="button"
        className={trigger ? triggerClassName : undefined}
        style={trigger ? undefined : HIDDEN_TRIGGER}
        data-mg-dialog-trigger=""
        hidden
        onClick={triggerClick}
      >
        {trigger || title}
      </button>
      {transactional ? (
        <div data-mg-dialog-content="" hidden>
          {header}
          {main}
        </div>
      ) : (
        <details data-mg-dialog-fallback="">
          <summary>{trigger || title}</summary>
          <div data-mg-dialog-content="">
            {header}
            {main}
          </div>
        </details>
      )}
    </div>
  );
}

/**
 * React wrapper for the Mangrove Dialog. It renders the markup contract of
 * the vanilla `dialog.js` module and drives that module, so React, Drupal and
 * static pages share one implementation of focus, scroll lock, Escape and
 * backdrop handling. No portal: `showModal()` uses the browser's top layer.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.title Heading that names the dialog.
 * @param {React.ReactNode} [props.children] Body content.
 * @param {boolean} [props.open] Controlled open state. Keep it in sync from `onOpenChange`. Setting it to false closes the dialog without asking `onBeforeClose`.
 * @param {boolean} [props.defaultOpen=false] Initial open state when `open` is not set.
 * @param {(open: boolean) => void} [props.onOpenChange] Called when the trigger opens the dialog or a user close is allowed. Not called when `open` itself changes.
 * @param {(event: CustomEvent) => void} [props.onBeforeClose] Transactional mode only. Called before Escape, a Close or Cancel control closes the dialog; `event.preventDefault()` keeps it open. `event.detail.reason` is 'escape' or 'close-button'.
 * @param {(reason: string, event: CustomEvent) => void} [props.onClose] Called once the dialog has closed, with the reason: 'escape', 'close-button', 'backdrop', 'programmatic' or 'native'. Not called on unmount.
 * @param {'reading'|'transactional'} [props.mode='reading'] Reading dialog, or transactional mode for short edit forms and confirmations.
 * @param {boolean} [props.destructive=false] Transactional mode only. Sets role="alertdialog" and starts focus on the first Close control in the footer.
 * @param {React.ReactNode} [props.description] Short message that describes a confirmation (aria-describedby in transactional mode).
 * @param {React.ReactNode} [props.footer] Footer actions. Mark Cancel with data-mg-dialog-close so it closes through onBeforeClose.
 * @param {React.ReactNode} [props.trigger] Label of a built-in button that opens the dialog. Omit it when the parent opens the dialog with `open`.
 * @param {string} [props.triggerClassName='mg-button mg-button-primary'] Classes for the built-in trigger button.
 * @param {boolean} [props.closeButton=true] Render the Close button in the header. Turn it off only when the footer has a data-mg-dialog-close control.
 * @param {Object} [props.formProps] Props for a form that wraps the body and footer, such as onSubmit.
 * @param {string} [props.className] Additional classes on the root element.
 * @param {string} [props.id] ID of the root element.
 * @param {string} [props.lang] UI language tag; selects the built-in catalogue, with English fallback.
 * @param {'ltr'|'rtl'|'auto'} [props.dir] Explicit text direction; otherwise known catalogue languages select their direction.
 * @param {{closeLabel?: string}} [props.labels] UI label overrides.
 * @returns {JSX.Element} The dialog root, with its trigger and content.
 */
export function Dialog({
  title,
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  onBeforeClose,
  onClose,
  mode = 'reading',
  destructive = false,
  description,
  footer,
  trigger,
  triggerClassName = 'mg-button mg-button-primary',
  closeButton = true,
  formProps,
  className,
  id,
  lang,
  dir,
  labels,
}) {
  // The module reads the markup once, when it enhances it, so a change to
  // the enhanced structure re-enhances a fresh root.
  const structure = [
    mode,
    destructive,
    closeButton,
    Boolean(description),
    Boolean(footer),
    Boolean(formProps),
  ].join();
  return (
    <DialogRoot
      key={structure}
      {...{
        title,
        children,
        open,
        defaultOpen,
        onOpenChange,
        onBeforeClose,
        onClose,
        mode,
        destructive,
        description,
        footer,
        trigger,
        triggerClassName,
        closeButton,
        formProps,
        className,
        id,
        lang,
        dir,
        labels,
      }}
    />
  );
}

Dialog.propTypes = {
  /** Heading that names the dialog. */
  title: PropTypes.node.isRequired,
  /** Body content. */
  children: PropTypes.node,
  /** Controlled open state. Setting it to false closes without asking onBeforeClose. */
  open: PropTypes.bool,
  /** Initial open state when `open` is not set. */
  defaultOpen: PropTypes.bool,
  /** Called when the trigger opens the dialog or a user close is allowed. */
  onOpenChange: PropTypes.func,
  /** Transactional only: called before a user close; preventDefault() keeps it open. */
  onBeforeClose: PropTypes.func,
  /** Called with the reason once the dialog has closed. Not called on unmount. */
  onClose: PropTypes.func,
  /** Reading dialog, or transactional mode for edit forms and confirmations. */
  mode: PropTypes.oneOf(['reading', 'transactional']),
  /** Transactional only: role="alertdialog", focus starts on Cancel. */
  destructive: PropTypes.bool,
  /** Short message that describes a confirmation. */
  description: PropTypes.node,
  /** Footer actions. Mark Cancel with data-mg-dialog-close. */
  footer: PropTypes.node,
  /** Label of a built-in button that opens the dialog. */
  trigger: PropTypes.node,
  /** Classes for the built-in trigger button. */
  triggerClassName: PropTypes.string,
  /** Render the Close button in the header. */
  closeButton: PropTypes.bool,
  /** Props for a form that wraps the body and footer. */
  formProps: PropTypes.object,
  /** Additional classes on the root element. */
  className: PropTypes.string,
  /** ID of the root element. */
  id: PropTypes.string,
  /** UI language tag; selects the built-in catalogue, with English fallback. */
  lang: PropTypes.string,
  /** Explicit text direction; otherwise known catalogue languages select their direction. */
  dir: PropTypes.oneOf(['ltr', 'rtl', 'auto']),
  /** Explicit UI label overrides; omitted keys use the selected catalogue, then English. */
  labels: PropTypes.shape({ closeLabel: PropTypes.string }),
};

export default Dialog;
