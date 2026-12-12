import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Select } from './Select';

/**
 * The shared select's contract (`specs/06`, "Shared components").
 *
 * A select states itself exactly as a text input does — a label, an optional message, an invalid
 * state — which is what lets a form treat the two alike, while the options stay the caller's: the
 * filter bar and the event form each name their own choices.
 */
describe('Select', () => {
  it('ties its label to the select', () => {
    render(
      <Select label="Category">
        <option value="">Any category</option>
      </Select>,
    );

    expect(screen.getByLabelText('Category')).toBeVisible();
  });

  it('renders the options it is given', () => {
    render(
      <Select label="Category">
        <option value="">Any category</option>
        <option value="CONCERT">Concert</option>
      </Select>,
    );

    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('links its message and marks the select invalid when the message is a refusal', () => {
    render(
      <Select label="Category" message="Choose a category." tone="error">
        <option value="">Any category</option>
      </Select>,
    );
    const select = screen.getByLabelText('Category');

    expect(select).toBeInvalid();
    expect(select).toHaveAccessibleDescription('Choose a category.');
  });

  it('reports the option a visitor chooses', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Select label="Category" onChange={onChange}>
        <option value="">Any category</option>
        <option value="SPORTS">Sports</option>
      </Select>,
    );

    await user.selectOptions(screen.getByLabelText('Category'), 'SPORTS');

    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
