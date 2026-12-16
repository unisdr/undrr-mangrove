import { getLanguageProps } from '../../../src/i18n';
import { getSnackbarLabels } from './_labels';
import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Notice } from '../Notice/Notice';

export { getSnackbarLabels } from './_labels';
export { DEFAULT_SNACKBAR_LABELS } from './_labels';

// Longer than the wrapper's slide transition; unmounts the body when no
// transitionend fires (reduced motion, or the element never painted).
const EXIT_FALLBACK_MS = 400;

const SEVERITY_TO_VARIANT = {
  error: 'negative',
  warning: 'warning',
  info: 'info',
  success: 'positive',
};

const SnackbarBody = ({
  severity,
  message,
  onClose,
  closeLabel,
  closeAriaLabel,
  closeButtonRef,
  role,
}) => (
  <Notice
    role={
      role === undefined
        ? severity === 'error' || severity === 'warning'
          ? 'alert'
          : 'status'
        : role
    }
    variant={SEVERITY_TO_VARIANT[severity] || 'info'}
    icon={Boolean(SEVERITY_TO_VARIANT[severity])}
    className={`mg-snackbar mg-snackbar__${severity}`}
    headerContent={
      <>
        <span className="mg-snackbar__message">
          {severity && (
            <span className="mg-u-sr-only">{`${severity} notification: `}</span>
          )}
          {message}
        </span>
        <button
          type="button"
          ref={closeButtonRef}
          className="mg-button mg-button-secondary mg-button-outline"
          onClick={onClose}
          aria-label={closeAriaLabel}
        >
          {closeLabel}
        </button>
      </>
    }
  />
);

/**
 * Show a notification controlled by the parent component.
 *
 * @param {Object} props
 * @param {'error'|'warning'|'info'|'success'} [props.severity='info'] Notification style and urgency.
 * @param {boolean} props.opened Whether the notification is visible.
 * @param {string} props.message Notification text.
 * @param {() => void} props.onClose Close the notification on dismissal or timeout.
 * @param {number} [props.openedMiliseconds] Auto-dismiss delay in milliseconds. Omit for manual dismissal.
 * @param {string} [props.lang] Language tag for built-in labels.
 * @param {'ltr'|'rtl'|'auto'} [props.dir] Text direction override.
 * @param {{closeLabel?: string, closeAriaLabel?: string}} [props.labels] Close button label overrides.
 */
