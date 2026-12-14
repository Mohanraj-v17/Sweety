import { useEffect, useState } from 'react';
import { X, Droplets, Calendar, Clock } from 'lucide-react';
import { TIME_SLOTS, getGlucoseStatus } from '../utils/constants';
import { getTodayString } from '../utils/dateHelpers';

export default function ReadingModal({
  isOpen,
  onClose,
  onSubmit,
  initialReading = null,
  initialSlot = null,
  isSubmitting = false,
  existingSlotsForDate = [],
}) {
  const isEditing = Boolean(initialReading);
  const [date, setDate] = useState(getTodayString());
  const [slot, setSlot] = useState('MORNING_FASTING');
  const [value, setValue] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialReading) {
      setDate(initialReading.date);
      setSlot(initialReading.slot);
      setValue(String(initialReading.value));
    } else {
      setDate(getTodayString());
      if (initialSlot) {
        setSlot(initialSlot);
      } else {
        const firstOpenSlot = TIME_SLOTS.find(
          (s) => !existingSlotsForDate.includes(s.value)
        );
        setSlot(firstOpenSlot ? firstOpenSlot.value : 'MORNING_FASTING');
      }
      setValue('');
    }
    setErrors({});
  }, [isOpen, initialReading, initialSlot, existingSlotsForDate]);

  if (!isOpen) return null;

  const trimmedValue = value.trim();
  const numericPreview = /^\d+$/.test(trimmedValue)
    ? Number.parseInt(trimmedValue, 10)
    : null;
  const previewStatus =
    numericPreview !== null && numericPreview >= 40 && numericPreview <= 600
      ? getGlucoseStatus(numericPreview, slot)
      : null;

  const validate = () => {
    const nextErrors = {};
    const today = getTodayString();

    if (!date) {
      nextErrors.date = 'Date is required.';
    } else if (date > today) {
      nextErrors.date = 'Date cannot be in the future.';
    }

    if (!slot) {
      nextErrors.slot = 'Time slot is required.';
    }

    if (!trimmedValue) {
      nextErrors.value = 'Please enter a glucose value.';
    } else if (!/^\d+$/.test(trimmedValue)) {
      nextErrors.value = 'Value must be a whole number between 40 and 600 mg/dL.';
    } else {
      const numeric = Number.parseInt(trimmedValue, 10);
      if (numeric < 40 || numeric > 600) {
        nextErrors.value = 'Value must be between 40 and 600 mg/dL.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    await onSubmit({
      date,
      slot,
      value: Number.parseInt(trimmedValue, 10),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-[20px] border border-[#ECECF4] shadow-modal animate-page-enter">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F0F0F7]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-lavender-50 text-lavender-500 flex items-center justify-center">
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="reading-modal-title"
                className="text-base font-bold text-ink"
              >
                {isEditing ? 'Edit Glucose Reading' : 'Log Blood Glucose'}
              </h2>
              <p className="text-xs text-ink-muted">
                Record up to 4 daily time-slot measurements
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-9 w-9 rounded-[10px] flex items-center justify-center text-ink-muted hover:text-ink hover:bg-[#F4F5FA] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          <div>
            <label
              htmlFor="reading-date"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Date
            </label>
            <div className="relative">
              <Calendar
                className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="reading-date"
                type="date"
                max={getTodayString()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
                }}
                className={`w-full h-11 pl-10 pr-3.5 rounded-[12px] border text-sm font-medium text-ink bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.date
                    ? 'border-coral-400 focus:ring-coral-400/20'
                    : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                }`}
              />
            </div>
            {errors.date && (
              <p className="mt-1.5 text-xs font-medium text-coral-600">
                {errors.date}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reading-slot"
              className="block text-sm font-semibold text-ink mb-1.5"
            >
              Time Slot
            </label>
            <div className="relative">
              <Clock
                className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="reading-slot"
                value={slot}
                onChange={(e) => {
                  setSlot(e.target.value);
                  if (errors.slot) setErrors((prev) => ({ ...prev, slot: '' }));
                }}
                className={`w-full h-11 pl-10 pr-8 rounded-[12px] border text-sm font-medium text-ink bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.slot
                    ? 'border-coral-400 focus:ring-coral-400/20'
                    : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                }`}
              >
                {TIME_SLOTS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            {errors.slot && (
              <p className="mt-1.5 text-xs font-medium text-coral-600">
                {errors.slot}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="reading-value"
                className="block text-sm font-semibold text-ink"
              >
                Glucose Value
              </label>
              <span className="text-xs font-medium text-ink-subtle">
                40 – 600 mg/dL
              </span>
            </div>
            <div className="relative">
              <input
                id="reading-value"
                type="number"
                inputMode="numeric"
                step="1"
                min="40"
                max="600"
                placeholder="e.g., 112"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (errors.value) setErrors((prev) => ({ ...prev, value: '' }));
                }}
                className={`w-full h-11 pl-3.5 pr-16 rounded-[12px] border text-sm font-semibold text-ink tabular-nums bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.value
                    ? 'border-coral-400 focus:ring-coral-400/20'
                    : 'border-[#E2E2EE] focus:border-lavender-500 focus:ring-lavender-500/20'
                }`}
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink-muted pointer-events-none">
                mg/dL
              </span>
            </div>
            {errors.value ? (
              <p className="mt-1.5 text-xs font-medium text-coral-600">
                {errors.value}
              </p>
            ) : (
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span>
                  {slot === 'MORNING_FASTING'
                    ? 'Healthy fasting target: 70–100 mg/dL'
                    : 'Healthy post-meal target: < 140 mg/dL'}
                </span>
                {previewStatus && (
                  <span
                    className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${previewStatus.pillClass}`}
                  >
                    {previewStatus.label}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-11 px-4 rounded-[12px] border border-[#E2E2EE] bg-white hover:bg-[#F8F9FC] text-sm font-semibold text-ink-muted transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 px-5 rounded-[12px] bg-lavender-500 hover:bg-lavender-600 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60 inline-flex items-center justify-center gap-2 min-w-[130px]"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Saving...
                </>
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Save Reading'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
