import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import ReadingModal from '../components/ReadingModal';
import { getTodayString } from '../utils/dateHelpers';

describe('ReadingModal', () => {
  it('shows validation error when glucose value is empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingModal isOpen={true} onClose={vi.fn()} onSubmit={onSubmit} />
    );

    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('Please enter a glucose value.')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects out-of-range values below 40 or above 600 mg/dL', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingModal isOpen={true} onClose={vi.fn()} onSubmit={onSubmit} />
    );

    const valueInput = screen.getByLabelText(/glucose value/i);
    await user.type(valueInput, '35');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('Value must be between 40 and 600 mg/dL.')
    ).toBeInTheDocument();

    await user.clear(valueInput);
    await user.type(valueInput, '650');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('Value must be between 40 and 600 mg/dL.')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects decimal values and future dates', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingModal isOpen={true} onClose={vi.fn()} onSubmit={onSubmit} />
    );

    const dateInput = screen.getByLabelText(/date/i);
    fireEvent.change(dateInput, { target: { value: '2099-12-31' } });

    const valueInput = screen.getByLabelText(/glucose value/i);
    fireEvent.change(valueInput, { target: { value: '120.5' } });

    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('Date cannot be in the future.')
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        'Value must be a whole number between 40 and 600 mg/dL.'
      )
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid reading payload with preselected slot', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <ReadingModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        initialSlot="AFTER_LUNCH"
      />
    );

    const valueInput = screen.getByLabelText(/glucose value/i);
    await user.type(valueInput, '128');

    expect(screen.getByText('In Range')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      date: getTodayString(),
      slot: 'AFTER_LUNCH',
      value: 128,
    });
  });
});
