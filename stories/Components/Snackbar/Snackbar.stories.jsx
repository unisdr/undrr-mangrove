import { expect, userEvent, waitFor, within } from 'storybook/test';
import { withLanguage } from '../../../.storybook/withLanguage';
import SnackbarComponent, { ShowOffSnackbar } from './Snackbar.jsx';

export default {
  title: 'Components/Notice/Snackbar',
  component: SnackbarComponent,
  render: args => <ShowOffSnackbar {...args} />,
  decorators: [withLanguage],
  play: async ({ canvasElement, args }) => {
    // Exercise native inert and focus in Chromium without opening live demos.
    if (import.meta.env.MODE !== 'test') return;
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Show/hide' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    const close = await canvas.findByRole('button', {
      name: 'Close notification',
    });
    await expect(args.openedMiliseconds ? trigger : close).toHaveFocus();
    // Let one timed example expire naturally. Exercise Escape on the others.
    if (args.openedMiliseconds && args.severity === 'info') {
      await waitFor(() => expect(close).not.toBeInTheDocument(), {
        timeout: args.openedMiliseconds + 2000,
      });
    } else {
      await userEvent.keyboard('{Escape}');
      await expect(
        canvas.queryByRole('button', { name: 'Close notification' })
      ).toBeNull();
    }
    await expect(trigger).toHaveFocus();
  },
  parameters: {
    docs: {
      description: {
        component:
          "Snackbars provide brief notifications or feedback messages to users about an operation's status.",
      },
    },
  },
  argTypes: {
    // The demo manages visibility and dismissal through its Show/hide button.
    opened: { control: false },
    onClose: { control: false },
  },
};

// Primary example
export const Snackbar = {};

// Additional examples for the documentation
export const Error = {
  args: {
    severity: 'error',
    message: 'An error occurred while processing your request',
    openedMiliseconds: 5000,
  },
};

export const Warning = {
  args: {
    severity: 'warning',
    message: 'Your session will expire in 5 minutes',
    openedMiliseconds: 5000,
  },
};

export const Info = {
  args: {
    severity: 'info',
    message: 'New updates are available for your application',
    openedMiliseconds: 5000,
  },
};

export const Success = {
  args: {
    severity: 'success',
    message: 'Your changes have been saved successfully',
    openedMiliseconds: 5000,
  },
};
