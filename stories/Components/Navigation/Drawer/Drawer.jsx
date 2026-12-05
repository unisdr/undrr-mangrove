import { getLanguageProps } from '../../../../src/i18n';
import { getDrawerLabels } from './_labels';
import React, { useEffect, useId, useRef } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import DOMPurify from 'dompurify';

export { getDrawerLabels } from './_labels';
export { DEFAULT_DRAWER_LABELS } from './_labels';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const sanitize = html => ({ __html: DOMPurify.sanitize(html) });

/**
 * Edge drawer or floating panel.
 *
 * @param {object} props
 * @param {boolean} [props.isOpen=false] Whether the drawer is open.
 * @param {(event?: React.MouseEvent<HTMLElement>) => void} [props.onClose] Callback for the close button, backdrop or Escape.
 * @param {'start'|'end'|'bottom'} [props.position='start'] Opening edge. Start and end follow the text direction.
 * @param {React.ReactNode} [props.title] Heading that names the dialog.
 * @param {React.ReactNode} [props.children] Body content. Strings render as plain text.
 * @param {React.ReactNode} [props.footer] Footer content. Strings render as plain text.
 * @param {string} [props.bodyHtml] Server-rendered HTML for hydration. Mangrove sanitises it and uses it in place of children.
 * @param {string} [props.footerHtml] Server-rendered HTML for hydration. Mangrove sanitises it and uses it in place of footer.
 * @param {string} [props.lang] UI language tag. Unsupported languages fall back to English.
 * @param {'ltr'|'rtl'|'auto'} [props.dir] Explicit text direction. Otherwise the language determines it.
 * @param {{closeLabel?: string}} [props.labels] UI label overrides.
 * @param {string} [props.className] Additional CSS classes.
 * @param {boolean} [props.backdrop=true] Show a backdrop and make the edge drawer modal.
 * @param {boolean} [props.isFloatingPanel=false] Render as a non-modal floating panel.
 */
export const Drawer = ({
  isOpen = false,
  onClose,
  position = 'start',
  title,
  children,
  footer,
  bodyHtml,
  footerHtml,
  lang,
  dir,
  labels,
  className,
  backdrop = true,
  isFloatingPanel = false,
  ...props
}) => {
  const { closeLabel } = getDrawerLabels(lang, labels);
  const drawerRef = useRef(null);
  const closeButtonRef = useRef(null);
  const returnFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();

  const isModal = backdrop && !isFloatingPanel;
  const baseClass = isFloatingPanel ? 'mg-floating-panel' : 'mg-drawer';

  useEffect(() => {
    const handleKeyDown = event => {
      if (event.key === 'Escape' && isOpen && onCloseRef.current) {
        // An expanded child popup owns the first Escape. In particular,
        // React Aria keeps ComboBox focus on its input while closing the
        // suggestion list; the drawer must wait for a second Escape.
        if (
          event.defaultPrevented ||
          drawerRef.current?.querySelector(
            '[role="combobox"][aria-expanded="true"], [aria-haspopup][aria-expanded="true"]'
          )
        ) {
          return;
        }
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen]);

  // A closed drawer is off-screen but still in the DOM: inert keeps its
  // controls out of the tab order and away from assistive technology.
  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    const ownerDocument = drawer.ownerDocument;
    drawer.inert = !isOpen;

    if (isOpen) {
      returnFocusRef.current = ownerDocument.activeElement;
      (closeButtonRef.current || drawer).focus();
      return;
    }

    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    if (target && target.isConnected && typeof target.focus === 'function') {
      if (
        drawer.contains(ownerDocument.activeElement) ||
        !ownerDocument.activeElement ||
        ownerDocument.activeElement === ownerDocument.body
      ) {
        target.focus();
      }
    }
  }, [isOpen]);

  // Keep Tab inside a modal drawer while it is open.
  const handleTrapKeyDown = event => {
    if (!isModal || !isOpen || event.key !== 'Tab') return;
    const focusable = Array.from(drawerRef.current.querySelectorAll(FOCUSABLE));
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const classes = classNames(
    baseClass,
    {
      'is-open': isOpen,
      [`${baseClass}--${position}`]: !isFloatingPanel && position,
    },
    className
  );

  // Strings always render as text. Server-rendered markup is only accepted
  // through bodyHtml / footerHtml, and is sanitised first.
  let body = children;
  if (bodyHtml) body = <div dangerouslySetInnerHTML={sanitize(bodyHtml)} />;
  let footerContent = footer;
  if (footerHtml) {
    footerContent = <div dangerouslySetInnerHTML={sanitize(footerHtml)} />;
  }

  return (
    <>
      {isModal && isOpen && (
        <div
          className="mg-drawer__backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <div
        {...getLanguageProps(lang, dir)}
        ref={drawerRef}
        className={classes}
        aria-hidden={isOpen ? undefined : 'true'}
        tabIndex="-1"
        role="dialog"
        aria-modal={isModal && isOpen ? 'true' : undefined}
        aria-labelledby={title ? titleId : undefined}
        onKeyDown={handleTrapKeyDown}
        {...props}
      >
        <div className={`${baseClass}__header`}>
          {title && (
            <h2 id={titleId} className={`${baseClass}__title`}>
              {title}
            </h2>
          )}
          <button
            ref={closeButtonRef}
            type="button"
            className={`mg-icon-button mg-icon-button--small ${baseClass}__close`}
            onClick={onClose}
            aria-label={closeLabel}
          >
            <span className="mg-icon mg-icon-close" aria-hidden="true" />
          </button>
        </div>
        <div className={`${baseClass}__body`}>{body}</div>
        {footerContent && (
          <div className={`${baseClass}__footer`}>{footerContent}</div>
        )}
      </div>
    </>
  );
};

Drawer.propTypes = {
  /** Whether the drawer is open */
  isOpen: PropTypes.bool,
  /** Called by the close button, the backdrop and the Escape key */
  onClose: PropTypes.func,
  /** Edge the drawer slides from; start and end follow text direction */
  position: PropTypes.oneOf(['start', 'end', 'bottom']),
  /** Heading text; also names the dialog */
  title: PropTypes.node,
  /** Body content. Strings render as plain text. */
  children: PropTypes.node,
  /** Footer content. Strings render as plain text. */
  footer: PropTypes.node,
  /** Server-rendered body markup (sanitised). Used by hydration. */
  bodyHtml: PropTypes.string,
  /** Server-rendered footer markup (sanitised). Used by hydration. */
  footerHtml: PropTypes.string,
  /** UI language tag; selects the built-in catalogue, with English fallback. */
  lang: PropTypes.string,
  /** Explicit text direction; otherwise known catalogue languages select their direction. */
  dir: PropTypes.oneOf(['ltr', 'rtl', 'auto']),
  /** Explicit UI label overrides; omitted keys use the selected catalogue, then English. */
  labels: PropTypes.shape({ closeLabel: PropTypes.string }),
  /** Additional CSS class names */
  className: PropTypes.string,
  /** Show a backdrop; a drawer with a backdrop is modal */
  backdrop: PropTypes.bool,
  /** Render as a non-modal floating panel instead of an edge drawer */
  isFloatingPanel: PropTypes.bool,
};

export default Drawer;
