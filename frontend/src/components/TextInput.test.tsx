import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TextInput } from './TextInput';

/**
 * The shared text input's contract (`specs/06`, "Shared components" and "Accessibility").
 *
 * The label, the message and the invalid state are wired in the component rather than in every form
 * that uses it: a screen says where a field is required and what the API refused, and the input is
 * what ties that message to the control it belongs to. A refusal is read off the accessible
 * description and `aria-invalid`, so a case never has to know an element's id.
 */
describe('TextInput', () => {
  it('ties its label to the input', () => {
    render(<TextInput label="Event name" />);

    expect(screen.getByLabelText('Event name')).toBeVisible();
  });

  it('links its message to the input as the field description', () => {
    render(<TextInput label="Event name" message="Up to 120 characters." />);

    expect(screen.getByLabelText('Event name')).toHaveAccessibleDescription(
      'Up to 120 characters.',
    );
  });

  it('marks the input invalid when the message is a refusal', () => {
    render(<TextInput label="Event name" message="Required." tone="error" />);
    const input = screen.getByLabelText('Event name');

    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Required.');
  });

  it('leaves a hint a hint rather than a refusal', () => {
    render(<TextInput label="Event name" message="Up to 120 characters." tone="hint" />);

    expect(screen.getByLabelText('Event name')).not.toBeInvalid();
  });

  it('marks the input required when it is required', () => {
    render(<TextInput label="Event name" required />);

    expect(screen.getByLabelText('Event name')).toBeRequired();
  });

  it('passes the input attributes it was given through to the input', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <TextInput
        label="Event name"
        type="email"
        name="name"
        placeholder="Summer Beats"
        onChange={onChange}
      />,
    );
    const input = screen.getByLabelText('Event name');

    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('name', 'name');
    expect(input).toHaveAttribute('placeholder', 'Summer Beats');

    await user.type(input, 'Summer');

    expect(onChange).toHaveBeenCalled();
  });

  it('reports its disabled state rather than accepting input', async () => {
    const user = userEvent.setup();
    render(<TextInput label="Event name" disabled />);
    const input = screen.getByLabelText('Event name');

    await user.type(input, 'Summer');

    expect(input).toBeDisabled();
    expect(input).toHaveValue('');
  });
});
