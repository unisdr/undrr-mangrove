/** Runtime UI labels for Snackbar; shared by production and Storybook. */
import { createLabelResolver } from '../../../src/i18n';

// Screen readers read the severity prefix immediately before the message. The
// non-English prefixes have had a specialist-style pass by an AI model, checked
// against Mangrove's other catalogues. They have not had native-speaker review
// and are not certified translations.

// ---------------------------------------------------------------------------
// Spanish (es)
// ---------------------------------------------------------------------------
export const LABELS_ES = {
  closeLabel: 'Cerrar',
  closeAriaLabel: 'Cerrar notificación',
  severityError: 'Notificación de error:',
  severityWarning: 'Notificación de advertencia:',
  severityInfo: 'Notificación informativa:',
  severitySuccess: 'Notificación de éxito:',
};

// ---------------------------------------------------------------------------
// French (fr)
// ---------------------------------------------------------------------------
export const LABELS_FR = {
  closeLabel: 'Fermer',
  closeAriaLabel: 'Fermer la notification',
  severityError: "Notification d'erreur\u00A0:",
  severityWarning: "Notification d'avertissement\u00A0:",
  severityInfo: "Notification d'information\u00A0:",
  severitySuccess: 'Notification de réussite\u00A0:',
};

// ---------------------------------------------------------------------------
// Japanese (ja)
// ---------------------------------------------------------------------------
export const LABELS_JA = {
  closeLabel: '閉じる',
  closeAriaLabel: '通知を閉じる',
  severityError: 'エラー通知：',
  severityWarning: '警告通知：',
  severityInfo: '情報通知：',
  severitySuccess: '成功通知：',
};

// ---------------------------------------------------------------------------
// Simplified Chinese (zh)
// ---------------------------------------------------------------------------
export const LABELS_ZH = {
  closeLabel: '关闭',
  closeAriaLabel: '关闭通知',
  severityError: '错误通知：',
  severityWarning: '警告通知：',
  severityInfo: '信息通知：',
  severitySuccess: '成功通知：',
};

// ---------------------------------------------------------------------------
// Arabic (ar) — Modern Standard Arabic
// ---------------------------------------------------------------------------
export const LABELS_AR = {
  closeLabel: 'إغلاق',
  closeAriaLabel: 'إغلاق الإشعار',
  // «إشعار خطأ» can be read as "wrong notification", like «رقم خطأ» (wrong
  // number), so the error prefix says that there is an error.
  severityError: 'إشعار بوجود خطأ:',
  severityWarning: 'إشعار تحذيري:',
  severityInfo: 'إشعار معلوماتي:',
  severitySuccess: 'إشعار بنجاح العملية:',
};

// ---------------------------------------------------------------------------
// Russian (ru)
// ---------------------------------------------------------------------------
export const LABELS_RU = {
  closeLabel: 'Закрыть',
  closeAriaLabel: 'Закрыть уведомление',
  severityError: 'Уведомление об ошибке:',
  severityWarning: 'Предупреждающее уведомление:',
  severityInfo: 'Информационное уведомление:',
  severitySuccess: 'Уведомление об успешном выполнении:',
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
