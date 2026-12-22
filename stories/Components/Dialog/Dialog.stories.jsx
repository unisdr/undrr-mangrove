import React, { useEffect, useId, useRef, useState } from 'react';
import {
  mgDialog,
  mgDialogClose,
  mgDialogDestroy,
} from '../../assets/js/dialog';
import { resolveLanguage } from '../../../.storybook/language';
import { DIALOG_STORY_CONTENT } from './Dialog.story-content';
import { Dialog } from './Dialog';
import { ComboBox } from '../Forms/ComboBox/ComboBox';
import '../../assets/scss/combo-box.scss';

function DialogExample({
  long = false,
  title,
  titleLang,
  titleDir,
  expandedClose = false,
  language,
}) {
  const copy = DIALOG_STORY_CONTENT[language.lang];
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const element = ref.current;
    mgDialog(element);
    return () => mgDialogDestroy(element);
  }, []);
  return (
    <div ref={ref} data-mg-dialog="" lang={language.lang} dir={language.dir}>
      <button
        type="button"
        className="mg-button mg-button-primary"
        data-mg-dialog-trigger=""
        hidden
      >
        {long ? copy.trigger : copy.shortTitle}
      </button>
      <details data-mg-dialog-fallback="">
        <summary>{long ? copy.trigger : copy.shortTitle}</summary>
        <div data-mg-dialog-content="">
          <header className="mg-dialog__header">
            <h2
              id={id}
              lang={titleLang}
              dir={titleDir}
              className="mg-dialog__title"
              data-mg-dialog-title=""
              data-mg-dialog-initial-focus=""
              tabIndex={-1}
            >
              {title || (long ? copy.longTitle : copy.shortTitle)}
            </h2>
            <button
              type="button"
              className="mg-button mg-button-secondary mg-dialog__close"
              data-mg-dialog-close=""
              hidden
            >
              {expandedClose ? copy.expandedClose : copy.close}
            </button>
          </header>
          <div className="mg-dialog__body mg-content">
            <p>{long ? copy.longBody : copy.shortBody}</p>
            {long &&
              Array.from({ length: 12 }, (_, index) => (
                <section key={index}>
                  <h3>
                    {copy.section} {index + 1}
                  </h3>
                  <p>{copy.paragraph}</p>
                </section>
              ))}
          </div>
        </div>
      </details>
    </div>
  );
}

/**
 * Transactional fixtures are English only: they demonstrate the contract,
 * not translated product copy. Direction still follows the toolbar.
 */