const Snackbar = ({
  severity = 'info',
  opened,
  message,
  onClose,
  openedMiliseconds,
  lang,
  dir,
  labels,
}) => {
  const { closeLabel, closeAriaLabel } = getSnackbarLabels(lang, labels);
  const closeButtonRef = useRef(null);
  const wrapperRef = useRef(null);
  const returnFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const prevOpenedRef = useRef(false);
  onCloseRef.current = onClose;

  // Keep the body mounted while the toast slides out, so it does not vanish
  // before the animation finishes.
  // Set during render (not in an effect) so the closing render still has it.
  const [isRendered, setIsRendered] = useState(opened);
  if (opened && !isRendered) setIsRendered(true);
  const showBody = opened || isRendered;

  // close the snackbar after the openedMiliseconds if it is set
  useEffect(() => {
    if (opened && openedMiliseconds) {
      const timerId = setTimeout(() => {
        onCloseRef.current();
      }, openedMiliseconds);

      return () => {
        clearTimeout(timerId);
      };
    }
  }, [opened, openedMiliseconds]);

  useEffect(() => {
    const handleKeyDown = event => {
      if (opened && event.key === 'Escape') {
        onCloseRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    if (opened && !prevOpenedRef.current) {
      returnFocusRef.current = document.activeElement;
      // An auto-dismissing toast must not take focus: it would vanish from
      // under the reader. Only a persistent toast moves focus to its action.
      if (!openedMiliseconds && closeButtonRef.current) {
        closeButtonRef.current.focus();
      }
    }

    if (!opened && prevOpenedRef.current) {
      const wrapper = wrapperRef.current;
      const target = returnFocusRef.current;
      if (wrapper && wrapper.contains(document.activeElement)) {
        if (target && target.isConnected && target.focus) {
          target.focus();
        } else {
          document.activeElement.blur();
        }
      }
      returnFocusRef.current = null;
    }
    prevOpenedRef.current = opened;

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [opened, openedMiliseconds]);

  useEffect(() => {
    if (opened || !isRendered) return undefined;
    const timerId = setTimeout(() => setIsRendered(false), EXIT_FALLBACK_MS);
    return () => clearTimeout(timerId);
  }, [opened, isRendered]);

  // A closing toast stays visible for its exit animation but must not be
  // read or focused. React 18 has no inert prop, so set the DOM property.
  useEffect(() => {
    if (wrapperRef.current) wrapperRef.current.inert = !opened;
  }, [opened, showBody]);

  return (
    <aside
      {...getLanguageProps(lang, dir)}
      ref={wrapperRef}
      className={`mg-snackbar-wrapper ${
        opened ? 'mg-snackbar-wrapper__open' : ''
      }`}
      aria-hidden={opened ? undefined : 'true'}
      onTransitionEnd={event => {
        if (!opened && event.target === event.currentTarget) {
          setIsRendered(false);
        }
      }}
    >
      {showBody && (
        <SnackbarBody
          severity={severity}
          message={message}
          onClose={() => onClose()}
          closeLabel={closeLabel}
          closeAriaLabel={closeAriaLabel}
          closeButtonRef={closeButtonRef}
        />
      )}
    </aside>
  );
};

export const ShowOffSnackbar = ({
  severity = 'info',
  message = 'Showing off an example of the snackbar',
  openedMiliseconds,
  lang,
  dir,
  labels,
}) => {
  const [SnackbarOpen, setSnackbarOpen] = React.useState(false);
  return (
    <div>
      <button
        className="mg-button mg-button-primary"
        onClick={() => {
          setSnackbarOpen(!SnackbarOpen);
        }}
      >
        Show/hide
      </button>
      {
        <Snackbar
          openedMiliseconds={openedMiliseconds}
          severity={severity}
          opened={SnackbarOpen}
          message={message}
          labels={labels}
          lang={lang}
          dir={dir}
          onClose={() => {
            setSnackbarOpen(false);
          }}
        ></Snackbar>
      }
    </div>
  );
};

// Static display component for documentation purposes only
export const SnackbarPreview = ({ severity, message, labels, lang, dir }) => {
  const t = getSnackbarLabels(lang, labels);
  return (
    <div style={{ position: 'relative', marginBottom: '20px' }}>
      <div
        {...getLanguageProps(lang, dir)}
        className="mg-snackbar-wrapper mg-snackbar-wrapper__open"
        style={{
          position: 'relative',
          transform: 'none',
          left: '0',
          width: '100%',
          maxWidth: '100%',
        }}
      >
        <SnackbarBody
          severity={severity}
          message={message}
          onClose={() => {}}
          closeLabel={t.closeLabel}
          closeAriaLabel={t.closeAriaLabel}
          role={null}
        />
      </div>
    </div>
  );
};

Snackbar.propTypes = {
  /** Severity level controlling icon and color: error, warning, info, or success. */
  severity: PropTypes.oneOf(['error', 'warning', 'info', 'success']),
  /** Whether the snackbar is currently visible. */
  opened: PropTypes.bool.isRequired,
  /** Text displayed in the snackbar. */
  message: PropTypes.string.isRequired,
  /** Callback fired when the snackbar closes (dismiss button or auto-close). */
  onClose: PropTypes.func.isRequired,
  /** Auto-dismiss delay in milliseconds. Omit to keep the snackbar open until dismissed. */
  openedMiliseconds: PropTypes.number,
  /** UI language tag; selects the built-in catalogue, with English fallback. */
  lang: PropTypes.string,
  /** Explicit text direction; otherwise known catalogue languages select their direction. */
  dir: PropTypes.oneOf(['ltr', 'rtl', 'auto']),
  /** Explicit UI label overrides; omitted keys use the selected catalogue, then English. */
  labels: PropTypes.shape({
    closeLabel: PropTypes.string,
    closeAriaLabel: PropTypes.string,
  }),
};

export default Snackbar;
