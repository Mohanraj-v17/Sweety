import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  Legend,
} from 'recharts';
import {
  Calendar,
  CalendarRange,
  CalendarClock,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Activity,
  Hash,
  Download,
  FileDown,
  Zap,
  Printer,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import {
  fetchDailyReport,
  fetchMonthToDateReport,
  fetchMonthlyReport,
} from '../services/reportService';
import { extractErrorMessage } from '../services/api';
import {
  formatReadableDate,
  formatShortChartDate,
  getTodayString,
} from '../utils/dateHelpers';
import {
  calculateTimeInRange,
  exportClinicalReportPdf,
  exportReadingsToCsv,
} from '../utils/exportHelpers';
import SlotBadge from '../components/SlotBadge';
import GlucoseStatusBadge from '../components/GlucoseStatusBadge';
import EmptyState from '../components/EmptyState';
import { ChartSkeleton, StatCardSkeleton } from '../components/Skeleton';

function formatAverage(avg) {
  if (avg === null || avg === undefined) return '—';
  return Number(avg).toFixed(1);
}

export function ReportMetricTile({ label, value, unit = '', icon: Icon, tone = 'lavender' }) {
  const colors = {
    lavender: 'bg-teal-50 text-teal-600',
    mint: 'bg-emerald-50 text-emerald-600',
    coral: 'bg-rose-50 text-rose-600',
    neutral: 'bg-slate-100 text-slate-600',
  };

  return (
    <div className="rounded-[14px] border border-slate-200/70 bg-slate-50/70 p-3.5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        {Icon && (
          <span
            className={`h-7 w-7 rounded-[9px] flex items-center justify-center shrink-0 ${colors[tone]}`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="mt-2.5 flex items-baseline gap-1">
        <span className="text-xl font-bold text-slate-900 tabular-nums">
          {value !== null && value !== undefined ? value : '—'}
        </span>
        {unit && value !== null && value !== undefined && (
          <span className="text-[11px] font-semibold text-slate-400 uppercase">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

function TrendTooltip({ active, payload }) {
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
        <p className="mt-0.5 text-xs font-medium text-teal-700 tabular-nums">
          Fasting: {item.fasting} mg/dL
        </p>
      )}
      {item.postMealAvg !== null && item.postMealAvg !== undefined && (
        <p className="mt-0.5 text-xs font-medium text-indigo-700 tabular-nums">
          Post-Meal Avg: {formatAverage(item.postMealAvg)} mg/dL
        </p>
      )}
      <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
        Range: {item.lowest} – {item.highest} mg/dL ({item.total} readings)
      </p>
    </div>
  );
}

const REPORT_TABS = [
  { id: 'daily', label: 'Daily Report', icon: Calendar },
  { id: 'mtd', label: 'Month-to-Date', icon: CalendarRange },
  { id: 'monthly', label: 'Previous Month', icon: CalendarClock },
];

export default function ReportsPage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [activeTab, setActiveTab] = useState('daily');
  const [loading, setLoading] = useState(true);
  const [daily, setDaily] = useState(null);
  const [mtd, setMtd] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [monthlyChartMode, setMonthlyChartMode] = useState('line');

  const loadReports = useCallback(async (date) => {
    setLoading(true);
    try {
      const [dailyData, mtdData, monthlyData] = await Promise.all([
        fetchDailyReport(date),
        fetchMonthToDateReport(date),
        fetchMonthlyReport(date),
      ]);
      setDaily(dailyData);
      setMtd(mtdData);
      setMonthly(monthlyData);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load analytics reports.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports(selectedDate);
  }, [selectedDate, loadReports]);

  const dailyTir = calculateTimeInRange(daily?.readings);
  const mtdTir = calculateTimeInRange(mtd?.readings);
  const monthlyTir = calculateTimeInRange(monthly?.readings);

  const handleExport = (readings, label) => {
    if (exportReadingsToCsv(readings, `sweety-${label}.csv`)) {
      toast.success('Report exported to CSV');
    }
  };

  const handleDownloadPdf = () => {
    const activeReport =
      activeTab === 'daily'
        ? {
            title: 'Daily Glucose Report',
            period: formatReadableDate(daily?.date || selectedDate),
            summary: daily,
            readings: daily?.readings || [],
            file: `sweety-daily-${daily?.date || selectedDate}.pdf`,
          }
        : activeTab === 'mtd'
        ? {
            title: 'Month-to-Date Glucose Report',
            period: `${formatReadableDate(mtd?.startDate)} - ${formatReadableDate(mtd?.endDate)}`,
            summary: mtd,
            readings: mtd?.readings || [],
            file: `sweety-mtd-${selectedDate}.pdf`,
          }
        : {
            title: `Monthly Glucose Report (${monthly?.monthLabel || 'Previous Month'})`,
            period: `${formatReadableDate(monthly?.startDate)} - ${formatReadableDate(monthly?.endDate)}`,
            summary: monthly,
            readings: monthly?.readings || [],
            file: `sweety-monthly-${monthly?.startDate || selectedDate}.pdf`,
          };

    exportClinicalReportPdf({
      reportTitle: activeReport.title,
      periodLabel: activeReport.period,
      patientName: user?.name || 'Patient',
      patientEmail: user?.email || '',
      summary: activeReport.summary,
      targets: user,
      readings: activeReport.readings,
      filename: activeReport.file,
    });
    toast.success('Clinical PDF report downloaded');
  };

  return (
    <div className="space-y-4">
      {/* Header + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Glucose Analytics &amp; Reports
            </h1>
            {daily?._cache && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  daily._cache.hit
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <Zap className="h-3 w-3" />
                {daily._cache.hit ? 'Cached' : 'Fresh'} ({daily._cache.backend})
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Switch tabs to view Daily, Month-to-Date, and Previous Month analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={loading}
            className="print:hidden h-10 px-3.5 rounded-[12px] bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-semibold shadow-card inline-flex items-center gap-1.5 transition-colors"
          >
            <FileDown className="h-4 w-4" />
            Download PDF
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="print:hidden h-10 px-3.5 rounded-[12px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-card inline-flex items-center gap-1.5 transition-colors"
          >
            <Printer className="h-4 w-4 text-slate-500" />
            Print
          </button>

          <div className="flex-1 sm:flex-initial bg-white rounded-[12px] border border-slate-200/80 shadow-card px-3 py-1.5 flex items-center justify-between sm:justify-start gap-2.5">
            <label
              htmlFor="report-date-selector"
              className="text-xs font-semibold text-slate-500 whitespace-nowrap flex items-center gap-1.5"
            >
              <Calendar className="h-3.5 w-3.5 text-teal-600" />
              Date
            </label>
            <input
              id="report-date-selector"
              type="date"
              max={getTodayString()}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="h-7 px-2 rounded-[8px] border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 bg-slate-50 focus:outline-none focus:border-teal-500"
            />
          </div>
        </div>
      </div>

      {/* Report Tab Switcher */}
      <div className="print:hidden flex flex-wrap items-center gap-2 bg-white rounded-[14px] border border-slate-200/80 p-1.5 shadow-card w-full sm:w-fit">
        {REPORT_TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex-1 sm:flex-initial h-9 px-4 rounded-[10px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
          <ChartSkeleton />
        </div>
      ) : (
        <>
          {/* A. Daily Report */}
          {activeTab === 'daily' && (
            <section
              aria-label="Daily Report"
              className="bg-white rounded-[18px] border border-slate-200/80 shadow-card p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-[11px] bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Daily Report
                    </h2>
                    <p className="text-xs text-slate-500">
                      Selected Date:{' '}
                      <span className="font-semibold text-slate-900">
                        {formatReadableDate(daily?.date || selectedDate)}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {dailyTir !== null && (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {dailyTir}% In Range
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                    {daily?.total ?? 0} of 4 Slots
                  </span>
                  {daily?.readings?.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        handleExport(daily.readings, `daily-${daily.date}`)
                      }
                      className="print:hidden h-8 px-3 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-500" />
                      CSV
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <ReportMetricTile
                  label="Total Readings"
                  value={daily?.total ?? 0}
                  icon={Hash}
                  tone="lavender"
                />
                <ReportMetricTile
                  label="Average Reading"
                  value={formatAverage(daily?.average)}
                  unit="mg/dL"
                  icon={Activity}
                  tone="mint"
                />
                <ReportMetricTile
                  label="Highest Reading"
                  value={daily?.highest}
                  unit="mg/dL"
                  icon={TrendingUp}
                  tone="coral"
                />
                <ReportMetricTile
                  label="Lowest Reading"
                  value={daily?.lowest}
                  unit="mg/dL"
                  icon={TrendingDown}
                  tone="neutral"
                />
              </div>

              {!daily?.readings || daily.readings.length === 0 ? (
                <div className="rounded-[14px] border border-dashed border-slate-200 bg-slate-50/70">
                  <EmptyState
                    icon={BarChart3}
                    title="No readings on this date"
                    description={`There are no blood glucose readings recorded for ${formatReadableDate(selectedDate)}.`}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto rounded-[14px] border border-slate-200/80">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200/80">
                        <th className="py-3 px-4 sm:px-5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Time Slot
                        </th>
                        <th className="py-3 px-4 sm:px-5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Glucose Value
                        </th>
                        <th className="py-3 px-4 sm:px-5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Status
                        </th>
                        <th className="py-3 px-4 sm:px-5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Note
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {daily.readings.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 sm:px-5 whitespace-nowrap">
                            <SlotBadge slot={r.slot} />
                          </td>
                          <td className="py-3 px-4 sm:px-5 text-sm font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {r.value}{' '}
                            <span className="text-xs font-medium text-slate-500">
                              mg/dL
                            </span>
                          </td>
                          <td className="py-3 px-4 sm:px-5 whitespace-nowrap">
                            <GlucoseStatusBadge value={r.value} slot={r.slot} />
                          </td>
                          <td className="py-3 px-4 sm:px-5 text-xs text-slate-500 max-w-[240px] truncate">
                            {r.note || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* B. Month-to-Date Report */}
          {activeTab === 'mtd' && (
            <section
              aria-label="Month-to-Date Report"
              className="bg-white rounded-[18px] border border-slate-200/80 shadow-card p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-[11px] bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <CalendarRange className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-900">
                      Month-to-Date Report
                    </h2>
                    <p className="text-xs text-slate-500">
                      {formatReadableDate(mtd?.startDate)} –{' '}
                      {formatReadableDate(mtd?.endDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {mtdTir !== null && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {mtdTir}% In Range
                    </span>
                  )}
                  {mtd?.readings?.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        handleExport(mtd.readings, `month-to-date-${selectedDate}`)
                      }
                      className="print:hidden h-8 px-2.5 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-500" />
                      CSV
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <ReportMetricTile
                  label="Total Readings"
                  value={mtd?.total ?? 0}
                  icon={Hash}
                  tone="lavender"
                />
                <ReportMetricTile
                  label="Average Reading"
                  value={formatAverage(mtd?.average)}
                  unit="mg/dL"
                  icon={Activity}
                  tone="mint"
                />
                <ReportMetricTile
                  label="Highest Reading"
                  value={mtd?.highest}
                  unit="mg/dL"
                  icon={TrendingUp}
                  tone="coral"
                />
                <ReportMetricTile
                  label="Lowest Reading"
                  value={mtd?.lowest}
                  unit="mg/dL"
                  icon={TrendingDown}
                  tone="neutral"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2">
                  Fasting vs. Post-Meal Daily Trend (Target Zone 70–140 mg/dL)
                </p>
                {!mtd?.dailyBreakdown || mtd.dailyBreakdown.length === 0 ? (
                  <div className="rounded-[14px] border border-dashed border-slate-200 bg-slate-50/70">
                    <EmptyState
                      icon={CalendarRange}
                      title="No month-to-date data"
                      description="Record readings in this period to view your month-to-date glucose curve."
                    />
                  </div>
                ) : (
                  <div className="h-[260px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={mtd.dailyBreakdown}
                        margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="4 4"
                          vertical={false}
                          stroke="#E2E8F0"
                        />
                        <ReferenceArea
                          y1={70}
                          y2={140}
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
                        <Tooltip content={<TrendTooltip />} />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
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
            </section>
          )}

          {/* C. Previous Monthly Report */}
          {activeTab === 'monthly' && (
            <section
              aria-label="Previous Monthly Report"
              className="bg-white rounded-[18px] border border-slate-200/80 shadow-card p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-[11px] bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <CalendarClock className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-900">
                      Previous Monthly Report
                    </h2>
                    <p className="text-xs text-slate-500">
                      {monthly?.monthLabel} ({formatReadableDate(monthly?.startDate)}{' '}
                      – {formatReadableDate(monthly?.endDate)})
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {monthlyTir !== null && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {monthlyTir}% In Range
                    </span>
                  )}
                  {monthly?.readings?.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        handleExport(monthly.readings, `monthly-${monthly.month}`)
                      }
                      className="print:hidden h-8 px-2.5 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-500" />
                      CSV
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <ReportMetricTile
                  label="Total Readings"
                  value={monthly?.total ?? 0}
                  icon={Hash}
                  tone="lavender"
                />
                <ReportMetricTile
                  label="Average Reading"
                  value={formatAverage(monthly?.average)}
                  unit="mg/dL"
                  icon={Activity}
                  tone="mint"
                />
                <ReportMetricTile
                  label="Highest Reading"
                  value={monthly?.highest}
                  unit="mg/dL"
                  icon={TrendingUp}
                  tone="coral"
                />
                <ReportMetricTile
                  label="Lowest Reading"
                  value={monthly?.lowest}
                  unit="mg/dL"
                  icon={TrendingDown}
                  tone="neutral"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-xs font-semibold text-slate-500">
                    {monthly?.monthLabel} Daily Average (mg/dL)
                  </p>
                  <div className="print:hidden inline-flex rounded-[9px] bg-slate-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setMonthlyChartMode('line')}
                      className={`px-2.5 py-1 rounded-[7px] text-[11px] font-semibold transition-colors ${
                        monthlyChartMode === 'line'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Line
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthlyChartMode('bar')}
                      className={`px-2.5 py-1 rounded-[7px] text-[11px] font-semibold transition-colors ${
                        monthlyChartMode === 'bar'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Bar
                    </button>
                  </div>
                </div>

                {!monthly?.dailyBreakdown || monthly.dailyBreakdown.length === 0 ? (
                  <div className="rounded-[14px] border border-dashed border-slate-200 bg-slate-50/70">
                    <EmptyState
                      icon={CalendarClock}
                      title={`No readings in ${monthly?.monthLabel || 'previous month'}`}
                      description="No glucose readings were logged during the previous calendar month."
                    />
                  </div>
                ) : (
                  <div className="h-[260px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      {monthlyChartMode === 'line' ? (
                        <LineChart
                          data={monthly.dailyBreakdown}
                          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="4 4"
                            vertical={false}
                            stroke="#E2E8F0"
                          />
                          <ReferenceArea
                            y1={70}
                            y2={140}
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
                          <Tooltip content={<TrendTooltip />} />
                          <Line
                            type="monotone"
                            dataKey="average"
                            name="Daily Average"
                            stroke="#0D9488"
                            strokeWidth={2.5}
                            dot={{ r: 3.5, fill: '#0D9488' }}
                          />
                        </LineChart>
                      ) : (
                        <BarChart
                          data={monthly.dailyBreakdown}
                          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="4 4"
                            vertical={false}
                            stroke="#E2E8F0"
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
                          <Tooltip
                            content={<TrendTooltip />}
                            cursor={{ fill: '#F0FDFA', opacity: 0.7 }}
                          />
                          <Bar
                            dataKey="average"
                            fill="#0D9488"
                            radius={[6, 6, 2, 2]}
                            maxBarSize={28}
                          />
                        </BarChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