function TransactionalExample({ variant, dir }) {
  const ref = useRef(null);
  const formRef = useRef(null);
  const keepRef = useRef(null);
  const id = useId();
  const dirty = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState('');
  const destructive = variant === 'destructive';
  const unsaved = variant === 'unsaved';

  useEffect(() => {
    const element = ref.current;
    mgDialog(element);
    // The application owns dirty-form detection and the discard decision.
    const beforeClose = event => {
      if (!unsaved || !dirty.current) return;
      event.preventDefault();
      setConfirming(true);
      keepRef.current?.focus();
    };
    element.addEventListener('mg-dialog:beforeclose', beforeClose);
    return () => {
      element.removeEventListener('mg-dialog:beforeclose', beforeClose);
      mgDialogDestroy(element);
    };
  }, [unsaved]);

  useEffect(() => {
    if (confirming) keepRef.current?.focus();
  }, [confirming]);

  const close = message => {
    dirty.current = false;
    setConfirming(false);
    if (mgDialogClose(ref.current)) setStatus(message);
  };
  const keepEditing = () => {
    setConfirming(false);
    formRef.current?.querySelector('input')?.focus();
  };
  const discard = () => {
    formRef.current?.reset();
    close('');
  };
  const save = event => {
    // A real application posts the form or saves it with fetch first.
    event.preventDefault();
    close('Settings saved.');
  };

  const trigger = destructive ? (
    <a
      href="/events/42/delete"
      className="mg-button mg-button-secondary"
      data-mg-dialog-trigger=""
    >
      Delete event
    </a>
  ) : unsaved ? (
    <button
      type="button"
      className="mg-button mg-button-primary"
      data-mg-dialog-trigger=""
      hidden
    >
      Edit contact details
    </button>
  ) : (
    <a
      href="/settings/instance/edit"
      className="mg-button mg-button-primary"
      data-mg-dialog-trigger=""
    >
      Edit instance settings
    </a>
  );

  const footer = destructive ? (
    <footer className="mg-dialog__footer">
      <button
        type="button"
        className="mg-button mg-button-secondary"
        data-mg-dialog-close=""
        hidden
      >
        Cancel
      </button>
      <button
        type="button"
        className="mg-button mg-button-primary"
        onClick={() => close('Event deleted.')}
      >
        Delete event
      </button>
    </footer>
  ) : (
    <footer className="mg-dialog__footer">
      {unsaved && (
        <div
          role="group"
          aria-labelledby={`${id}-discard`}
          hidden={!confirming}
          style={{
            display: confirming ? 'flex' : 'none',
            flexBasis: '100%',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'var(--mg-spacing-100)',
          }}
        >
          <p id={`${id}-discard`} style={{ margin: 0, flex: '1 1 12rem' }}>
            Discard your unsaved changes?
          </p>
          <button
            ref={keepRef}
            type="button"
            className="mg-button mg-button-secondary"
            onClick={keepEditing}
          >
            Keep editing
          </button>
          <button
            type="button"
            className="mg-button mg-button-primary"
            onClick={discard}
          >
            Discard changes
          </button>
        </div>
      )}
      <button
        type="button"
        className="mg-button mg-button-secondary"
        data-mg-dialog-close=""
        hidden
      >
        Cancel
      </button>
      <button type="submit" className="mg-button mg-button-primary">
        Save changes
      </button>
    </footer>
  );

  return (
    <div>
      <div
        ref={ref}
        data-mg-dialog="transactional"
        data-mg-dialog-destructive={destructive ? '' : undefined}
        lang="en"
        dir={dir}
      >
        {trigger}
        <div data-mg-dialog-content="" hidden>
          <header className="mg-dialog__header">
            <h2
              id={`${id}-title`}
              className="mg-dialog__title"
              data-mg-dialog-title=""
            >
              {destructive
                ? 'Delete “Flood risk workshop”?'
                : unsaved
                  ? 'Edit contact details'
                  : 'Edit instance settings'}
            </h2>
            {!destructive && (
              <button
                type="button"
                className="mg-button mg-button-secondary mg-dialog__close"
                data-mg-dialog-close=""
                hidden
              >
                Close
              </button>
            )}
          </header>
          {destructive ? (
            <>
              <div className="mg-dialog__body">
                <p id={`${id}-description`} data-mg-dialog-description="">
                  This permanently deletes the event and its 3 registrations.
                  You cannot undo this.
                </p>
              </div>
              {footer}
            </>
          ) : (
            <form
              ref={formRef}
              action={unsaved ? '/contacts/7/edit' : '/settings/instance/edit'}
              method="post"
              onSubmit={save}
              onInput={() => {
                dirty.current = true;
              }}
            >
              <div className="mg-dialog__body">
                <div className="mg-form-field">
                  <label className="mg-form-label" htmlFor={`${id}-name`}>
                    {unsaved ? 'Full name' : 'Instance name'}{' '}
                    <span
                      className="mg-form-label__required"
                      aria-hidden="true"
                    >
                      (required)
                    </span>
                  </label>
                  <input
                    id={`${id}-name`}
                    className="mg-form-input"
                    name="name"
                    required
                    defaultValue={unsaved ? 'Amina Diallo' : 'DELTA Resilience'}
                  />
                </div>
                <div className="mg-form-field">
                  <label className="mg-form-label" htmlFor={`${id}-second`}>
                    {unsaved ? 'Email address' : 'Contact email'}
                  </label>
                  <input
                    id={`${id}-second`}
                    className="mg-form-input"
                    name="email"
                    type="email"
                    defaultValue={
                      unsaved ? 'amina@example.org' : 'support@example.org'
                    }
                  />
                </div>
              </div>
              {footer}
            </form>
          )}
        </div>
      </div>
      <p role="status">{status}</p>
    </div>
  );
}

const renderTransactional = variant => (args, context) => {
  const { dir } = resolveLanguage(context.globals);
  return (
    <TransactionalExample
      key={`${variant}-${dir}`}
      variant={variant}
      dir={dir}
    />
  );
};

const renderExample = (args, context) => {
  const language = resolveLanguage(context.globals);
  return (
    <DialogExample
      key={`${language.lang}-${language.dir}`}
      {...args}
      language={language}
    />
  );
};

// The vanilla fixtures keep their own controls; the React stories use the
// Dialog props that the meta's component supplies.
const VANILLA_CONTROLS = {
  controls: {
    include: ['long', 'title', 'titleLang', 'titleDir', 'expandedClose'],
  },
};

