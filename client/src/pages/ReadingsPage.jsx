import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Filter,
  RotateCcw,
  Pencil,
  Trash2,
  Droplets,
  Calendar,
  Clock,
  Download,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  createReading,
  deleteReading,
  fetchPaginatedReadings,
  updateReading,
} from '../services/readingService';
import { extractErrorMessage } from '../services/api';
import { TIME_SLOTS } from '../utils/constants';
import {
  formatReadableDate,
  getDateDaysAgoString,
  getMonthStartString,
  getTodayString,
} from '../utils/dateHelpers';
import { exportReadingsToCsv } from '../utils/exportHelpers';
import SlotBadge from '../components/SlotBadge';
import GlucoseStatusBadge from '../components/GlucoseStatusBadge';
import ReadingModal from '../components/ReadingModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeleton';

const QUICK_RANGES = [
  { id: 'all', label: 'All History' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: 'month', label: 'This Month' },
];

export default function ReadingsPage() {
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [quickRange, setQuickRange] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [slotFilter, setSlotFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    try {
      const today = getTodayString();
      const params = {
        slot: slotFilter || undefined,
        page,
        limit: 20,
      };

      if (dateFilter) {
        params.date = dateFilter;
      } else if (quickRange === 'today') {
        params.date = today;
      } else if (quickRange === '7d') {
        params.startDate = getDateDaysAgoString(6);
        params.endDate = today;
      } else if (quickRange === 'month') {
        params.startDate = getMonthStartString();
        params.endDate = today;
      }

      const data = await fetchPaginatedReadings(params);
      setReadings(data.readings);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load readings.'));
    } finally {
      setLoading(false);
    }
  }, [dateFilter, slotFilter, quickRange, page]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  const handleOpenAdd = () => {
    setEditingReading(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (reading) => {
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
      await loadReadings();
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
      await loadReadings();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete reading.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    if (exportReadingsToCsv(readings, `sweety-readings-${getTodayString()}.csv`)) {
      toast.success('Readings exported to CSV');
    }
  };

  const hasFilters = Boolean(dateFilter || slotFilter || quickRange !== 'all');
  const clearFilters = () => {
    setDateFilter('');
    setSlotFilter('');
    setQuickRange('all');
    setPage(1);
  };

  const todaySlots = readings
    .filter((r) => r.date === getTodayString())
    .map((r) => r.slot);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            Blood Glucose Readings
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Log, filter, and export your daily glucose records (up to 4 slots per
            day)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {readings.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-11 px-4 rounded-[14px] border border-[#E2E2EE] bg-white hover:bg-[#F8F9FC] text-ink text-sm font-semibold transition-colors inline-flex items-center gap-2"
            >
              <Download className="h-4 w-4 text-ink-muted" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenAdd}
            className="h-11 px-5 rounded-[14px] bg-lavender-500 hover:bg-lavender-600 text-white text-sm font-semibold transition-all shadow-sm hover:shadow-card-hover inline-flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Reading
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <section
        aria-label="Filter readings"
        className="bg-white rounded-[18px] border border-[#ECECF4] shadow-card p-4 sm:p-5 space-y-4"
      >
        {/* Friendly Quick Range Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_RANGES.map((range) => {
            const active = !dateFilter && quickRange === range.id;
            return (
              <button
                key={range.id}
                type="button"
                onClick={() => {
                  setDateFilter('');
                  setQuickRange(range.id);
                  setPage(1);
                }}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-lavender-500 text-white shadow-sm'
                    : 'bg-[#F4F5FA] text-ink-muted hover:text-ink hover:bg-[#EAEBF4]'
                }`}
              >
                {range.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label
              htmlFor="filter-date"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5"
            >
              Specific Date
            </label>
            <div className="relative">
              <Calendar
                className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="filter-date"
                type="date"
                max={getTodayString()}
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full h-10 pl-10 pr-3 rounded-[12px] border border-[#E2E2EE] text-sm font-medium text-ink bg-white focus:outline-none focus:border-lavender-500 focus:ring-2 focus:ring-lavender-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-slot"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5"
            >
              Filter by Time Slot
            </label>
            <div className="relative">
              <Clock
                className="h-4 w-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="filter-slot"
                value={slotFilter}
                onChange={(e) => {
                  setSlotFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full h-10 pl-10 pr-8 rounded-[12px] border border-[#E2E2EE] text-sm font-medium text-ink bg-white focus:outline-none focus:border-lavender-500 focus:ring-2 focus:ring-lavender-500/20"
              >
                <option value="">All Time Slots</option>
                {TIME_SLOTS.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-2 flex flex-wrap items-center justify-between lg:justify-end gap-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
              <Filter className="h-3.5 w-3.5 text-lavender-500" />
              <span>
                Showing <strong className="text-ink">{readings.length}</strong>{' '}
                of <strong className="text-ink">{pagination.total}</strong>{' '}
                reading{pagination.total === 1 ? '' : 's'}
              </span>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-10 px-4 rounded-[12px] border border-[#E2E2EE] bg-white hover:bg-[#F8F9FC] text-xs font-semibold text-ink-muted hover:text-ink transition-colors inline-flex items-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Readings Table / Cards */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="bg-white rounded-[18px] border border-[#ECECF4] shadow-card overflow-hidden">
          {readings.length === 0 ? (
            <EmptyState
              icon={Droplets}
              title={
                hasFilters
                  ? 'No readings match your filters'
                  : 'No glucose readings recorded yet'
              }
              description={
                hasFilters
                  ? 'Try adjusting or clearing your date and time slot filters.'
                  : 'Click "Add Reading" to start tracking your blood glucose levels.'
              }
              actionLabel={hasFilters ? 'Clear Filters' : 'Add First Reading'}
              onAction={hasFilters ? clearFilters : handleOpenAdd}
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
                      <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                        Status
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
                          <span className="text-sm font-bold text-ink tabular-nums">
                            {reading.value}{' '}
                            <span className="text-xs font-medium text-ink-muted">
                              mg/dL
                            </span>
                          </span>
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          <GlucoseStatusBadge
                            value={reading.value}
                            slot={reading.slot}
                          />
                        </td>
                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(reading)}
                              aria-label={`Edit reading on ${reading.date}`}
                              className="h-8 w-8 rounded-[9px] inline-flex items-center justify-center text-ink-muted hover:text-lavender-600 hover:bg-lavender-50 transition-colors"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(reading)}
                              aria-label={`Delete reading on ${reading.date}`}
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
                      <div className="flex flex-wrap items-center gap-2">
                        <SlotBadge slot={reading.slot} />
                        <GlucoseStatusBadge
                          value={reading.value}
                          slot={reading.slot}
                        />
                      </div>
                      <p className="text-base font-bold text-ink tabular-nums">
                        {reading.value}{' '}
                        <span className="text-xs font-medium text-ink-muted">
                          mg/dL
                        </span>
                      </p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {formatReadableDate(reading.date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(reading)}
                        aria-label={`Edit reading on ${reading.date}`}
                        className="h-9 w-9 rounded-[10px] inline-flex items-center justify-center text-ink-muted hover:text-lavender-600 hover:bg-lavender-50"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(reading)}
                        aria-label={`Delete reading on ${reading.date}`}
                        className="h-9 w-9 rounded-[10px] inline-flex items-center justify-center text-ink-muted hover:text-coral-600 hover:bg-coral-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="px-4 sm:px-6 py-3.5 border-t border-[#F0F0F7] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-medium text-ink-muted">
                    Page <strong className="text-ink">{pagination.page}</strong> of{' '}
                    <strong className="text-ink">{pagination.totalPages}</strong>
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="h-9 px-3 rounded-[10px] border border-[#E2E2EE] bg-white hover:bg-[#F8F9FC] text-xs font-semibold text-ink disabled:opacity-45 inline-flex items-center gap-1 transition-colors"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(pagination.totalPages, p + 1))
                      }
                      className="h-9 px-3 rounded-[10px] border border-[#E2E2EE] bg-white hover:bg-[#F8F9FC] text-xs font-semibold text-ink disabled:opacity-45 inline-flex items-center gap-1 transition-colors"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <ReadingModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingReading(null);
        }}
        onSubmit={handleModalSubmit}
        initialReading={editingReading}
        isSubmitting={submitting}
        existingSlotsForDate={todaySlots}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Glucose Reading"
        message={
          deleteTarget
            ? `Are you sure you want to delete the ${deleteTarget.slotLabel} reading (${deleteTarget.value} mg/dL) from ${formatReadableDate(deleteTarget.date)}?`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        isLoading={deleting}
      />
    </div>
  );
}
