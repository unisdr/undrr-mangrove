/**
 * Runtime UI labels for the visible required and optional field markers, and
 * the form-level note for a form where every field is required.
 *
 * This is the canonical source for the marker strings. Drupal sites that
 * render the marker in Twig translate the same English source strings through
 * Drupal interface translation and should copy these values. See
 * stories/Components/Forms/RequiredFields.mdx.
 *
 * Translators own the punctuation for their script: Chinese and Japanese use
 * full-width parentheses.
 */
import { createLabelResolver } from '../../../src/i18n';

export const DEFAULT_FORM_FIELD_LABELS = {
  required: '(required)',
  optional: '(optional)',
  allRequired: 'All fields are required.',
};

// Non-English markers are draft translations and need review by native
// speakers before release.
const FORM_FIELD_TRANSLATIONS = {
  // Draft translation pending native-speaker review
  ar: {
    required: '(مطلوب)',
    optional: '(اختياري)',
    allRequired: 'جميع الحقول مطلوبة.',
  },
  // Draft translation pending native-speaker review
  es: {
    required: '(obligatorio)',
    optional: '(opcional)',
    allRequired: 'Todos los campos son obligatorios.',
  },
  // Draft translation pending native-speaker review
  fr: {
    required: '(obligatoire)',
    optional: '(facultatif)',
    allRequired: 'Tous les champs sont obligatoires.',
  },
  // Draft translation pending native-speaker review
  ja: {
    required: '（必須）',
    optional: '（任意）',
    allRequired: 'すべての項目が必須です。',
  },
  // Draft translation pending native-speaker review
  ru: {
    required: '(обязательно)',
    optional: '(необязательно)',
    allRequired: 'Все поля обязательны для заполнения.',
  },
  // Draft translation pending native-speaker review
  zh: {
    required: '（必填）',
    optional: '（选填）',
    allRequired: '所有字段均为必填项。',
  },
};

/**
 * Resolve the marker labels: English defaults, then the catalogue selected by
 * `lang`, then the consumer's `labels` overrides.
 *
 * @param {string} [lang] Interface language, such as `fr` or `fr-CA`
 * @param {{required?: string, optional?: string, allRequired?: string}} [labels] Overrides
 * @returns {{required: string, optional: string, allRequired: string}}
 */
export const getFormFieldLabels = createLabelResolver(
  DEFAULT_FORM_FIELD_LABELS,
  FORM_FIELD_TRANSLATIONS
);