export default {
  title: 'Components/Dialog',
  component: Dialog,
  parameters: {
    docs: { source: { html: true }, story: { inline: false, height: '600px' } },
    ...VANILLA_CONTROLS,
  },
  render: renderExample,
};
export const ShortMessage = { name: 'Short message' };
export const LongReading = { name: 'Long reading', args: { long: true } };

export const LongTitle = {
  name: 'Long title',
  args: {
    title: 'Katastrophenrisikomanagement und gemeinschaftliche Resilienz',
    titleLang: 'de',
    titleDir: 'ltr',
  },
};

// A distinct text-expansion stress condition, not a separate locale export.
export const ExpandedCloseLabel = {
  name: 'Expanded Close label',
  args: { long: true, expandedClose: true },
};

// Opt-in transactional mode: footer actions, no backdrop dismiss and a
// cancellable mg-dialog:beforeclose event.
export const EditForm = {
  name: 'Transactional: edit form',
  render: renderTransactional('edit'),
};

export const DestructiveConfirmation = {
  name: 'Transactional: destructive confirmation',
  render: renderTransactional('destructive'),
};

export const UnsavedChanges = {
  name: 'Transactional: unsaved changes',
  render: renderTransactional('unsaved'),
};

// React wrapper stories. They drive the same dialog.js as the stories above.
// The transactional copy is English only; direction follows the toolbar.
const REACT_PARAMETERS = {
  docs: { source: { html: false } },
  controls: { include: [] },
};

const hazards = [
  { id: 'cyclone', label: 'Tropical cyclone' },
  { id: 'drought', label: 'Drought' },
  { id: 'earthquake', label: 'Earthquake' },
  { id: 'flood', label: 'Flood' },
  { id: 'wildfire', label: 'Wildfire' },
];

function ReactReadingExample({ language }) {
  const copy = DIALOG_STORY_CONTENT[language.lang];
  return (
    <Dialog
      title={copy.longTitle}
      trigger={copy.trigger}
      lang={language.lang}
      dir={language.dir}
    >
      <p>{copy.longBody}</p>
      {Array.from({ length: 6 }, (_, index) => (
        <section key={index}>
          <h3>
            {copy.section} {index + 1}
          </h3>
          <p>{copy.paragraph}</p>
        </section>
      ))}
    </Dialog>
  );
}

function ReactEditFormExample({ dir }) {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState(null);
  const [status, setStatus] = useState('');
  const id = useId();
  return (
    <div dir={dir}>
      <button
        type="button"
        className="mg-button mg-button-primary"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Edit hazard settings
      </button>
      <Dialog
        mode="transactional"
        title="Edit hazard settings"
        open={open}
        onOpenChange={setOpen}
        lang="en"
        dir={dir}
        formProps={{
          onSubmit: event => {
            // A real application saves the form with fetch first.
            event.preventDefault();
            setOpen(false);
            setStatus('Hazard settings saved.');
          },
        }}
        footer={
          <>
            <button
              type="button"
              className="mg-button mg-button-secondary"
              data-mg-dialog-close=""
            >
              Cancel
            </button>
            <button type="submit" className="mg-button mg-button-primary">
              Save changes
            </button>
          </>
        }
      >
        <div className="mg-form-field">
          <label className="mg-form-label" htmlFor={`${id}-name`}>
            Event name
          </label>
          <input
            id={`${id}-name`}
            className="mg-form-input"
            name="name"
            defaultValue="Flood risk workshop"
          />
        </div>
        {/* The suggestion list must render inside the modal dialog: content
            outside it is inert while the dialog is open. */}
        <div ref={setHost}>
          <ComboBox
            label="Hazard type"
            name="hazard"
            items={hazards}
            placeholder="Search hazards"
            openButtonLabel="Show suggested hazards"
            popoverContainer={host}
          />
        </div>
      </Dialog>
      <p role="status">{status}</p>
    </div>
  );
}

