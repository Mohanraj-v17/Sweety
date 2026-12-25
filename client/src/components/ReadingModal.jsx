import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Droplets, Calendar, Clock, StickyNote } from 'lucide-react';
import { TIME_SLOTS, QUICK_NOTE_TAGS, getGlucoseStatus } from '../utils/constants';
import { getTodayString } from '../utils/dateHelpers';

const EMPTY_SLOTS = [];

export default function ReadingModal({
  isOpen,
  onClose,
  onSubmit,
  initialReading = null,
  initialDraft = null,
  initialSlot = null,
  isSubmitting = false,
  existingSlotsForDate = EMPTY_SLOTS,
  targets = null,
}) {
  const isEditing = Boolean(initialReading);
  const [date, setDate] = useState(getTodayString());
  const [slot, setSlot] = useState('MORNING_FASTING');
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});

  const existingSlotsKey = existingSlotsForDate.join(',');

  useEffect(() => {
    if (!isOpen) return;
    if (initialReading) {
      setDate(initialReading.date);
      setSlot(initialReading.slot);
      setValue(String(initialReading.value));
      setNote(initialReading.note || '');
    } else if (initialDraft) {
      setDate(initialDraft.date || getTodayString());
      setSlot(initialDraft.slot || 'MORNING_FASTING');
      setValue(initialDraft.value ? String(initialDraft.value) : '');
      setNote(initialDraft.note || '');
    } else {
      setDate(getTodayString());
      if (initialSlot) {
        setSlot(initialSlot);
      } else {
        const usedSlots = existingSlotsKey ? existingSlotsKey.split(',') : [];
        const firstOpenSlot = TIME_SLOTS.find(
          (s) => !usedSlots.includes(s.value)
        );
        setSlot(firstOpenSlot ? firstOpenSlot.value : 'MORNING_FASTING');
      }
      setValue('');
      setNote('');
    }
    setErrors({});
  }, [isOpen, initialReading, initialDraft, initialSlot, existingSlotsKey]);

  if (!isOpen) return null;

  const trimmedValue = value.trim();
  const numericPreview = /^\d+$/.test(trimmedValue)
    ? Number.parseInt(trimmedValue, 10)
    : null;
  const previewStatus =
    numericPreview !== null && numericPreview >= 40 && numericPreview <= 600
      ? getGlucoseStatus(numericPreview, slot, targets || {})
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

    if (note.trim().length > 160) {
      nextErrors.note = 'Note must not exceed 160 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      date,
      slot,
      value: Number.parseInt(trimmedValue, 10),
    };
    if (note.trim()) {
      payload.note = note.trim();
    } else if (isEditing) {
      payload.note = null;
    }

    await onSubmit(payload);
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-[20px] border border-slate-200 shadow-modal animate-page-enter">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-teal-50 text-teal-600 flex items-center justify-center">
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="reading-modal-title"
                className="text-base font-bold text-slate-900"
              >
                {isEditing ? 'Edit Glucose Reading' : 'Log Blood Glucose'}
              </h2>
              <p className="text-xs text-slate-500">
                Record up to 4 daily time-slot measurements
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-9 w-9 rounded-[10px] flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5">
              <label
                htmlFor="reading-date"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Date
              </label>
              <div className="relative">
                <Calendar
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                  className={`w-full h-11 pl-10 pr-3 rounded-[12px] border text-sm font-medium text-slate-900 bg-white focus:outline-none focus:ring-2 transition-all ${
                    errors.date
                      ? 'border-rose-400 focus:ring-rose-400/20'
                      : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                  }`}
                />
              </div>
              {errors.date && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.date}
                </p>
              )}
            </div>

            <div className="sm:col-span-7">
              <label
                htmlFor="reading-slot"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Time Slot
              </label>
              <div className="relative">
                <Clock
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  id="reading-slot"
                  value={slot}
                  onChange={(e) => {
                    setSlot(e.target.value);
                    if (errors.slot) setErrors((prev) => ({ ...prev, slot: '' }));
                  }}
                  className={`w-full h-11 pl-10 pr-7 rounded-[12px] border text-sm font-medium text-slate-900 bg-white focus:outline-none focus:ring-2 transition-all ${
                    errors.slot
                      ? 'border-rose-400 focus:ring-rose-400/20'
                      : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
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
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.slot}
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="reading-value"
                className="block text-sm font-semibold text-slate-900"
              >
                Glucose Value
              </label>
              <span className="text-xs font-medium text-slate-400">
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
                className={`w-full h-11 pl-3.5 pr-16 rounded-[12px] border text-sm font-semibold text-slate-900 tabular-nums bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.value
                    ? 'border-rose-400 focus:ring-rose-400/20'
                    : 'border-slate-200 focus:border-teal-500 focus:ring-teal-500/20'
                }`}
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 pointer-events-none">
                mg/dL
              </span>
            </div>
            {errors.value ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.value}
              </p>
            ) : (
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {slot === 'MORNING_FASTING'
                    ? `Healthy fasting target: ${targets?.fastingTargetMin ?? 70}–${targets?.fastingTargetMax ?? 100} mg/dL`
                    : `Healthy post-meal target: < ${targets?.postMealTargetMax ?? 140} mg/dL`}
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

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="reading-note"
                className="block text-sm font-semibold text-slate-900"
              >
                Meal / Activity Note{' '}
                <span className="text-xs font-normal text-slate-400">
                  (optional)
                </span>
              </label>
              <span className="text-[11px] text-slate-400">
                {note.length}/160
              </span>
            </div>
            <div className="relative">
              <StickyNote
                className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="reading-note"
                type="text"
                maxLength={160}
                placeholder="e.g., Oatmeal + 15 min walk"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  if (errors.note) setErrors((prev) => ({ ...prev, note: '' }));
                }}
                className="w-full h-10 pl-10 pr-3.5 rounded-[12px] border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_NOTE_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setNote(tag)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                    note === tag
                      ? 'bg-teal-50 text-teal-700 border-teal-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            {errors.note && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.note}
              </p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-11 px-4 rounded-[12px] border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-600 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 px-5 rounded-[12px] bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60 inline-flex items-center justify-center gap-2 min-w-[130px]"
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

  return typeof document !== 'undefined' && document.body
    ? createPortal(modalContent, document.body)
    : modalContent;
}
