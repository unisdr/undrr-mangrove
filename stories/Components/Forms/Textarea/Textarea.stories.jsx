import { Textarea } from './Textarea';
import { resolveLanguage } from '../../../../.storybook/language';

const getCaptionForLocale = locale => {
  switch (locale) {
    case 'arabic':
      return {
        label: 'وصف مختصر',
        placeholder: 'أدخل النص',
        helpText: '500 حرف كحد أقصى',
        errorText: 'هذا الحقل مطلوب',
      };
    case 'japanese':
      return {
        label: '簡単な説明',
        placeholder: 'テキストを入力してください',
        helpText: '最大500文字',
        errorText: 'このフィールドは必須です',
      };
    default:
      return {
        label: 'Brief description',
        placeholder: 'Enter text',
        helpText: 'Maximum 500 characters',
        errorText: 'This field is required',
      };
  }
};

export default {
  title: 'Components/Forms/Textarea',
  component: Textarea,
};

export const Default = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <Textarea
        label={caption.label}
        placeholder={caption.placeholder}
        rows={4}
        {...args}
      />
    );
  },
};

export const WithHelpText = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <Textarea
        label={caption.label}
        placeholder={caption.placeholder}
        helpText={caption.helpText}
        {...args}
      />
    );
  },
};

export const ErrorState = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <Textarea
        label={caption.label}
        placeholder={caption.placeholder}
        error
        errorText={caption.errorText}
        {...args}
      />
    );
  },
};

export const Disabled = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <Textarea
        label={caption.label}
        placeholder={caption.placeholder}
        disabled
        {...args}
      />
    );
  },
};

// The marker text follows the locale toolbar through `labelsLang`.
export const Required = {
  render: (args, { globals }) => {
    const caption = getCaptionForLocale(globals.locale);
    return (
      <Textarea
        label={caption.label}
        placeholder={caption.placeholder}
        required
        labelsLang={resolveLanguage(globals).lang}
        {...args}
      />
    );
  },
};

// Opt in on mostly mandatory forms only: never mix (required) and
// (optional) on one form.
export const Optional = {
  render: (args, { globals }) => {
    const caption = getCaptionForLocale(globals.locale);
    return (
      <Textarea
        label={caption.label}
        placeholder={caption.placeholder}
        optional
        labelsLang={resolveLanguage(globals).lang}
        {...args}
      />
    );
  },
};
