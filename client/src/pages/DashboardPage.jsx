import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Droplets,
  Activity,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Flame,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import {
  createReading,
  updateReading,
} from '../services/readingService';
import { fetchDailyReport, fetchInsightsReport } from '../services/reportService';
import { extractErrorMessage } from '../services/api';
import { getGreeting, getTodayString } from '../utils/dateHelpers';
import StatCard from '../components/StatCard';
import GlucoseChart from '../components/GlucoseChart';
import ReadingModal from '../components/ReadingModal';
import DailySlotStrip from '../components/DailySlotStrip';
import {
  ChartSkeleton,
  StatCardSkeleton,
} from '../components/Skeleton';

export default function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayString();

  const [report, setReport] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [preselectedSlot, setPreselectedSlot] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadTodayData = useCallback(async () => {
    try {
      const [dailyData, insightsData] = await Promise.all([
        fetchDailyReport(today),
        fetchInsightsReport(today),
      ]);
      setReport(dailyData);
      setInsights(insightsData);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load today's readings."));
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    loadTodayData();
  }, [loadTodayData]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      const tag = document.activeElement?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable ||
        modalOpen
      ) {
        return;
      }
      e.preventDefault();
      setEditingReading(null);
      setPreselectedSlot(null);
      setModalOpen(true);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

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
      setPreselectedSlot(null);
      await loadTodayData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save reading.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Welcome Banner */}
      <section className="bg-slate-900 text-white rounded-[18px] px-5 py-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-[11px] font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              Daily Check-in
            </span>
            {insights?.estimatedA1c !== null && insights?.estimatedA1c !== undefined && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200 text-[11px] font-semibold">
                <Sparkles className="h-3 w-3 text-emerald-300" />
                30d Est. A1C: {insights.estimatedA1c}%
              </span>
            )}
            {insights?.streakDays > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[11px] font-semibold">
                <Flame className="h-3 w-3 text-amber-300" />
                {insights.streakDays}-day streak
              </span>
            )}
          </div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight truncate">
            {getGreeting()}, {user?.name}!
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/insights"
            className="h-10 px-3.5 rounded-[12px] bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-300" />
            AI &amp; Insights
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleOpenAdd()}
            title="Quick Add Reading (Press N)"
            className="h-10 px-4 rounded-[12px] bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs sm:text-sm font-bold transition-all shadow-sm inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Quick Add Reading
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-bold rounded bg-slate-900/15 text-slate-900">
              N
            </kbd>
          </button>
        </div>
      </section>

      {/* Summary Cards */}
      {loading ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </section>
      ) : (
        <section
          aria-label="Today's summary"
          className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4"
        >
          <StatCard
            title="Today's Readings"
            value={`${report?.total ?? 0} / 4`}
            subtitle={
              (report?.total ?? 0) >= 4
                ? 'All 4 daily slots logged'
                : `${4 - (report?.total ?? 0)} slot${4 - (report?.total ?? 0) === 1 ? '' : 's'} remaining`
            }
            icon={Droplets}
            tone="lavender"
          />
          <StatCard
            title="Average Glucose"
            value={report?.average}
            unit="mg/dL"
            subtitle="Today's mean level"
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
            subtitle="Minimum today"
            icon={TrendingDown}
            tone="indigo"
          />
        </section>
      )}

      {/* 1-Screen Split: 4-Slot Check-in + Today's Chart */}
      <section
        aria-label="Today's check-in and chart"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        <div className="lg:col-span-5 min-w-0">
          {!loading && (
            <DailySlotStrip
              readings={readings}
              layout="vertical"
              targets={user}
              onSelectEmptySlot={(slot) => handleOpenAdd(slot)}
              onSelectFilledSlot={handleOpenEdit}
            />
          )}
        </div>
        <div className="lg:col-span-7 min-w-0">
          {loading ? (
            <ChartSkeleton />
          ) : (
            <GlucoseChart readings={readings} onAddClick={() => handleOpenAdd()} />
          )}
        </div>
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
        targets={user}
      />
    </div>
  );
}
