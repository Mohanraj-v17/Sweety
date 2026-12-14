import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Droplets,
  Activity,
  TrendingUp,
  TrendingDown,
  Pencil,
  Trash2,
  CalendarDays,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import {
  createReading,
  deleteReading,
  updateReading,
} from '../services/readingService';
import { fetchDailyReport } from '../services/reportService';
import { extractErrorMessage } from '../services/api';
import { formatReadableDate, getGreeting, getTodayString } from '../utils/dateHelpers';
import StatCard from '../components/StatCard';
import GlucoseChart from '../components/GlucoseChart';
import SlotBadge from '../components/SlotBadge';
import GlucoseStatusBadge from '../components/GlucoseStatusBadge';
import ReadingModal from '../components/ReadingModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import DailySlotStrip from '../components/DailySlotStrip';
import {
  ChartSkeleton,
  StatCardSkeleton,
  TableSkeleton,
} from '../components/Skeleton';

export default function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayString();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [preselectedSlot, setPreselectedSlot] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTodayData = useCallback(async () => {
    try {
      const data = await fetchDailyReport(today);
      setReport(data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load today's readings."));
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    loadTodayData();
  }, [loadTodayData]);

  const readings = report?.readings || [];
  const existingSlots = readings.map((r) => r.slot);

  const handleOpenAdd = (slot = null) => {
    setEditingReading(null);
    setPreselectedSlot(typeof slot === 'string' ? slot : null);
    setModalOpen(true);
  };

  const handleOpenEdit = (reading) => {
    setPreselectedSlot(null);
    setEditingReading(reading);
    setModalOpen(true);
  };

  const handleModalSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (editingReading) {
        await updateReading(editingReading.id, payload);
        toast.success('Reading updated successfully');
      } else {
        await createReading(payload);
        toast.success('Reading logged successfully');
      }
      setModalOpen(false);
      setEditingReading(null);
      await loadTodayData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save reading.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteReading(deleteTarget.id);
      toast.success('Reading deleted');
      setDeleteTarget(null);
      await loadTodayData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete reading.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Welcome Banner */}
      <section className="bg-white rounded-[20px] border border-[#ECECF4] shadow-card p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-mint-100 text-mint-700 text-xs font-semibold mb-3">
            <span className="h-1.5 w-1.5 rounded-full bg-mint-600" />
            Daily Wellness Check-in
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            {getGreeting()}, {user?.name}!
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Keep track of your glucose. Take care of your health.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="h-11 px-5 rounded-[14px] bg-lavender-500 hover:bg-lavender-600 text-white text-sm font-semibold transition-all shadow-sm hover:shadow-card-hover inline-flex items-center justify-center gap-2 shrink-0 self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          Quick Add Reading
        </button>
      </section>

      {/* Summary Cards */}
      {loading ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </section>
      ) : (
        <section
          aria-label="Today's summary"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5"
        >
          <StatCard
            title="Today's Readings"
            value={`${report?.total ?? 0} / 4`}
            subtitle={
              (report?.total ?? 0) >= 4
                ? 'All 4 daily slots recorded'
                : `${4 - (report?.total ?? 0)} slot${4 - (report?.total ?? 0) === 1 ? '' : 's'} remaining today`
            }
            icon={Droplets}
            tone="lavender"
          />
          <StatCard
            title="Average Glucose"
            value={report?.average}
            unit="mg/dL"
            subtitle="Today's mean blood glucose"
            icon={Activity}
            tone="mint"
          />
          <StatCard
            title="Highest Reading"
            value={report?.highest}
            unit="mg/dL"
            subtitle="Peak reading today"
            icon={TrendingUp}
            tone="coral"
          />
          <StatCard
            title="Lowest Reading"
            value={report?.lowest}
            unit="mg/dL"
            subtitle="Minimum reading today"
            icon={TrendingDown}
            tone="neutral"
          />
        </section>
      )}

      {/* Daily 4-Slot Quick Tracker */}
      {!loading && (
        <DailySlotStrip
          readings={readings}
          onSelectEmptySlot={(slot) => handleOpenAdd(slot)}
          onSelectFilledSlot={handleOpenEdit}
        />
      )}

      {/* Chart */}
      <section aria-label="Blood glucose chart">
        {loading ? (
          <ChartSkeleton />
        ) : (
          <GlucoseChart readings={readings} onAddClick={handleOpenAdd} />
        )}
      </section>

      {/* Today's Readings Table / Mobile Cards */}
      <section aria-label="Today's readings">
        {loading ? (
          <TableSkeleton rows={3} />
        ) : (
          <div className="bg-white rounded-[18px] border border-[#ECECF4] shadow-card overflow-hidden">
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#F0F0F7] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Today&apos;s Readings
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {formatReadableDate(today)} &middot; {readings.length} of 4
                  slots logged
                </p>
              </div>
              {readings.length > 0 && readings.length < 4 && (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="h-9 px-3.5 rounded-[10px] bg-lavender-50 hover:bg-lavender-100 text-lavender-700 text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Reading
                </button>
              )}
            </div>

            {readings.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No readings for today yet"
                description="Use the Quick Add Reading button above to log your Morning, Breakfast, Lunch, or Dinner reading."
              />
            ) : (
              <>
                {/* Desktop & Tablet Table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAFBFD] border-b border-[#F0F0F7]">
                        <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                          Date
                        </th>
                        <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                          Time Slot
                        </th>
                        <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                          Glucose Value
                        </th>
                        <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-ink-subtle text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F2F8]">
                      {readings.map((reading) => (
                        <tr
                          key={reading.id}
                          className="hover:bg-[#FAFBFD] transition-colors"
                        >
                          <td className="py-4 px-6 text-sm font-medium text-ink tabular-nums whitespace-nowrap">
                            {formatReadableDate(reading.date)}
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap">
                            <SlotBadge slot={reading.slot} />
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap">
                            <div className="inline-flex items-center gap-2.5">
                              <span className="text-sm font-bold text-ink tabular-nums">
                                {reading.value}{' '}
                                <span className="text-xs font-medium text-ink-muted">
                                  mg/dL
                                </span>
                              </span>
                              <GlucoseStatusBadge
                                value={reading.value}
                                slot={reading.slot}
                              />
                            </div>
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(reading)}
                                aria-label={`Edit ${reading.slotLabel} reading`}
                                className="h-8 w-8 rounded-[9px] inline-flex items-center justify-center text-ink-muted hover:text-lavender-600 hover:bg-lavender-50 transition-colors"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(reading)}
                                aria-label={`Delete ${reading.slotLabel} reading`}
                                className="h-8 w-8 rounded-[9px] inline-flex items-center justify-center text-ink-muted hover:text-coral-600 hover:bg-coral-50 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="sm:hidden divide-y divide-[#F2F2F8]">
                  {readings.map((reading) => (
                    <div
                      key={reading.id}
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <SlotBadge slot={reading.slot} />
                        <div className="flex items-center gap-2 pt-0.5">
                          <span className="text-base font-bold text-ink tabular-nums">
                            {reading.value} mg/dL
                          </span>
                          <GlucoseStatusBadge
                            value={reading.value}
                            slot={reading.slot}
                          />
                        </div>
                        <p className="text-xs text-ink-muted tabular-nums">
                          {formatReadableDate(reading.date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(reading)}
                          aria-label={`Edit ${reading.slotLabel} reading`}
                          className="h-9 w-9 rounded-[10px] inline-flex items-center justify-center text-ink-muted hover:text-lavender-600 hover:bg-lavender-50"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(reading)}
                          aria-label={`Delete ${reading.slotLabel} reading`}
                          className="h-9 w-9 rounded-[10px] inline-flex items-center justify-center text-ink-muted hover:text-coral-600 hover:bg-coral-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </section>

      <ReadingModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingReading(null);
          setPreselectedSlot(null);
        }}
        onSubmit={handleModalSubmit}
        initialReading={editingReading}
        initialSlot={preselectedSlot}
        isSubmitting={submitting}
        existingSlotsForDate={existingSlots}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Glucose Reading"
        message={
          deleteTarget
            ? `Remove your ${deleteTarget.slotLabel} reading (${deleteTarget.value} mg/dL) from ${formatReadableDate(deleteTarget.date)}?`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        isLoading={deleting}
      />
    </div>
  );
}
