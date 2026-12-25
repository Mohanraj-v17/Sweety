import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  Legend,
} from 'recharts';
import {
  Users,
  AlertTriangle,
  CheckCircle2,
  BellRing,
  Search,
  Calendar,
  Play,
  Stethoscope,
  Activity,
  TrendingUp,
  TrendingDown,
  Hash,
  MessageSquarePlus,
  SlidersHorizontal,
  FileDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import {
  fetchDoctorPatients,
  fetchDoctorReminders,
  fetchPatientReports,
  sendPatientCareNote,
  triggerDoctorReminderRun,
  updatePatientTargets,
} from '../services/doctorService';
import { extractErrorMessage } from '../services/api';
import {
  formatReadableDate,
  formatShortChartDate,
  getTodayString,
} from '../utils/dateHelpers';
import { exportClinicalReportPdf } from '../utils/exportHelpers';
import StatCard from '../components/StatCard';
import ClinicalInsightsCard from '../components/ClinicalInsightsCard';
import AiAssistantPanel from '../components/AiAssistantPanel';
import SlotBadge from '../components/SlotBadge';
import GlucoseStatusBadge from '../components/GlucoseStatusBadge';
import EmptyState from '../components/EmptyState';
import { ReportMetricTile } from './ReportsPage';
import { ChartSkeleton, StatCardSkeleton, TableSkeleton } from '../components/Skeleton';

function formatAverage(avg) {
  if (avg === null || avg === undefined) return '—';
  return Number(avg).toFixed(1);
}

function PatientTrendTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white rounded-[14px] border border-slate-200 shadow-modal px-4 py-3 text-left">
      <p className="text-xs font-semibold text-slate-500">
        {formatReadableDate(item.date)}
      </p>
      <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
        Daily Avg: {formatAverage(item.average)} mg/dL
      </p>
      {item.fasting !== null && item.fasting !== undefined && (
        <p className="text-xs text-teal-700">Fasting: {item.fasting} mg/dL</p>
      )}
      {item.postMealAvg !== null && item.postMealAvg !== undefined && (
        <p className="text-xs text-indigo-700">
          Post-Meal: {formatAverage(item.postMealAvg)} mg/dL
        </p>
      )}
    </div>
  );
}

