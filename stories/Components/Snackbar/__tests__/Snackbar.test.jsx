import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { axe } from 'jest-axe';
import Snackbar, {
  DEFAULT_SNACKBAR_LABELS,
  SNACKBAR_ANNOUNCE_DELAY_MS,
  SNACKBAR_LIVE_CLEAR_MS,
} from '../Snackbar';
import {
  LABELS_AR,
  LABELS_ES,
  LABELS_FR,
  LABELS_JA,
  LABELS_RU,
  LABELS_ZH,
} from '../_labels';

function renderOpened(ui) {
  jest.useFakeTimers();
  const result = render(ui);
  act(() => {
    jest.advanceTimersByTime(SNACKBAR_ANNOUNCE_DELAY_MS);
  });
  return result;
}

describe('Snackbar', () => {
  const defaultProps = {
    severity: 'info',
    opened: true,
    message: 'Test notification',
    onClose: jest.fn(),
  };

  afterEach(() => {
    defaultProps.onClose.mockClear();
    jest.useRealTimers();
  });

  // --------------------------------------------------
  // Rendering & live regions
  // --------------------------------------------------

  it('renders the message when opened', () => {
    render(<Snackbar {...defaultProps} />);
    expect(screen.getByText('Test notification')).toBeInTheDocument();
  });

  it('renders a close button', () => {
    render(<Snackbar {...defaultProps} />);
    expect(
      screen.getByRole('button', { name: 'Close notification' })
    ).toBeInTheDocument();
  });

  it('populates only the polite status live region for info and success', () => {
    const { rerender } = renderOpened(
      <Snackbar {...defaultProps} severity="info" />
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Info notification: Test notification'
    );
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();

    rerender(<Snackbar {...defaultProps} severity="success" />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Success notification: Test notification'
    );
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  it.each([
    ['error', 'Error notification:'],
    ['warning', 'Warning notification:'],
  ])(
    'populates only the assertive alert live region for %s',
    (severity, prefix) => {
      renderOpened(<Snackbar {...defaultProps} severity={severity} />);
      expect(screen.getByRole('alert')).toHaveTextContent(
        `${prefix} Test notification`
      );
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    }
  );

  it('defaults severity to info', () => {
    const { container } = render(
      <Snackbar opened message="Hi" onClose={() => {}} />
    );
    expect(container.querySelector('.mg-snackbar__info')).toBeInTheDocument();
    expect(container.querySelector('.mg-snackbar__undefined')).toBeNull();
  });

  it('renders static Notice without a second live region or aria-live wrapper', () => {
    const { container } = render(<Snackbar {...defaultProps} />);
    const notice = container.querySelector('.mg-notice');
    expect(notice).toBeInTheDocument();
    expect(notice).not.toHaveAttribute('role');
    expect(notice).not.toHaveAttribute('aria-live');
    expect(container.querySelector('[aria-live]')).not.toBeInTheDocument();
  });

  it('renders through Notice with the mapped variant', () => {
    const { container } = render(
      <Snackbar {...defaultProps} severity="success" />
    );
    expect(container.querySelector('.mg-notice--positive')).toBeInTheDocument();
    expect(container.querySelector('.mg-notice__icon svg')).toBeInTheDocument();
  });

  it('keeps permanent empty live regions outside aria-hidden aside while closed', () => {
    const { container } = render(<Snackbar {...defaultProps} opened={false} />);
    const aside = container.querySelector('aside.mg-snackbar-wrapper');
    const status = screen.getByRole('status');
    const alert = screen.getByRole('alert');

    expect(aside).toHaveAttribute('aria-hidden', 'true');
    expect(aside).not.toContainElement(status);
    expect(aside).not.toContainElement(alert);
    expect(status).toBeEmptyDOMElement();
    expect(alert).toBeEmptyDOMElement();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('clears and repopulates the live region when closed and reopened with the same message', () => {
    const { rerender } = renderOpened(<Snackbar {...defaultProps} opened />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Info notification: Test notification'
    );

    rerender(<Snackbar {...defaultProps} opened={false} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    rerender(<Snackbar {...defaultProps} opened />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Info notification: Test notification'
    );
  });

  it('delays initial-mount live-region population by SNACKBAR_ANNOUNCE_DELAY_MS and clears the duplicate live buffer after announcement', () => {
    jest.useFakeTimers();
    render(<Snackbar {...defaultProps} opened />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    act(() => {
      jest.advanceTimersByTime(SNACKBAR_ANNOUNCE_DELAY_MS - 1);
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Info notification: Test notification'
    );

    act(() => {
      jest.advanceTimersByTime(SNACKBAR_LIVE_CLEAR_MS);
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByText('Test notification')).toBeInTheDocument();
  });

  it('resets auto-dismiss and re-announces consecutive identical queued notifications when notificationKey changes', () => {
    jest.useFakeTimers();
    const { container, rerender } = render(
      <Snackbar
        {...defaultProps}
        opened
        openedMiliseconds={4000}
        notificationKey={1}
      />
    );
    const aside = container.querySelector('aside.mg-snackbar-wrapper');

    act(() => {
      jest.advanceTimersByTime(SNACKBAR_ANNOUNCE_DELAY_MS);
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Info notification: Test notification'
    );

    // First queued notification expires at 4000ms; parent immediately advances queue to identical message with key 2.
    act(() => {
      jest.advanceTimersByTime(4000 - SNACKBAR_ANNOUNCE_DELAY_MS);
    });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    defaultProps.onClose.mockClear();

    rerender(
      <Snackbar
        {...defaultProps}
        opened
        openedMiliseconds={4000}
        notificationKey={2}
      />
    );
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    act(() => {
      jest.advanceTimersByTime(SNACKBAR_ANNOUNCE_DELAY_MS);
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Info notification: Test notification'
    );

    // Hover and leave must NOT dismiss in 0ms; remaining time stays ~3900ms.
    fireEvent.mouseEnter(aside);
    fireEvent.mouseLeave(aside);
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(4000 - SNACKBAR_ANNOUNCE_DELAY_MS - 1);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the body hidden but mounted during the exit animation while clearing live regions', () => {
    jest.useFakeTimers();
    const { container, rerender } = render(
      <Snackbar {...defaultProps} opened />
    );

    rerender(<Snackbar {...defaultProps} opened={false} />);
    const wrapper = container.querySelector('.mg-snackbar-wrapper');
    expect(wrapper).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.mg-snackbar')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();

    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(container.querySelector('.mg-snackbar')).not.toBeInTheDocument();
  });

  // --------------------------------------------------
  // Focus management (#1588)
  // --------------------------------------------------

  it('does not take focus when it auto-dismisses', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender } = render(
      <Snackbar {...defaultProps} opened={false} openedMiliseconds={3000} />
    );
    rerender(<Snackbar {...defaultProps} opened openedMiliseconds={3000} />);

    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('focuses the close button when a persistent snackbar opens and restores focus on close', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender } = render(<Snackbar {...defaultProps} opened={false} />);
    rerender(<Snackbar {...defaultProps} opened />);
    expect(
      screen.getByRole('button', { name: 'Close notification' })
    ).toHaveFocus();

    rerender(<Snackbar {...defaultProps} opened={false} />);
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('restores focus to trigger when dismissed via Escape', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    let isOpen = false;
    const handleClose = jest.fn(() => {
      isOpen = false;
    });
    const { rerender } = render(
      <Snackbar {...defaultProps} opened={isOpen} onClose={handleClose} />
    );

    isOpen = true;
    rerender(
      <Snackbar {...defaultProps} opened={isOpen} onClose={handleClose} />
    );
    expect(
      screen.getByRole('button', { name: 'Close notification' })
    ).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);

    rerender(
      <Snackbar {...defaultProps} opened={isOpen} onClose={handleClose} />
    );
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  // --------------------------------------------------
  // Severity variants
  // --------------------------------------------------

  it.each(['error', 'warning', 'info', 'success'])(
    'applies correct class for %s severity',
    severity => {
      const { container } = render(
        <Snackbar {...defaultProps} severity={severity} />
      );
      expect(
        container.querySelector(`.mg-snackbar__${severity}`)
      ).toBeInTheDocument();
    }
  );

  it('renders sentence-case screen reader prefix with severity', () => {
    const { container } = renderOpened(
      <Snackbar {...defaultProps} severity="error" />
    );
    const srPrefix = container.querySelector(
      '.mg-snackbar__message .mg-u-sr-only'
    );
    expect(srPrefix).toHaveTextContent('Error notification:');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Error notification: Test notification'
    );
  });

  // --------------------------------------------------
  // Close behavior
  // --------------------------------------------------

  it('calls onClose when close button is clicked', () => {
    render(<Snackbar {...defaultProps} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close notification' }));
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose on Escape key press', () => {
    render(<Snackbar {...defaultProps} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('does not call onClose on Escape when not opened', () => {
    render(<Snackbar {...defaultProps} opened={false} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(defaultProps.onClose).not.toHaveBeenCalled();
  });

  // --------------------------------------------------
  // Auto-dismiss & hover/focus pause
  // --------------------------------------------------

  it('auto-dismisses after openedMiliseconds', () => {
    jest.useFakeTimers();

    render(<Snackbar {...defaultProps} openedMiliseconds={3000} />);

    expect(defaultProps.onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(3000);
    });

    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('does not auto-dismiss when openedMiliseconds is not set', () => {
    jest.useFakeTimers();

    render(<Snackbar {...defaultProps} />);

    act(() => {
      jest.advanceTimersByTime(10000);
    });

    expect(defaultProps.onClose).not.toHaveBeenCalled();
  });

  it('pauses auto-dismiss on pointer hover and resumes with remaining time on leave', () => {
    jest.useFakeTimers();
    const { container } = render(
      <Snackbar {...defaultProps} openedMiliseconds={5000} />
    );
    const aside = container.querySelector('aside.mg-snackbar-wrapper');

    act(() => {
      jest.advanceTimersByTime(2000);
    });
    fireEvent.mouseEnter(aside);

    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    fireEvent.mouseLeave(aside);

    act(() => {
      jest.advanceTimersByTime(2999);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('pauses auto-dismiss on focus within and resumes with remaining time on blur outside', () => {
    jest.useFakeTimers();
    const outsideButton = document.createElement('button');
    document.body.appendChild(outsideButton);

    const { container } = render(
      <Snackbar {...defaultProps} openedMiliseconds={5000} />
    );
    const aside = container.querySelector('aside.mg-snackbar-wrapper');
    const closeButton = screen.getByRole('button', {
      name: 'Close notification',
    });

    act(() => {
      jest.advanceTimersByTime(1500);
    });
    fireEvent.focus(closeButton);

    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    // Moving focus to an element still inside the wrapper keeps it paused.
    fireEvent.blur(closeButton, { relatedTarget: aside });
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    fireEvent.blur(closeButton, { relatedTarget: outsideButton });
    act(() => {
      jest.advanceTimersByTime(3499);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    outsideButton.remove();
  });

  it('stays paused while both hovered and focused until both leave', () => {
    jest.useFakeTimers();
    const outsideButton = document.createElement('button');
    document.body.appendChild(outsideButton);

    const { container } = render(
      <Snackbar {...defaultProps} openedMiliseconds={4000} />
    );
    const aside = container.querySelector('aside.mg-snackbar-wrapper');
    const closeButton = screen.getByRole('button', {
      name: 'Close notification',
    });

    act(() => {
      jest.advanceTimersByTime(1000);
    });
    fireEvent.mouseEnter(aside);
    fireEvent.focus(closeButton);

    // Leaving with pointer while focus remains stays paused.
    fireEvent.mouseLeave(aside);
    act(() => {
      jest.advanceTimersByTime(6000);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    // Leaving focus resumes for the remaining 3000ms.
    fireEvent.blur(closeButton, { relatedTarget: outsideButton });
    act(() => {
      jest.advanceTimersByTime(2999);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
    outsideButton.remove();
  });

  it('resets hover and focus state across Escape dismissal and exit hover so reopening times cleanly', () => {
    jest.useFakeTimers();
    const { container, rerender } = render(
      <Snackbar {...defaultProps} opened openedMiliseconds={5000} />
    );
    const aside = container.querySelector('aside.mg-snackbar-wrapper');

    act(() => {
      jest.advanceTimersByTime(2000);
    });
    fireEvent.mouseEnter(aside);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);

    rerender(
      <Snackbar {...defaultProps} opened={false} openedMiliseconds={5000} />
    );
    // Hovering or focusing during the 400ms exit transition must be ignored.
    fireEvent.mouseEnter(aside);
    fireEvent.focus(aside);

    defaultProps.onClose.mockClear();
    rerender(<Snackbar {...defaultProps} opened openedMiliseconds={5000} />);

    act(() => {
      jest.advanceTimersByTime(4999);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('resets the countdown when message changes while open', () => {
    jest.useFakeTimers();
    const { rerender } = render(
      <Snackbar {...defaultProps} message="First" openedMiliseconds={4000} />
    );

    act(() => {
      jest.advanceTimersByTime(3000);
    });
    rerender(
      <Snackbar {...defaultProps} message="Second" openedMiliseconds={4000} />
    );

    act(() => {
      jest.advanceTimersByTime(3999);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it.each([0, -500, Infinity, Number.NaN])(
    'treats non-positive or non-finite openedMiliseconds (%s) as persistent',
    invalidDelay => {
      jest.useFakeTimers();
      render(<Snackbar {...defaultProps} openedMiliseconds={invalidDelay} />);

      expect(
        screen.getByRole('button', { name: 'Close notification' })
      ).toHaveFocus();

      act(() => {
        jest.advanceTimersByTime(10000);
      });
      expect(defaultProps.onClose).not.toHaveBeenCalled();
    }
  );

  it('preserves elapsed time when openedMiliseconds updates while open', () => {
    jest.useFakeTimers();
    const { rerender } = render(
      <Snackbar {...defaultProps} openedMiliseconds={5000} />
    );

    act(() => {
      jest.advanceTimersByTime(2000);
    });
    rerender(<Snackbar {...defaultProps} openedMiliseconds={8000} />);

    act(() => {
      jest.advanceTimersByTime(5999);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps timer paused on blur when window loses focus (relatedTarget null and document.hasFocus false)', () => {
    jest.useFakeTimers();
    const hasFocusSpy = jest.spyOn(document, 'hasFocus').mockReturnValue(false);

    render(<Snackbar {...defaultProps} openedMiliseconds={3000} />);
    const closeButton = screen.getByRole('button', {
      name: 'Close notification',
    });

    fireEvent.focus(closeButton);
    fireEvent.blur(closeButton, { relatedTarget: null });

    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(defaultProps.onClose).not.toHaveBeenCalled();
    hasFocusSpy.mockRestore();
  });

  it('restores focus to where focus entered a timed toast and ignores Escape owned by an open modal dialog', () => {
    const opener = document.createElement('button');
    const laterField = document.createElement('input');
    const modal = document.createElement('dialog');
    modal.setAttribute('open', '');
    document.body.append(opener, laterField, modal);
    opener.focus();

    const { rerender } = render(
      <Snackbar {...defaultProps} opened openedMiliseconds={5000} />
    );

    // Escape does not dismiss Snackbar when an open modal dialog is present and focus is outside Snackbar.
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(defaultProps.onClose).not.toHaveBeenCalled();
    modal.remove();

    // User tabs to another field, then focuses Close inside the timed toast.
    laterField.focus();
    const closeButton = screen.getByRole('button', {
      name: 'Close notification',
    });
    fireEvent.focus(closeButton, { relatedTarget: laterField });

    rerender(
      <Snackbar {...defaultProps} opened={false} openedMiliseconds={5000} />
    );
    expect(laterField).toHaveFocus();

    opener.remove();
    laterField.remove();
  });

  // --------------------------------------------------
  // Internationalization & overrides
  // --------------------------------------------------

  it.each([
    ['en', 'ltr', DEFAULT_SNACKBAR_LABELS, ' '],
    ['ar', 'rtl', LABELS_AR, ' '],
    ['es', 'ltr', LABELS_ES, ' '],
    ['fr', 'ltr', LABELS_FR, ' '],
    ['ja', 'ltr', LABELS_JA, ''],
    ['ru', 'ltr', LABELS_RU, ' '],
    ['zh', 'ltr', LABELS_ZH, ''],
  ])(
    'renders localized severity announcements and metadata for %s',
    (lang, expectedDir, catalogue, sep) => {
      const { container } = renderOpened(
        <Snackbar
          {...defaultProps}
          severity="error"
          lang={lang}
          message="Saved"
        />
      );
      const aside = container.querySelector('aside.mg-snackbar-wrapper');
      const liveRegionRoot = container.firstElementChild;

      expect(aside).toHaveAttribute('lang', lang);
      expect(aside).toHaveAttribute('dir', expectedDir);
      expect(liveRegionRoot).toHaveAttribute('lang', lang);
      expect(liveRegionRoot).toHaveAttribute('dir', expectedDir);

      expect(
        screen.getByRole('button', { name: catalogue.closeAriaLabel })
      ).toHaveTextContent(catalogue.closeLabel);
      expect(screen.getByRole('alert').textContent).toBe(
        `${catalogue.severityError}${sep}Saved`
      );
      expect(
        container.querySelector('.mg-snackbar__message .mg-u-sr-only')
          .textContent
      ).toBe(`${catalogue.severityError}${sep}`);
    }
  );

  it('resolves all four severity keys across supported locales and respects explicit overrides', () => {
    const { rerender, container } = renderOpened(
      <Snackbar
        {...defaultProps}
        lang="fr"
        severity="warning"
        labels={{
          severityWarning: 'Alerte personnalisée\u00A0:',
          closeLabel: 'OK',
        }}
        message="Quota"
      />
    );

    expect(screen.getByRole('alert').textContent).toBe(
      'Alerte personnalisée\u00A0: Quota'
    );
    expect(
      screen.getByRole('button', { name: LABELS_FR.closeAriaLabel })
    ).toHaveTextContent('OK');

    rerender(
      <Snackbar {...defaultProps} lang="ar" severity="success" message="تم" />
    );
    expect(container.querySelector('aside')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('status')).toHaveTextContent(
      `${LABELS_AR.severitySuccess} تم`
    );

    rerender(
      <Snackbar
        {...defaultProps}
        lang="ar"
        dir="ltr"
        severity="info"
        message="Info"
      />
    );
    expect(container.querySelector('aside')).toHaveAttribute('dir', 'ltr');
    expect(screen.getByRole('status')).toHaveTextContent(
      `${LABELS_AR.severityInfo} Info`
    );

    rerender(
      <Snackbar
        {...defaultProps}
        lang="ar"
        severity="warning"
        message="تنبيه"
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      `${LABELS_AR.severityWarning} تنبيه`
    );

    rerender(
      <Snackbar
        {...defaultProps}
        lang="ru"
        severity="success"
        message="Готово"
      />
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      `${LABELS_RU.severitySuccess} Готово`
    );

    const severityKeys = [
      'severityError',
      'severityWarning',
      'severityInfo',
      'severitySuccess',
    ];
    for (const [catalogue, suffix] of [
      [DEFAULT_SNACKBAR_LABELS, ':'],
      [LABELS_AR, ':'],
      [LABELS_ES, ':'],
      [LABELS_FR, '\u00A0:'],
      [LABELS_JA, '：'],
      [LABELS_RU, ':'],
      [LABELS_ZH, '：'],
    ]) {
      const values = severityKeys.map(key => catalogue[key]);
      expect(new Set(values).size).toBe(severityKeys.length);
      for (const value of values) {
        expect(value).toMatch(new RegExp(`${suffix}$`));
        expect(value.trim().length).toBeGreaterThan(suffix.length);
      }
    }
  });

  // --------------------------------------------------
  // Open/close state classes
  // --------------------------------------------------

  it('applies open class when opened is true', () => {
    const { container } = render(<Snackbar {...defaultProps} opened={true} />);
    expect(
      container.querySelector('.mg-snackbar-wrapper__open')
    ).toBeInTheDocument();
  });

  it('does not apply open class when opened is false', () => {
    const { container } = render(<Snackbar {...defaultProps} opened={false} />);
    expect(
      container.querySelector('.mg-snackbar-wrapper__open')
    ).not.toBeInTheDocument();
  });

  // --------------------------------------------------
  // Accessibility
  // --------------------------------------------------

  it('has no a11y violations across closed, info, error and Arabic RTL states', async () => {
    const { container, rerender } = render(
      <Snackbar {...defaultProps} opened={false} />
    );
    expect(await axe(container)).toHaveNoViolations();

    rerender(<Snackbar {...defaultProps} opened severity="info" />);
    expect(await axe(container)).toHaveNoViolations();

    rerender(<Snackbar {...defaultProps} opened severity="error" />);
    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <Snackbar
        {...defaultProps}
        opened
        severity="warning"
        lang="ar"
        message="تحذير"
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
