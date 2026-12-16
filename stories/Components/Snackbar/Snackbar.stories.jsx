import { expect, userEvent, waitFor, within } from 'storybook/test';
import { withLanguage } from '../../../.storybook/withLanguage';
import { ShowOffSnackbar, SnackbarPreview } from './Snackbar.jsx';

export default {
  title: 'Components/Notice/Snackbar',
  component: ShowOffSnackbar,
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
    message: {
      control: {
        type: 'text',
      },
      description: 'The text content to display in the snackbar',
      table: { defaultValue: { summary: 'This is a notification message' } },
    },
    severity: {
      options: ['error', 'warning', 'info', 'success'],
      control: {
        type: 'select',
      },
      description: 'Determines the appearance and icon of the snackbar',
      table: { defaultValue: { summary: 'info' } },
    },
    openedMiliseconds: {
      control: {
        type: 'number',
      },
      description:
        'Duration in milliseconds before the snackbar automatically closes',
      table: { defaultValue: { summary: '5000' } },
    },
  },
};

// Primary example
export const Snackbar = {
  render: args => {
    return <ShowOffSnackbar {...args} />;
  },
};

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
