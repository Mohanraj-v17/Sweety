import { describe, it, expect, vi, beforeAll } from 'vitest';
import { getTodayString } from '../utils/dateHelpers';

let render;
let fireEvent;
let ReadingModal;

beforeAll(async () => {
  const rtl = await import('@testing-library/react');
  render = rtl.render;
  fireEvent = rtl.fireEvent;
  const mod = await import('../components/ReadingModal');
  ReadingModal = mod.default;
});

describe('ReadingModal', () => {
  it('shows validation error when glucose value is empty', () => {
    const onSubmit = vi.fn();

    const { getByRole, getByText } = render(
      <ReadingModal isOpen={true} onClose={vi.fn()} onSubmit={onSubmit} />
    );

    fireEvent.click(getByRole('button', { name: /save reading/i }));

    expect(getByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects out-of-range values below 40 or above 600 mg/dL', () => {
    const onSubmit = vi.fn();

    const { getByRole, getByLabelText, getByText } = render(
      <ReadingModal isOpen={true} onClose={vi.fn()} onSubmit={onSubmit} />
    );

    const valueInput = getByLabelText(/glucose value/i);
    fireEvent.change(valueInput, { target: { value: '35' } });
    fireEvent.click(getByRole('button', { name: /save reading/i }));

    expect(
      getByText('Value must be between 40 and 600 mg/dL.')
    ).toBeInTheDocument();

    fireEvent.change(valueInput, { target: { value: '650' } });
    fireEvent.click(getByRole('button', { name: /save reading/i }));

    expect(
      getByText('Value must be between 40 and 600 mg/dL.')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects decimal values and future dates', () => {
    const onSubmit = vi.fn();

    const { getByRole, getByLabelText, getByText } = render(
      <ReadingModal isOpen={true} onClose={vi.fn()} onSubmit={onSubmit} />
    );

    const dateInput = getByLabelText(/date/i);
    fireEvent.change(dateInput, { target: { value: '2099-12-31' } });

    const valueInput = getByLabelText(/glucose value/i);
    fireEvent.change(valueInput, { target: { value: '120.5' } });

    fireEvent.click(getByRole('button', { name: /save reading/i }));

    expect(getByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(
      getByText('Value must be a whole number between 40 and 600 mg/dL.')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid reading payload with preselected slot and optional note tag', () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    const { getByRole, getByLabelText, getByText } = render(
      <ReadingModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        initialSlot="AFTER_LUNCH"
      />
    );

    const valueInput = getByLabelText(/glucose value/i);
    fireEvent.change(valueInput, { target: { value: '128' } });

    expect(getByText('In Range')).toBeInTheDocument();

    fireEvent.click(getByRole('button', { name: '15 min post-meal walk' }));
    fireEvent.click(getByRole('button', { name: /save reading/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      date: getTodayString(),
      slot: 'AFTER_LUNCH',
      value: 128,
      note: '15 min post-meal walk',
    });
  });
});
