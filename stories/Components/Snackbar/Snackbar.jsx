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

const SEVERITY_LABEL_KEYS = {
  error: 'severityError',
  warning: 'severityWarning',
  info: 'severityInfo',
  success: 'severitySuccess',
};

const SnackbarBody = ({
  severity,
  severityPrefix,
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
          {severityPrefix && (
            <span className="mg-u-sr-only">{`${severityPrefix} `}</span>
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
 * @param {{closeLabel?: string, closeAriaLabel?: string, severityError?: string, severityWarning?: string, severityInfo?: string, severitySuccess?: string}} [props.labels] UI label overrides.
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
  const resolvedLabels = getSnackbarLabels(lang, labels);
  const { closeLabel, closeAriaLabel } = resolvedLabels;
  const severityKey = SEVERITY_LABEL_KEYS[severity];
  const severityPrefix = severityKey ? resolvedLabels[severityKey] : '';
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

  // Pause auto-dismiss while hovered or focused inside; clear during render
  // when closed so Escape or exit transitions never leave the next open paused.
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);
  if (!opened) {
    if (isHovered) setIsHovered(false);
    if (isFocusedWithin) setIsFocusedWithin(false);
  }

  // Mount the live regions empty first so opening on initial mount still triggers
  // assistive technology announcements.
  const [hasMounted, setHasMounted] = useState(false);
  useEffect(() => {
    setHasMounted(true);
  }, []);

  const remainingMsRef = useRef(0);
  const startedAtRef = useRef(null);
  const activeTimerKeyRef = useRef(null);

  // Close the snackbar after openedMiliseconds, pausing on hover or focus.
  useEffect(() => {
    if (!opened || !openedMiliseconds) {
      activeTimerKeyRef.current = null;
      remainingMsRef.current = 0;
      startedAtRef.current = null;
      return undefined;
    }

    const nextTimerKey = `${openedMiliseconds}\0${severity}\0${message}`;
    if (activeTimerKeyRef.current !== nextTimerKey) {
      activeTimerKeyRef.current = nextTimerKey;
      remainingMsRef.current = openedMiliseconds;
      startedAtRef.current = null;
    }

    if (isHovered || isFocusedWithin) {
      startedAtRef.current = null;
      return undefined;
    }

    const delay = Math.max(0, remainingMsRef.current);
    startedAtRef.current = Date.now();
    const timerId = setTimeout(() => {
      startedAtRef.current = null;
      remainingMsRef.current = 0;
      onCloseRef.current();
    }, delay);

    return () => {
      if (startedAtRef.current != null) {
        remainingMsRef.current = Math.max(
          0,
          remainingMsRef.current - (Date.now() - startedAtRef.current)
        );
        startedAtRef.current = null;
      }
      clearTimeout(timerId);
    };
  }, [
    opened,
    openedMiliseconds,
    message,
    severity,
    isHovered,
    isFocusedWithin,
  ]);

  useEffect(() => {
    const handleKeyDown = event => {
      if (opened && event.key === 'Escape') {
        onCloseRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    const wrapper = wrapperRef.current;
    if (!opened && prevOpenedRef.current) {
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

    // Restore focus before making the closing toast inert. On open, clear
    // inert before focusing Close, or the browser ignores the focus call.
    if (wrapper) wrapper.inert = !opened;

    if (opened && !prevOpenedRef.current) {
      returnFocusRef.current = document.activeElement;
      // An auto-dismissing toast must not take focus: it would vanish from
      // under the reader. Only a persistent toast moves focus to its action.
      if (!openedMiliseconds && closeButtonRef.current) {
        closeButtonRef.current.focus();
      }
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

  const isAssertive = severity === 'error' || severity === 'warning';
  const announcement =
    opened && hasMounted
      ? severityPrefix
        ? `${severityPrefix} ${message}`
        : message
      : '';

  return (
    <>
      <div className="mg-u-sr-only" {...getLanguageProps(lang, dir)}>
        <span role="status" aria-atomic="true">
          {!isAssertive ? announcement : ''}
        </span>
        <span role="alert" aria-atomic="true">
          {isAssertive ? announcement : ''}
        </span>
      </div>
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
        onMouseEnter={() => {
          if (!opened) return;
          setIsHovered(true);
        }}
        onMouseLeave={() => {
          setIsHovered(false);
        }}
        onFocus={() => {
          if (!opened) return;
          setIsFocusedWithin(true);
        }}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsFocusedWithin(false);
          }
        }}
      >
        {showBody && (
          <SnackbarBody
            severity={severity}
            severityPrefix={severityPrefix}
            message={message}
            onClose={() => onClose()}
            closeLabel={closeLabel}
            closeAriaLabel={closeAriaLabel}
            closeButtonRef={closeButtonRef}
            role={null}
          />
        )}
      </aside>
    </>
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
  const severityKey = SEVERITY_LABEL_KEYS[severity];
  const severityPrefix = severityKey ? t[severityKey] : '';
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
          severityPrefix={severityPrefix}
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
  /** Severity level controlling icon and colour: error, warning, info or success. */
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
    severityError: PropTypes.string,
    severityWarning: PropTypes.string,
    severityInfo: PropTypes.string,
    severitySuccess: PropTypes.string,
  }),
};

export default Snackbar;
