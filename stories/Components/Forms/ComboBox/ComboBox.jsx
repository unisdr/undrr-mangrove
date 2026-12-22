/** A React-only Combobox using Mangrove's control roles and React Aria behaviour. */
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import PropTypes from 'prop-types';
import {
  Button,
  ComboBox as AriaComboBox,
  FieldError,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Text,
  useLocale,
} from 'react-aria-components';
import { createLabelResolver } from '../../../../src/i18n';
import {
  getPhysicalPlacement,
  getPopoverFit,
  keepFocusedOptionInView,
  POPOVER_OFFSET,
  scrollCarriesPopover,
} from './popoverFit';
import { FieldMarker } from '../_FieldMarker';
import { getFormFieldLabels } from '../_labels';

export { DEFAULT_FORM_FIELD_LABELS, getFormFieldLabels } from '../_labels';

const EMPTY_ITEMS = [];

const resolveLabels = createLabelResolver(
  { open: 'Show suggestions', choose: 'Select an item from the list.' },
  {
    ar: { open: 'عرض الاقتراحات', choose: 'اختر عنصراً من القائمة.' },
    es: {
      open: 'Mostrar sugerencias',
      choose: 'Seleccione un elemento de la lista.',
    },
    fr: {
      open: 'Afficher les suggestions',
      choose: 'Sélectionnez un élément de la liste.',
    },
    ja: { open: '候補を表示', choose: 'リストから項目を選択してください。' },
    ru: { open: 'Показать варианты', choose: 'Выберите элемент из списка.' },
    zh: { open: '显示建议', choose: '请从列表中选择一项。' },
  }
);

/** @typedef {{id: string | number, label: string}} ComboBoxItem */

/**
 * Searchable field for choosing an item or entering a custom value.
 *
 * @param {Object} props
 * @param {string} props.label Field label
 * @param {string} [props.id] ID for the text input
 * @param {boolean} [props.hideLabel=false] Visually hide the label
 * @param {ComboBoxItem[]} [props.items=[]] Choices to filter
 * @param {string} [props.placeholder] Text shown while the input is empty
 * @param {string} [props.inputValue] Controlled input text
 * @param {string} [props.defaultInputValue] Initial uncontrolled input text
 * @param {(value: string) => void} [props.onInputChange] Called when the input text changes
 * @param {string | number | null} [props.selectedKey] Controlled selection, or null to clear it
 * @param {string | number | null} [props.defaultSelectedKey] Initial uncontrolled selection, or null for no selection
 * @param {(key: string | number | null) => void} [props.onSelectionChange] Called when the selection changes
 * @param {boolean} [props.allowsCustomValue=false] Allow text that does not match an item
 * @param {boolean} [props.required=false] Require a value for form submission and show a visible `(required)` marker in the label
 * @param {boolean} [props.optional=false] Show a visible `(optional)` marker in the label. Ignored when `required` is set. Mark only the minority on a form
 * @param {string} [props.uiLang] Language of the marker text. Defaults to the React Aria locale
 * @param {{required?: string, optional?: string}} [props.labels] Override the marker text
 * @param {boolean} [props.disabled=false] Disable the field
 * @param {boolean} [props.error] Set an external invalid state
 * @param {string} [props.helpText] Help text below the field
 * @param {string} [props.errorText] Message shown when the field is invalid
 * @param {string} [props.openButtonLabel] Override the suggestions button label for the current locale
 * @param {Element} [props.popoverContainer] Host element for the suggestion list portal. The list flips or shrinks to fit the nearest scrolling ancestor of this element.
 * @param {string} [props.name] Form field name
 * @param {string} [props.className] Additional class for the root element
 */