export default function DoctorDashboardPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [leftTab, setLeftTab] = useState('patients');
  const [rightTab, setRightTab] = useState('trends');
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [patientReports, setPatientReports] = useState(null);
  const [loadingReports, setLoadingReports] = useState(false);
  const [runningJob, setRunningJob] = useState(false);

  const [careNoteText, setCareNoteText] = useState('');
  const [sendingNote, setSendingNote] = useState(false);
  const [targetForm, setTargetForm] = useState({
    fastingTargetMin: '70',
    fastingTargetMax: '100',
    postMealTargetMax: '140',
  });
  const [savingTargets, setSavingTargets] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const [patientList, reminderList] = await Promise.all([
        fetchDoctorPatients(),
        fetchDoctorReminders(),
      ]);
      setPatients(patientList);
      setReminders(reminderList);
      if (patientList.length > 0) {
        setSelectedPatientId((prev) => prev || patientList[0].id);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load assigned patients.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!selectedPatientId) return;
    let active = true;

    async function loadSelectedPatient() {
      setLoadingReports(true);
      try {
        const data = await fetchPatientReports(selectedPatientId, selectedDate);
        if (active) {
          setPatientReports(data);
          setTargetForm({
            fastingTargetMin: String(data.patient?.fastingTargetMin ?? 70),
            fastingTargetMax: String(data.patient?.fastingTargetMax ?? 100),
            postMealTargetMax: String(data.patient?.postMealTargetMax ?? 140),
          });
        }
      } catch (err) {
        if (active) {
          toast.error(extractErrorMessage(err, 'Failed to load patient reports.'));
        }
      } finally {
        if (active) setLoadingReports(false);
      }
    }

    loadSelectedPatient();
    return () => {
      active = false;
    };
  }, [selectedPatientId, selectedDate]);

  const handleRunReminderCheck = async () => {
    setRunningJob(true);
    try {
      const res = await triggerDoctorReminderRun(getTodayString());
      toast.success(
        `Reminder scan complete: ${res.remindersSent} reminder${res.remindersSent === 1 ? '' : 's'} logged`
      );
      const updated = await fetchDoctorReminders();
      setReminders(updated);
      setLeftTab('reminders');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to run reminder check.'));
    } finally {
      setRunningJob(false);
    }
  };

  const handleSendCareNote = async (e) => {
    e.preventDefault();
    if (!selectedPatientId || careNoteText.trim().length < 3) {
      toast.error('Please enter a care recommendation (at least 3 characters).');
      return;
    }
    setSendingNote(true);
    try {
      const note = await sendPatientCareNote(selectedPatientId, careNoteText.trim());
      setPatientReports((prev) =>
        prev ? { ...prev, notes: [note, ...(prev.notes || [])] } : prev
      );
      setCareNoteText('');
      toast.success('Care recommendation sent to patient');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not send care note.'));
    } finally {
      setSendingNote(false);
    }
  };

  const handleSavePatientTargets = async (e) => {
    e.preventDefault();
    if (!selectedPatientId) return;
    setSavingTargets(true);
    try {
      await updatePatientTargets(selectedPatientId, {
        fastingTargetMin: Number.parseInt(targetForm.fastingTargetMin, 10),
        fastingTargetMax: Number.parseInt(targetForm.fastingTargetMax, 10),
        postMealTargetMax: Number.parseInt(targetForm.postMealTargetMax, 10),
      });
      toast.success('Patient targets updated');
      const refreshed = await fetchPatientReports(selectedPatientId, selectedDate);
      setPatientReports(refreshed);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update targets.'));
    } finally {
      setSavingTargets(false);
    }
  };

  const filteredPatients = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase())
  );

  const needsAttentionCount = patients.filter(
    (p) => p.insights?.status === 'attention'
  ).length;
  const loggedTodayCount = patients.filter((p) => p.todayCount > 0).length;

  return (
    <div className="space-y-4">
      {/* Compact Clinician Header */}
      <section className="bg-slate-900 text-white rounded-[18px] px-5 py-3.5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-3">
          <span className="h-9 w-9 rounded-[10px] bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 flex items-center justify-center shrink-0">
            <Stethoscope className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight truncate">
              {user?.name} — Care Portal
            </h1>
            <p className="text-xs text-slate-300 truncate">
              Monitor assigned patients, glycemic reports, and BullMQ check-in alerts
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunReminderCheck}
          disabled={runningJob}
          className="h-10 px-4 rounded-[12px] bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs sm:text-sm font-bold transition-all shadow-sm inline-flex items-center justify-center gap-2 shrink-0 self-start sm:self-center disabled:opacity-60"
        >
          <Play className="h-3.5 w-3.5" />
          {runningJob ? 'Scanning...' : 'Run Daily Reminder Job'}
        </button>
      </section>

      {/* Cohort Summary Cards */}
      {loading ? (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            title="Assigned Patients"
            value={patients.length}
            subtitle="Active under your care"
            icon={Users}
            tone="lavender"
          />
          <StatCard
            title="Needs Attention"
            value={needsAttentionCount}
            subtitle="Time-in-Range below 50%"
            icon={AlertTriangle}
            tone="coral"
          />
          <StatCard
            title="Logged Today"
            value={`${loggedTodayCount} / ${patients.length}`}
            subtitle="Patients active today"
            icon={CheckCircle2}
            tone="mint"
          />
          <StatCard
            title="Reminder Logs"
            value={reminders.length}
            subtitle="BullMQ check-in dispatches"
            icon={BellRing}
            tone="indigo"
          />
        </div>
      )}

      {/* 1-Screen Master-Detail Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left Column: Patients / BullMQ Logs */}
        <section className="xl:col-span-4 bg-white rounded-[18px] border border-slate-200/80 shadow-card overflow-hidden flex flex-col xl:max-h-[calc(100vh-300px)]">
          <div className="p-3.5 border-b border-slate-100 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-[9px] bg-slate-100 p-0.5 w-full">
                <button
                  type="button"
                  onClick={() => setLeftTab('patients')}
                  className={`flex-1 py-1.5 rounded-[7px] text-xs font-semibold transition-colors ${
                    leftTab === 'patients'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Patients ({patients.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('reminders')}
                  className={`flex-1 py-1.5 rounded-[7px] text-xs font-semibold transition-colors ${
                    leftTab === 'reminders'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  BullMQ Logs ({reminders.length})
                </button>
              </div>
            </div>

            {leftTab === 'patients' && (
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search assigned patients..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 rounded-[10px] border border-slate-200 text-xs font-medium text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {leftTab === 'patients' ? (
              loading ? (
                <div className="p-3">
                  <TableSkeleton rows={3} />
                </div>
              ) : filteredPatients.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No assigned patients"
                  description="No matching patients found."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredPatients.map((patient) => {
                    const isSelected = patient.id === selectedPatientId;
                    const status = patient.insights?.status || 'no-data';
                    const statusPill =
                      status === 'stable'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : status === 'moderate'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : status === 'attention'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200';

                    const statusText =
                      status === 'stable'
                        ? 'Stable'
                        : status === 'moderate'
                        ? 'Moderate'
                        : status === 'attention'
                        ? 'Attention'
                        : 'No Data';

                    return (
                      <button
                        key={patient.id}
                        type="button"
                        onClick={() => setSelectedPatientId(patient.id)}
                        className={`w-full text-left p-3.5 transition-colors flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-teal-50/70 border-l-4 border-l-teal-600'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                              {patient.name}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${statusPill}`}
                            >
                              {statusText}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            Today: {patient.todayCount}/4 &middot; 30d Avg:{' '}
                            {patient.insights?.average30d ?? '—'} mg/dL
                          </p>
                        </div>
                        <span className="text-xs font-bold text-teal-700 tabular-nums shrink-0">
                          {patient.insights?.timeInRangePct !== null &&
                          patient.insights?.timeInRangePct !== undefined
                            ? `${patient.insights.timeInRangePct}%`
                            : '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )
            ) : reminders.length === 0 ? (
              <EmptyState
                icon={BellRing}
                title="No reminder logs"
                description="Click Run Daily Reminder Job to scan patients."
              />
            ) : (
              <div className="p-3 space-y-2">
                {reminders.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-[12px] border border-slate-200/70 bg-slate-50/70 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {log.patientName}
                      </span>
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-500">
                        {log.channel}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 leading-relaxed">
                      {log.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Selected Patient Tabbed Inspector */}
        <section className="xl:col-span-8 bg-white rounded-[18px] border border-slate-200/80 shadow-card p-4 sm:p-5 flex flex-col xl:max-h-[calc(100vh-300px)] overflow-y-auto space-y-4">
          {!selectedPatientId ? (
            <EmptyState
              icon={Users}
              title="Select a patient"
              description="Choose an assigned patient from the list to review their trends and send care notes."
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {patientReports?.patient?.name || 'Loading patient...'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {patientReports?.patient?.email}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-[9px] bg-slate-100 p-0.5">
                    {[
                      { id: 'trends', label: 'MTD & Insights' },
                      { id: 'reports', label: 'Daily & Monthly' },
                      { id: 'care', label: 'Care & AI' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setRightTab(tab.id)}
                        className={`px-3 py-1.5 rounded-[7px] text-xs font-semibold transition-colors ${
                          rightTab === tab.id
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 border border-slate-200 rounded-[9px] px-2.5 h-8 bg-slate-50">
                    <Calendar className="h-3.5 w-3.5 text-teal-600" />
                    <input
                      aria-label="Report date"
                      type="date"
                      max={getTodayString()}
                      value={selectedDate}
                      onChange={(e) => {
                        if (e.target.value) setSelectedDate(e.target.value);
                      }}
                      className="text-xs font-semibold text-slate-900 bg-transparent focus:outline-none"
                    />
                  </div>

                  {patientReports && !loadingReports && (
                    <button
                      type="button"
                      onClick={() => {
                        exportClinicalReportPdf({
                          reportTitle: 'Doctor Clinical Summary (Month-to-Date)',
                          periodLabel: `${formatReadableDate(
                            patientReports.monthToDate?.startDate
                          )} - ${formatReadableDate(patientReports.monthToDate?.endDate)}`,
                          patientName: patientReports.patient?.name || 'Patient',
                          patientEmail: patientReports.patient?.email || '',
                          summary: patientReports.monthToDate,
                          insights: patientReports.insights,
                          targets: patientReports.patient,
                          readings: patientReports.monthToDate?.readings || [],
                          filename: `sweety-doctor-report-${(
                            patientReports.patient?.name || 'patient'
                          )
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, '-')}-${selectedDate}.pdf`,
                        });
                        toast.success('Patient clinical PDF downloaded');
                      }}
                      className="h-8 px-3 rounded-[9px] bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      Clinical PDF
                    </button>
                  )}
                </div>
              </div>

              {loadingReports || !patientReports ? (
                <ChartSkeleton />
              ) : rightTab === 'trends' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  <div className="lg:col-span-5">
                    <ClinicalInsightsCard
                      insights={patientReports.insights}
                      title="30-Day Insights"
                    />
                  </div>
                  <div className="lg:col-span-7 rounded-[14px] border border-slate-200/80 p-4 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Month-to-Date Trend (
                        {formatReadableDate(patientReports.monthToDate.startDate)} –{' '}
                        {formatReadableDate(patientReports.monthToDate.endDate)})
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Avg {formatAverage(patientReports.monthToDate.average)} mg/dL &middot;{' '}
                        {patientReports.monthToDate.total} readings
                      </p>
                    </div>
                    {patientReports.monthToDate.dailyBreakdown.length === 0 ? (
                      <EmptyState
                        icon={Activity}
                        title="No MTD readings"
                        description="No readings logged in this period."
                      />
                    ) : (
                      <div className="h-[220px] w-full min-w-0 mt-3">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={patientReports.monthToDate.dailyBreakdown}
                            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                          >
                            <CartesianGrid
                              strokeDasharray="4 4"
                              vertical={false}
                              stroke="#E2E8F0"
                            />
                            <ReferenceArea
                              y1={patientReports.patient.fastingTargetMin ?? 70}
                              y2={patientReports.patient.postMealTargetMax ?? 140}
                              fill="#10B981"
                              fillOpacity={0.07}
                            />
                            <XAxis
                              dataKey="date"
                              tickFormatter={formatShortChartDate}
                              minTickGap={24}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: '#64748B', fontSize: 11 }}
                            />
                            <YAxis
                              width={40}
                              domain={['auto', 'auto']}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: '#94A3B8', fontSize: 11 }}
                            />
                            <Tooltip content={<PatientTrendTooltip />} />
                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                            <Line
                              type="monotone"
                              dataKey="fasting"
                              name="Fasting"
                              stroke="#0D9488"
                              strokeWidth={2.2}
                              dot={{ r: 3, fill: '#0D9488' }}
                              connectNulls
                            />
                            <Line
                              type="monotone"
                              dataKey="postMealAvg"
                              name="Post-Meal"
                              stroke="#4F46E5"
                              strokeWidth={2.2}
                              dot={{ r: 3, fill: '#4F46E5' }}
                              connectNulls
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                </div>
              ) : rightTab === 'reports' ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-[14px] border border-slate-200/80 p-4 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      Daily ({formatReadableDate(patientReports.daily.date)})
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <ReportMetricTile
                        label="Readings"
                        value={patientReports.daily.total}
                        icon={Hash}
                      />
                      <ReportMetricTile
                        label="Average"
                        value={formatAverage(patientReports.daily.average)}
                        unit="mg/dL"
                        icon={Activity}
                        tone="mint"
                      />
                      <ReportMetricTile
                        label="Highest"
                        value={patientReports.daily.highest}
                        unit="mg/dL"
                        icon={TrendingUp}
                        tone="coral"
                      />
                      <ReportMetricTile
                        label="Lowest"
                        value={patientReports.daily.lowest}
                        unit="mg/dL"
                        icon={TrendingDown}
                        tone="neutral"
                      />
                    </div>
                    {patientReports.daily.readings.length > 0 && (
                      <div className="divide-y divide-slate-100 border border-slate-100 rounded-[10px]">
                        {patientReports.daily.readings.map((r) => (
                          <div
                            key={r.id}
                            className="p-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <SlotBadge slot={r.slot} />
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 tabular-nums">
                                {r.value} mg/dL
                              </span>
                              <GlucoseStatusBadge
                                value={r.value}
                                slot={r.slot}
                                targets={patientReports.patient}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-[14px] border border-slate-200/80 p-4 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      Previous Monthly ({patientReports.monthly.monthLabel})
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <ReportMetricTile
                        label="Readings"
                        value={patientReports.monthly.total}
                        icon={Hash}
                      />
                      <ReportMetricTile
                        label="Average"
                        value={formatAverage(patientReports.monthly.average)}
                        unit="mg/dL"
                        icon={Activity}
                        tone="mint"
                      />
                      <ReportMetricTile
                        label="Highest"
                        value={patientReports.monthly.highest}
                        unit="mg/dL"
                        icon={TrendingUp}
                        tone="coral"
                      />
                      <ReportMetricTile
                        label="Lowest"
                        value={patientReports.monthly.lowest}
                        unit="mg/dL"
                        icon={TrendingDown}
                        tone="neutral"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-[14px] border border-slate-200/80 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <MessageSquarePlus className="h-4 w-4 text-emerald-600" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Care Recommendation
                      </h3>
                    </div>
                    <form onSubmit={handleSendCareNote} className="space-y-2.5">
                      <textarea
                        rows={2}
                        maxLength={300}
                        value={careNoteText}
                        onChange={(e) => setCareNoteText(e.target.value)}
                        placeholder="Write guidance for patient dashboard..."
                        className="w-full p-2.5 rounded-[10px] border border-slate-200 text-xs sm:text-sm text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:border-teal-500"
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          {careNoteText.length}/300
                        </span>
                        <button
                          type="submit"
                          disabled={sendingNote}
                          className="h-8 px-3.5 rounded-[9px] bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                        >
                          {sendingNote ? 'Sending...' : 'Send Note'}
                        </button>
                      </div>
                    </form>

                    <div className="pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-2 mb-2">
                        <SlidersHorizontal className="h-4 w-4 text-teal-600" />
                        <h4 className="text-xs font-bold text-slate-900">
                          Custom Targets (mg/dL)
                        </h4>
                      </div>
                      <form
                        onSubmit={handleSavePatientTargets}
                        className="grid grid-cols-3 gap-2 items-end"
                      >
                        <div>
                          <label
                            htmlFor="doc-fasting-min"
                            className="block text-[10px] font-semibold text-slate-500 mb-1"
                          >
                            Fast Min
                          </label>
                          <input
                            id="doc-fasting-min"
                            type="number"
                            value={targetForm.fastingTargetMin}
                            onChange={(e) =>
                              setTargetForm((p) => ({
                                ...p,
                                fastingTargetMin: e.target.value,
                              }))
                            }
                            className="w-full h-8 px-2 rounded-[8px] border border-slate-200 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="doc-fasting-max"
                            className="block text-[10px] font-semibold text-slate-500 mb-1"
                          >
                            Fast Max
                          </label>
                          <input
                            id="doc-fasting-max"
                            type="number"
                            value={targetForm.fastingTargetMax}
                            onChange={(e) =>
                              setTargetForm((p) => ({
                                ...p,
                                fastingTargetMax: e.target.value,
                              }))
                            }
                            className="w-full h-8 px-2 rounded-[8px] border border-slate-200 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="doc-postmeal-max"
                            className="block text-[10px] font-semibold text-slate-500 mb-1"
                          >
                            Meal Max
                          </label>
                          <input
                            id="doc-postmeal-max"
                            type="number"
                            value={targetForm.postMealTargetMax}
                            onChange={(e) =>
                              setTargetForm((p) => ({
                                ...p,
                                postMealTargetMax: e.target.value,
                              }))
                            }
                            className="w-full h-8 px-2 rounded-[8px] border border-slate-200 text-xs font-semibold"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={savingTargets}
                          className="col-span-3 h-8 rounded-[8px] bg-slate-900 text-white text-xs font-semibold"
                        >
                          {savingTargets ? 'Saving...' : 'Save Patient Targets'}
                        </button>
                      </form>
                    </div>
                  </div>

                  <AiAssistantPanel
                    mode="doctor"
                    patientId={selectedPatientId}
                    patientName={patientReports.patient.name}
                  />
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
