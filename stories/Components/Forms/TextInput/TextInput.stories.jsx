import { TextInput } from './TextInput';
import { resolveLanguage } from '../../../../.storybook/language';

const getCaptionForLocale = locale => {
  switch (locale) {
    case 'arabic':
      return {
        label: 'تسمية النموذج',
        placeholder: 'نائب',
        helpText: '8 أحرف كحد أدنى',
        errorText: 'هذا الحقل مطلوب',
      };
    case 'japanese':
      return {
        label: 'フォームラベル',
        placeholder: 'プレースホルダー',
        helpText: '最小8文字',
        errorText: 'このフィールドは必須です',
      };
    default:
      return {
        label: 'Form label',
        placeholder: 'Placeholder',
        helpText: '8 characters minimum',
        errorText: 'This field is required',
      };
  }
};

export default {
  title: 'Components/Forms/Text input',
  component: TextInput,
  argTypes: {
    type: {
      control: { type: 'select' },
      options: [
        'text',
        'email',
        'password',
        'number',
        'tel',
        'search',
        'date',
        'url',
      ],
    },
  },
};

export const Default = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <TextInput
        label={caption.label}
        placeholder={caption.placeholder}
        {...args}
      />
    );
  },
};

export const WithHelpText = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <TextInput
        label={caption.label}
        type="password"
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
      <TextInput
        label={caption.label}
        type="email"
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
      <TextInput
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
      <TextInput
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
      <TextInput
        label={caption.label}
        placeholder={caption.placeholder}
        optional
        labelsLang={resolveLanguage(globals).lang}
        {...args}
      />
    );
  },
};

export const TypeDate = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return <TextInput label={caption.label} type="date" {...args} />;
  },
  name: 'Date',
};

export const TypeNumber = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <TextInput
        label={caption.label}
        type="number"
        placeholder="0"
        {...args}
      />
    );
  },
  name: 'Number',
};

export const TypeTelephone = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <TextInput
        label={caption.label}
        type="tel"
        placeholder={caption.placeholder}
        {...args}
      />
    );
  },
  name: 'Telephone',
};

export const TypeSearch = {
  render: (args, { globals: { locale } }) => {
    const caption = getCaptionForLocale(locale);
    return (
      <TextInput
        label={caption.label}
        type="search"
        placeholder={caption.placeholder}
        {...args}
      />
    );
  },
  name: 'Search',
};