export function ComboBox({
  label,
  id,
  hideLabel = false,
  items = EMPTY_ITEMS,
  placeholder,
  inputValue,
  defaultInputValue,
  onInputChange,
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  allowsCustomValue = false,
  required = false,
  optional = false,
  uiLang,
  labels,
  disabled = false,
  error,
  helpText,
  errorText,
  openButtonLabel,
  popoverContainer,
  name,
  className,
}) {
  const { locale } = useLocale();
  const controlLabels = resolveLabels(locale);
  const markerLabels = getFormFieldLabels(uiLang ?? locale, labels);
  const fieldRef = useRef(null);
  const popoverRef = useRef(null);
  const [popover, setPopover] = useState(null);
  const [isOpen, setOpen] = useState(false);
  const [fit, setFit] = useState(null);
  const [direction, setDirection] = useState(null);
  const popoverNode = useCallback(node => {
    popoverRef.current = node;
    setPopover(node);
  }, []);
  // React Aria closes the list when an ancestor of the field scrolls, because
  // a list portalled to the body would be left behind. A list hosted inside
  // that ancestor, such as a modal <dialog>, moves with the field instead. In
  // a short dialog, for example at 400% zoom, that ancestor scrolls as soon as
  // the field takes focus or the first option is scrolled into view, so the
  // list closed before anyone could use it.
  //
  // This listener is added on mount, before React Aria adds its own when the
  // list opens, so it runs first and can keep the list open. It only stops
  // scroll events, while the list is open, from a box that holds the list's
  // containing block, which in turn holds the field. Stopping them also hides
  // them from every other scroll listener; see the docs page.
  useEffect(() => {
    const view = fieldRef.current?.ownerDocument.defaultView;
    if (!view) return undefined;
    const onScroll = event => {
      if (
        scrollCarriesPopover(event.target, fieldRef.current, popoverRef.current)
      ) {
        event.stopImmediatePropagation();
      }
    };
    view.addEventListener('scroll', onScroll, true);
    return () => view.removeEventListener('scroll', onScroll, true);
  }, []);
  // Fit the list to a clipping ancestor, such as a modal <dialog>, once it
  // has rendered, and again when it or the window resizes.
  useLayoutEffect(() => {
    if (!isOpen || !popover) {
      setFit(null);
      return undefined;
    }
    // Follow the page's direction, which can differ from React Aria's locale.
    setDirection(
      popover.ownerDocument.defaultView.getComputedStyle(fieldRef.current)
        .direction
    );
    const update = () => {
      const next = getPopoverFit(popoverContainer, fieldRef.current, popover);
      setFit(current =>
        current?.placement === next?.placement &&
        current?.maxHeight === next?.maxHeight &&
        current?.extendsBoundary === next?.extendsBoundary
          ? current
          : next
      );
      // React Aria scrolls the focused option into view a frame after the
      // list opens. Resizing or moving the list later can hide it again.
      keepFocusedOptionInView(popover);
    };
    update();
    const view = popover.ownerDocument.defaultView;
    const observer = view.ResizeObserver && new view.ResizeObserver(update);
    // The first layout can precede React Aria's width and items, so refit
    // when the list's size settles.
    observer?.observe(popover);
    view.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      view.removeEventListener('resize', update);
    };
  }, [isOpen, popover, popoverContainer]);
  // Native required checks the visible text. The submitted key can still be
  // empty when the form is submitted before the input loses focus.
  const requiresKey = required && !allowsCustomValue;
  // Omit name while disabled because React Aria also submits a hidden key.
  return (
    <AriaComboBox
      className={['mg-combobox', className].filter(Boolean).join(' ')}
      defaultItems={items}
      inputValue={inputValue}
      defaultInputValue={defaultInputValue}
      onInputChange={onInputChange}
      selectedKey={selectedKey}
      defaultSelectedKey={defaultSelectedKey}
      onSelectionChange={onSelectionChange}
      allowsCustomValue={allowsCustomValue}
      isRequired={required}
      isDisabled={disabled}
      isInvalid={
        requiresKey && selectedKey == null && !error ? undefined : error
      }
      validate={
        requiresKey
          ? ({ value }) =>
              value == null || value === ''
                ? errorText || controlLabels.choose
                : null
          : undefined
      }
      name={disabled ? undefined : name}
      onOpenChange={setOpen}
    >
      <Label
        className={['mg-combobox__label', hideLabel && 'mg-u-sr-only']
          .filter(Boolean)
          .join(' ')}
      >
        {label}
        {/* React Aria exposes `isRequired` on the input, so the visual
            marker can be hidden from assistive technology without loss. */}
        <FieldMarker
          required={required}
          optional={optional}
          controlExposesRequired
          labels={markerLabels}
        />
      </Label>
      <div className="mg-combobox__control" ref={fieldRef}>
        <Input
          id={id}
          className="mg-combobox__input"
          placeholder={placeholder}
        />
        <Button
          className="mg-combobox__trigger"
          aria-label={openButtonLabel || controlLabels.open}
        >
          <span aria-hidden="true">▾</span>
        </Button>
      </div>
      <Popover
        // React Aria caps the list's height at the viewport space beside the
        // field, so it cannot extend a short box's scroll area. The modifier
        // replaces that cap with the fitted height, and React Aria writes
        // max-height straight onto the node, so it needs a custom property.
        className={
          fit?.extendsBoundary
            ? 'mg-combobox__popover mg-combobox__popover--extends-scroll-area'
            : 'mg-combobox__popover'
        }
        style={
          fit?.extendsBoundary
            ? { '--mg-combobox-popover-max-block-size': `${fit.maxHeight}px` }
            : undefined
        }
        ref={popoverNode}
        offset={POPOVER_OFFSET}
        UNSTABLE_portalContainer={popoverContainer}
        // Anchor the list to the whole field, input and button. React Aria
        // otherwise anchors it to the input. When the page is right to left
        // but React Aria's locale is not, it then lines the list up with the
        // input's left edge, 44px in from the field's, where the button is.
        triggerRef={fieldRef}
        {...(fit && {
          placement: fit.placement,
          maxHeight: fit.maxHeight,
          shouldFlip: false,
        })}
        {...(direction && {
          placement: getPhysicalPlacement(
            fit?.placement || 'bottom start',
            direction
          ),
        })}
      >
        <ListBox className="mg-combobox__listbox" dir={direction || undefined}>
          {item => (
            <ListBoxItem
              className="mg-combobox__option"
              id={item.id}
              textValue={item.label}
            >
              {item.label}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
      {helpText && (
        <Text slot="description" className="mg-form-help">
          {helpText}
        </Text>
      )}
      <FieldError className="mg-combobox__error">{errorText}</FieldError>
    </AriaComboBox>
  );
}

ComboBox.propTypes = {
  label: PropTypes.string.isRequired,
  id: PropTypes.string,
  hideLabel: PropTypes.bool,
  items: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      label: PropTypes.string.isRequired,
    })
  ),
  placeholder: PropTypes.string,
  inputValue: PropTypes.string,
  defaultInputValue: PropTypes.string,
  onInputChange: PropTypes.func,
  selectedKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  defaultSelectedKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onSelectionChange: PropTypes.func,
  allowsCustomValue: PropTypes.bool,
  required: PropTypes.bool,
  /** Show a visible `(optional)` marker. Ignored when `required` is set. */
  optional: PropTypes.bool,
  /** Language of the marker text. Defaults to the React Aria locale. */
  uiLang: PropTypes.string,
  /** Override the `(required)` and `(optional)` marker text. */
  labels: PropTypes.shape({
    required: PropTypes.string,
    optional: PropTypes.string,
  }),
  disabled: PropTypes.bool,
  error: PropTypes.bool,
  helpText: PropTypes.string,
  errorText: PropTypes.string,
  openButtonLabel: PropTypes.string,
  popoverContainer: PropTypes.object,
  name: PropTypes.string,
  className: PropTypes.string,
};

export default ComboBox;
