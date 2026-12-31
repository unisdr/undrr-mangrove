/** Runtime UI labels for Snackbar; shared by production and Storybook. */
import { createLabelResolver } from '../../../src/i18n';

// Screen readers read the severity prefix immediately before the message,
// inside a status or alert live region. Non-English catalogues use concise
// severity terms rather than literal "<severity> notification" phrases, which
// produce awkward calques, verbose announcements or unintended meanings (for
// example, Arabic «إشعار خطأ» can be read as "wrong notification", and
// «معلوماتي» can suggest IT/informatics). English keeps its existing prefixes
// for backwards compatibility.
//
// The non-English prefixes have had a specialist-style pass by an AI model,
// checked against Mangrove's other catalogues. They have not had native-speaker
// review and are not certified translations.

// ---------------------------------------------------------------------------
// Spanish (es)
// ---------------------------------------------------------------------------
export const LABELS_ES = {
  closeLabel: 'Cerrar',
  closeAriaLabel: 'Cerrar notificación',
  severityError: 'Error:',
  severityWarning: 'Advertencia:',
  severityInfo: 'Información:',
  severitySuccess: 'Éxito:',
};

// ---------------------------------------------------------------------------
// French (fr)
// ---------------------------------------------------------------------------
export const LABELS_FR = {
  closeLabel: 'Fermer',
  closeAriaLabel: 'Fermer la notification',
  severityError: 'Erreur\u00A0:',
  severityWarning: 'Avertissement\u00A0:',
  severityInfo: 'Information\u00A0:',
  severitySuccess: 'Succès\u00A0:',
};

// ---------------------------------------------------------------------------
// Japanese (ja)
// ---------------------------------------------------------------------------
export const LABELS_JA = {
  closeLabel: '閉じる',
  closeAriaLabel: '通知を閉じる',
  severityError: 'エラー：',
  severityWarning: '警告：',
  severityInfo: '情報：',
  severitySuccess: '成功：',
};

// ---------------------------------------------------------------------------
// Simplified Chinese (zh)
// ---------------------------------------------------------------------------
export const LABELS_ZH = {
  closeLabel: '关闭',
  closeAriaLabel: '关闭通知',
  severityError: '错误：',
  severityWarning: '警告：',
  severityInfo: '信息：',
  severitySuccess: '成功：',
};

// ---------------------------------------------------------------------------
// Arabic (ar) — Modern Standard Arabic
// ---------------------------------------------------------------------------
export const LABELS_AR = {
  closeLabel: 'إغلاق',
  closeAriaLabel: 'إغلاق الإشعار',
  // Concise severity nouns avoid both «إشعار خطأ» ("wrong notification") and
  // «معلوماتي» (often read as IT/informatics), and stay general across toasts.
  severityError: 'خطأ:',
  severityWarning: 'تحذير:',
  severityInfo: 'معلومات:',
  severitySuccess: 'نجاح:',
};

// ---------------------------------------------------------------------------
// Russian (ru)
// ---------------------------------------------------------------------------
export const LABELS_RU = {
  closeLabel: 'Закрыть',
  closeAriaLabel: 'Закрыть уведомление',
  // «Успешно:» avoids both the "triumph" sense of «успех» and task-specific
  // wording such as «выполнение».
  severityError: 'Ошибка:',
  severityWarning: 'Предупреждение:',
  severityInfo: 'Информация:',
  severitySuccess: 'Успешно:',
};

export const DEFAULT_SNACKBAR_LABELS = {
  closeLabel: 'Close',
  closeAriaLabel: 'Close notification',
  severityError: 'Error notification:',
  severityWarning: 'Warning notification:',
  severityInfo: 'Info notification:',
  severitySuccess: 'Success notification:',
};

export const getSnackbarLabels = createLabelResolver(DEFAULT_SNACKBAR_LABELS, {
  ar: LABELS_AR,
  es: LABELS_ES,
  fr: LABELS_FR,
  ja: LABELS_JA,
  ru: LABELS_RU,
  zh: LABELS_ZH,
});
