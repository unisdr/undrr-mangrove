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

// Delay before filling a live region that mounted already open or repeating
// the same text, so assistive technology registers the region before it changes.
export const SNACKBAR_ANNOUNCE_DELAY_MS = 100;

// Clear the duplicate SR-only live buffer after announcement so virtual-cursor
// browse mode does not read the notification twice alongside the visible toast.
export const SNACKBAR_LIVE_CLEAR_MS = 1500;

const MAX_TIMEOUT_MS = 2147483647;

const formatSeverityPrefix = prefix => {
  if (!prefix) return '';
  return /[\s\uFF1A]$/u.test(prefix) ? prefix : `${prefix} `;
};

function canTakeFocus(el) {
  if (!el || !el.isConnected || el === document.body) return false;
  if (el.hidden || el.disabled) return false;
  if (el.closest('[aria-hidden="true"], [inert]')) return false;
  if (typeof el.focus !== 'function') return false;
  if (typeof el.checkVisibility === 'function') return el.checkVisibility();
  return true;
}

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
            <span className="mg-u-sr-only">
              {formatSeverityPrefix(severityPrefix)}
            </span>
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
 * @param {string|number} [props.notificationKey] Optional key to reset the timer and re-announce consecutive identical notifications.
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
  notificationKey,
  lang,
  dir,
  labels,
}) => {
  const resolvedLabels = getSnackbarLabels(lang, labels);
  const { closeLabel, closeAriaLabel } = resolvedLabels;
  const severityKey = SEVERITY_LABEL_KEYS[severity];
  const severityPrefix = severityKey ? resolvedLabels[severityKey] : '';
  const hasAutoDismiss =
    Number.isFinite(openedMiliseconds) && openedMiliseconds > 0;
  const targetDurationMs = hasAutoDismiss
    ? Math.min(MAX_TIMEOUT_MS, openedMiliseconds)
    : 0;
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

  const elapsedMsRef = useRef(0);
  const startedAtRef = useRef(null);
  const activeTimerKeyRef = useRef(null);

  // Close the snackbar after openedMiliseconds, pausing on hover or focus.
  useEffect(() => {
    if (!opened || !hasAutoDismiss) {
      activeTimerKeyRef.current = null;
      elapsedMsRef.current = 0;
      startedAtRef.current = null;
      return undefined;
    }

    const nextTimerKey = `${severity}\0${message}\0${notificationKey ?? ''}`;
    if (activeTimerKeyRef.current !== nextTimerKey) {
      activeTimerKeyRef.current = nextTimerKey;
      elapsedMsRef.current = 0;
      startedAtRef.current = null;
    }

    if (isHovered || isFocusedWithin) {
      startedAtRef.current = null;
      return undefined;
    }

    const delay = Math.max(0, targetDurationMs - elapsedMsRef.current);
    startedAtRef.current = Date.now();
    const timerId = setTimeout(() => {
      activeTimerKeyRef.current = null;
      elapsedMsRef.current = 0;
      startedAtRef.current = null;
      onCloseRef.current();
    }, delay);

    return () => {
      if (startedAtRef.current != null) {
        elapsedMsRef.current += Math.max(0, Date.now() - startedAtRef.current);
        startedAtRef.current = null;
      }
      clearTimeout(timerId);
    };
  }, [
    opened,
    hasAutoDismiss,
    targetDurationMs,
    message,
    severity,
    notificationKey,
    isHovered,
    isFocusedWithin,
  ]);

  useEffect(() => {
    const handleKeyDown = event => {
      if (!opened || event.key !== 'Escape' || event.defaultPrevented) {
        return;
      }
      const wrapper = wrapperRef.current;
      const focusInWrapper =
        wrapper && wrapper.contains(document.activeElement);
      if (
        !focusInWrapper &&
        document.querySelector(
          'dialog[open], [role="dialog"][aria-modal="true"]'
        )
      ) {
        return;
      }
      event.preventDefault();
      onCloseRef.current();
    };

    document.addEventListener('keydown', handleKeyDown);

    const wrapper = wrapperRef.current;
    if (!opened && prevOpenedRef.current) {
      const target = returnFocusRef.current;
      if (wrapper && wrapper.contains(document.activeElement)) {
        if (canTakeFocus(target)) {
          target.focus();
        }
        if (wrapper.contains(document.activeElement)) {
          document.activeElement.blur();
        }
      }
      returnFocusRef.current = null;
    }

    // Restore focus before making the closing toast inert. On open, clear
    // inert before focusing Close, or the browser ignores the focus call.
    if (wrapper) wrapper.inert = !opened;

    if (opened && !prevOpenedRef.current) {
      // An auto-dismissing toast must not take focus: it would vanish from
      // under the reader. Only a persistent toast moves focus to its action.
      if (!hasAutoDismiss) {
        returnFocusRef.current = document.activeElement;
        if (closeButtonRef.current) {
          closeButtonRef.current.focus();
        }
      } else {
        returnFocusRef.current = null;
      }
    }

    prevOpenedRef.current = opened;

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [opened, hasAutoDismiss]);

  useEffect(() => {
    if (opened || !isRendered) return undefined;
    const timerId = setTimeout(() => setIsRendered(false), EXIT_FALLBACK_MS);
    return () => clearTimeout(timerId);
  }, [opened, isRendered]);

  const isAssertive = severity === 'error' || severity === 'warning';
  const fullAnnouncement = `${formatSeverityPrefix(severityPrefix)}${message}`;

  // Mount live regions empty before populating when opened on initial mount or
  // repeating the same message, then clear after announcement so virtual-cursor
  // browse mode does not read duplicate text alongside the visible toast.
  const mountedEmptyRef = useRef(!opened);
  const lastAnnouncedRef = useRef({ key: null, assertive: false, text: '' });
  const [liveAnnouncement, setLiveAnnouncement] = useState({
    assertive: false,
    text: '',
  });

  useEffect(() => {
    if (!opened) {
      mountedEmptyRef.current = true;
      lastAnnouncedRef.current = { key: null, assertive: false, text: '' };
      setLiveAnnouncement({ assertive: false, text: '' });
      return undefined;
    }

    let announceTimer;
    let clearTimer;

    const scheduleClear = () => {
      clearTimer = setTimeout(() => {
        setLiveAnnouncement({ assertive: false, text: '' });
      }, SNACKBAR_LIVE_CLEAR_MS);
    };

    const normalizedKey = notificationKey ?? null;
    const needsDelay =
      !mountedEmptyRef.current ||
      (lastAnnouncedRef.current.text === fullAnnouncement &&
        lastAnnouncedRef.current.assertive === isAssertive &&
        lastAnnouncedRef.current.key !== normalizedKey);

    if (needsDelay) {
      setLiveAnnouncement({ assertive: false, text: '' });
      announceTimer = setTimeout(() => {
        mountedEmptyRef.current = true;
        lastAnnouncedRef.current = {
          key: normalizedKey,
          assertive: isAssertive,
          text: fullAnnouncement,
        };
        setLiveAnnouncement({
          assertive: isAssertive,
          text: fullAnnouncement,
        });
        scheduleClear();
      }, SNACKBAR_ANNOUNCE_DELAY_MS);
    } else {
      lastAnnouncedRef.current = {
        key: normalizedKey,
        assertive: isAssertive,
        text: fullAnnouncement,
      };
      setLiveAnnouncement({
        assertive: isAssertive,
        text: fullAnnouncement,
      });
      scheduleClear();
    }

    return () => {
      clearTimeout(announceTimer);
      clearTimeout(clearTimer);
    };
  }, [opened, isAssertive, fullAnnouncement, notificationKey]);

  return (
    <>
      <div className="mg-u-sr-only" {...getLanguageProps(lang, dir)}>
        <span role="status" aria-atomic="true">
          {!liveAnnouncement.assertive ? liveAnnouncement.text : ''}
        </span>
        <span role="alert" aria-atomic="true">
          {liveAnnouncement.assertive ? liveAnnouncement.text : ''}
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
        onFocus={event => {
          if (!opened) return;
          if (
            hasAutoDismiss &&
            !event.currentTarget.contains(event.relatedTarget)
          ) {
            returnFocusRef.current = event.relatedTarget;
          }
          setIsFocusedWithin(true);
        }}
        onBlur={event => {
          if (event.currentTarget.contains(event.relatedTarget)) {
            return;
          }
          if (
            !event.relatedTarget &&
            typeof document !== 'undefined' &&
            !document.hasFocus()
          ) {
            return;
          }
          setIsFocusedWithin(false);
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
  /** Optional key to reset the timer and re-announce consecutive identical notifications. */
  notificationKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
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