function ReactDestructiveExample({ dir }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  return (
    <div dir={dir}>
      <button
        type="button"
        className="mg-button mg-button-secondary"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Delete event
      </button>
      <Dialog
        mode="transactional"
        destructive
        closeButton={false}
        title="Delete “Flood risk workshop”?"
        description="This permanently deletes the event and its 3 registrations. You cannot undo this."
        open={open}
        onOpenChange={setOpen}
        lang="en"
        dir={dir}
        footer={
          <>
            <button
              type="button"
              className="mg-button mg-button-secondary"
              data-mg-dialog-close=""
            >
              Cancel
            </button>
            <button
              type="button"
              className="mg-button mg-button-primary"
              onClick={() => {
                setOpen(false);
                setStatus('Event deleted.');
              }}
            >
              Delete event
            </button>
          </>
        }
      />
      <p role="status">{status}</p>
    </div>
  );
}

function ReactUnsavedChangesExample({ dir }) {
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState('');
  const formRef = useRef(null);
  const keepRef = useRef(null);
  const id = useId();

  useEffect(() => {
    if (confirming) keepRef.current?.focus();
  }, [confirming]);

  const finish = message => {
    setDirty(false);
    setConfirming(false);
    setOpen(false);
    setStatus(message);
  };

  return (
    <div dir={dir}>
      <button
        type="button"
        className="mg-button mg-button-primary"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Edit contact details
      </button>
      <Dialog
        mode="transactional"
        title="Edit contact details"
        open={open}
        onOpenChange={setOpen}
        // The application owns dirty-form detection. Escape, Close and
        // Cancel ask first; setting `open` to false does not.
        onBeforeClose={event => {
          if (!dirty) return;
          event.preventDefault();
          setConfirming(true);
        }}
        onClose={reason => {
          if (reason === 'programmatic') return;
          formRef.current?.reset();
          setStatus('');
        }}
        lang="en"
        dir={dir}
        formProps={{
          ref: formRef,
          onInput: () => setDirty(true),
          onSubmit: event => {
            event.preventDefault();
            finish('Contact details saved.');
          },
        }}
        footer={
          <>
            <div
              role="group"
              aria-labelledby={`${id}-discard`}
              hidden={!confirming}
              style={{
                display: confirming ? 'flex' : 'none',
                flexBasis: '100%',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 'var(--mg-spacing-100)',
              }}
            >
              <p id={`${id}-discard`} style={{ margin: 0, flex: '1 1 12rem' }}>
                Discard your unsaved changes?
              </p>
              <button
                ref={keepRef}
                type="button"
                className="mg-button mg-button-secondary"
                onClick={() => {
                  setConfirming(false);
                  formRef.current?.querySelector('input')?.focus();
                }}
              >
                Keep editing
              </button>
              <button
                type="button"
                className="mg-button mg-button-primary"
                onClick={() => {
                  formRef.current?.reset();
                  finish('');
                }}
              >
                Discard changes
              </button>
            </div>
            <button
              type="button"
              className="mg-button mg-button-secondary"
              data-mg-dialog-close=""
            >
              Cancel
            </button>
            <button type="submit" className="mg-button mg-button-primary">
              Save changes
            </button>
          </>
        }
      >
        <div className="mg-form-field">
          <label className="mg-form-label" htmlFor={`${id}-name`}>
            Full name{' '}
            <span className="mg-form-label__required" aria-hidden="true">
              (required)
            </span>
          </label>
          <input
            id={`${id}-name`}
            className="mg-form-input"
            name="name"
            required
            defaultValue="Amina Diallo"
          />
        </div>
        <div className="mg-form-field">
          <label className="mg-form-label" htmlFor={`${id}-email`}>
            Email address
          </label>
          <input
            id={`${id}-email`}
            className="mg-form-input"
            name="email"
            type="email"
            defaultValue="amina@example.org"
          />
        </div>
      </Dialog>
      <p role="status">{status}</p>
    </div>
  );
}

const renderReact = Example => (args, context) => {
  const language = resolveLanguage(context.globals);
  return (
    <Example
      key={`${language.lang}-${language.dir}`}
      language={language}
      dir={language.dir}
    />
  );
};

export const ReactReading = {
  name: 'React: reading',
  render: renderReact(ReactReadingExample),
  parameters: REACT_PARAMETERS,
};

export const ReactEditForm = {
  name: 'React: edit form with ComboBox',
  render: renderReact(ReactEditFormExample),
  parameters: REACT_PARAMETERS,
};

export const ReactDestructive = {
  name: 'React: destructive confirmation',
  render: renderReact(ReactDestructiveExample),
  parameters: REACT_PARAMETERS,
};

export const ReactUnsavedChanges = {
  name: 'React: unsaved changes',
  render: renderReact(ReactUnsavedChangesExample),
  parameters: REACT_PARAMETERS,
};
