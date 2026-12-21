/** A React-only Combobox using Mangrove's control roles and React Aria behaviour. */
import React from 'react';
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
 * @param {string} [props.labelsLang] Language of the marker text. Defaults to the React Aria locale
 * @param {{required?: string, optional?: string}} [props.labels] Override the marker text
 * @param {boolean} [props.disabled=false] Disable the field
 * @param {boolean} [props.error] Set an external invalid state
 * @param {string} [props.helpText] Help text below the field
 * @param {string} [props.errorText] Message shown when the field is invalid
 * @param {string} [props.openButtonLabel] Override the suggestions button label for the current locale
 * @param {Element} [props.popoverContainer] Host element for the suggestion list portal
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
  labelsLang,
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
  const markerLabels = getFormFieldLabels(labelsLang ?? locale, labels);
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
      <div className="mg-combobox__control">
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
        className="mg-combobox__popover"
        UNSTABLE_portalContainer={popoverContainer}
      >
        <ListBox className="mg-combobox__listbox">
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
  labelsLang: PropTypes.string,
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
