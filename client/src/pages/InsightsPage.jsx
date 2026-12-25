import { useCallback, useEffect, useState } from 'react';
import { Stethoscope } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { fetchCareNotes } from '../services/authService';
import { createReading } from '../services/readingService';
import { fetchDailyReport, fetchInsightsReport } from '../services/reportService';
import { extractErrorMessage } from '../services/api';
import { getTodayString } from '../utils/dateHelpers';
import AiAssistantPanel from '../components/AiAssistantPanel';
import ClinicalInsightsCard from '../components/ClinicalInsightsCard';
import ReadingModal from '../components/ReadingModal';
import { ChartSkeleton } from '../components/Skeleton';

export default function InsightsPage() {
  const { user } = useAuth();
  const today = getTodayString();

  const [insights, setInsights] = useState(null);
  const [careNotes, setCareNotes] = useState([]);
  const [todaySlots, setTodaySlots] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [draftReading, setDraftReading] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [insightsData, notesData, dailyData] = await Promise.all([
        fetchInsightsReport(today),
        fetchCareNotes().catch(() => []),
        fetchDailyReport(today),
      ]);
      setInsights(insightsData);
      setCareNotes(notesData);
      setTodaySlots((dailyData?.readings || []).map((r) => r.slot));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load AI & insights data.'));
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleParsedReading = (parsed) => {
    setDraftReading(parsed);
    setModalOpen(true);
  };

  const handleSaveReading = async (payload) => {
    setSubmitting(true);
    try {
      await createReading(payload);
      toast.success('Reading logged successfully');
      setModalOpen(false);
      setDraftReading(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save reading.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            AI Assistant &amp; Clinical Insights
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Smart natural-language logging, grounded glucose Q&amp;A, and 30-day
            analytics
          </p>
        </div>
      </div>

      {!loading && careNotes.length > 0 && (
        <section
          aria-label="Doctor Care Recommendation"
          className="rounded-[16px] bg-emerald-50/90 border border-emerald-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-card"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 rounded-[10px] bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Stethoscope className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-emerald-900">
                Care Note from {careNotes[0].doctorName}:{' '}
                <span className="font-medium text-emerald-800">
                  {careNotes[0].message}
                </span>
              </p>
            </div>
          </div>
          <span className="text-[11px] font-medium text-emerald-700 shrink-0">
            {new Date(careNotes[0].createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })}
          </span>
        </section>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-6 min-w-0">
          <AiAssistantPanel onParsedReading={handleParsedReading} />
        </div>
        <div className="xl:col-span-6 min-w-0">
          {loading ? (
            <ChartSkeleton />
          ) : (
            <ClinicalInsightsCard insights={insights} />
          )}
        </div>
      </div>

      <ReadingModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setDraftReading(null);
        }}
        onSubmit={handleSaveReading}
        initialDraft={draftReading}
        isSubmitting={submitting}
        existingSlotsForDate={todaySlots}
        targets={user}
      />
    </div>
  );
}
