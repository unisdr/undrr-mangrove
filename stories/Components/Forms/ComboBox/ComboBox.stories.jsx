import { useState } from 'react';
import { I18nProvider } from 'react-aria-components';
import { resolveLanguage } from '../../../../.storybook/language';
import ComboBox from './ComboBox';
import { Drawer } from '../../Navigation/Drawer/Drawer';
import '../../../assets/scss/combo-box.scss';

const hazards = [
  { id: 'cyclone', label: 'Tropical cyclone' },
  { id: 'drought', label: 'Drought' },
  { id: 'flood', label: 'Flood' },
];

export default {
  title: 'Components/Forms/ComboBox',
  component: ComboBox,
  decorators: [
    (Story, { globals }) => (
      <I18nProvider locale={resolveLanguage(globals).lang}>
        <Story />
      </I18nProvider>
    ),
  ],
  args: {
    label: 'Hazard type',
    placeholder: 'Search hazards',
    items: hazards,
    openButtonLabel: 'Show suggested hazards',
  },
};

export const Default = {};

export const CustomValue = {
  args: { allowsCustomValue: true },
};

export const Invalid = {
  args: { error: true, errorText: 'Choose a hazard type.' },
};

export const Disabled = {
  args: { disabled: true },
};

// The marker follows the locale toolbar through the React Aria locale.
export const Required = {
  args: { required: true },
};

export const Optional = {
  args: { optional: true },
};

export const InDrawer = {
  render: args => {
    const [open, setOpen] = useState(false);
    const [host, setHost] = useState(null);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open drawer
        </button>
        <Drawer
          isOpen={open}
          onClose={() => setOpen(false)}
          title="Choose a hazard"
        >
          <div ref={setHost}>
            <ComboBox {...args} popoverContainer={host} />
          </div>
        </Drawer>
      </>
    );
  },
};

export const Controlled = {
  render: args => {
    const [inputValue, setInputValue] = useState('');
    return (
      <ComboBox
        {...args}
        inputValue={inputValue}
        onInputChange={setInputValue}
      />
    );
  },
};
