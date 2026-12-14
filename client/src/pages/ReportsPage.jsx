import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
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
} from 'lucide-react';
import toast from 'react-hot-toast';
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

function ReportMetricTile({ label, value, unit = '', icon: Icon, tone = 'lavender' }) {
  const colors = {
    lavender: 'bg-lavender-50 text-lavender-600',
    mint: 'bg-mint-100 text-mint-700',
    coral: 'bg-coral-50 text-coral-600',
    neutral: 'bg-[#F3F4F8] text-ink-muted',
  };

  return (
    <div className="rounded-[14px] border border-[#EFEFF6] bg-[#FAFBFD] p-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink-muted">{label}</span>
        {Icon && (
          <span
            className={`h-7 w-7 rounded-[9px] flex items-center justify-center shrink-0 ${colors[tone]}`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="text-xl sm:text-2xl font-bold text-ink tabular-nums">
          {value !== null && value !== undefined ? value : '—'}
        </span>
        {unit && value !== null && value !== undefined && (
          <span className="text-[11px] font-semibold text-ink-subtle uppercase">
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
    <div className="bg-white rounded-[14px] border border-[#ECECF4] shadow-modal px-4 py-3 text-left">
      <p className="text-xs font-semibold text-ink-muted">
        {formatReadableDate(item.date)}
      </p>
      <p className="mt-1 text-sm font-bold text-ink tabular-nums">
        Avg: {formatAverage(item.average)} mg/dL
      </p>
      <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
        Range: {item.lowest} – {item.highest} mg/dL ({item.total} readings)
      </p>
    </div>
  );
}

export default function ReportsPage() {
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [loading, setLoading] = useState(true);
  const [daily, setDaily] = useState(null);
  const [mtd, setMtd] = useState(null);
  const [monthly, setMonthly] = useState(null);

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

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Header + Date Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            Glucose Analytics &amp; Reports
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Review daily readings, month-to-date progress, and previous month
            trends
          </p>
        </div>

        <div className="w-full sm:w-auto bg-white rounded-[14px] border border-[#ECECF4] shadow-card px-3.5 py-2 flex items-center justify-between sm:justify-start gap-3">
          <label
            htmlFor="report-date-selector"
            className="text-xs font-semibold text-ink-muted whitespace-nowrap flex items-center gap-1.5"
          >
            <Calendar className="h-4 w-4 text-lavender-500" />
            Reference Date
          </label>
          <input
            id="report-date-selector"
            type="date"
            max={getTodayString()}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="h-9 px-2.5 rounded-[10px] border border-[#E2E2EE] text-sm font-semibold text-ink bg-[#FAFBFD] focus:outline-none focus:border-lavender-500 focus:ring-2 focus:ring-lavender-500/20"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      ) : (
        <div className="space-y-6 sm:space-y-7">
          {/* A. Daily Report */}
          <section
            aria-label="Daily Report"
            className="bg-white rounded-[20px] border border-[#ECECF4] shadow-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-[12px] bg-lavender-50 text-lavender-600 flex items-center justify-center shrink-0">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-ink">
                    Daily Report
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Selected Date:{' '}
                    <span className="font-semibold text-ink">
                      {formatReadableDate(daily?.date || selectedDate)}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {dailyTir !== null && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-mint-100 text-mint-700">
                    {dailyTir}% In Range
                  </span>
                )}
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-lavender-50 text-lavender-700">
                  {daily?.total ?? 0} of 4 Slots
                </span>
                {daily?.readings?.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleExport(daily.readings, `daily-${daily.date}`)
                    }
                    className="h-8 px-3 rounded-[10px] border border-[#E2E2EE] bg-white hover:bg-[#F8F9FC] text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5 text-ink-muted" />
                    CSV
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
              <div className="rounded-[14px] border border-dashed border-[#E2E2EE] bg-[#FAFBFD]">
                <EmptyState
                  icon={BarChart3}
                  title="No readings on this date"
                  description={`There are no blood glucose readings recorded for ${formatReadableDate(selectedDate)}.`}
                />
              </div>
            ) : (
              <div className="overflow-x-auto rounded-[14px] border border-[#EFEFF6]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAFBFD] border-b border-[#EFEFF6]">
                      <th className="py-3 px-4 sm:px-5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                        Time Slot
                      </th>
                      <th className="py-3 px-4 sm:px-5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                        Glucose Value
                      </th>
                      <th className="py-3 px-4 sm:px-5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F2F8]">
                    {daily.readings.map((r) => (
                      <tr key={r.id} className="hover:bg-[#FAFBFD]">
                        <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
                          <SlotBadge slot={r.slot} />
                        </td>
                        <td className="py-3.5 px-4 sm:px-5 text-sm font-bold text-ink tabular-nums whitespace-nowrap">
                          {r.value}{' '}
                          <span className="text-xs font-medium text-ink-muted">
                            mg/dL
                          </span>
                        </td>
                        <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
                          <GlucoseStatusBadge value={r.value} slot={r.slot} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* B. Month-to-Date Report & C. Previous Monthly Report */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* B. Month-to-Date Report */}
            <section
              aria-label="Month-to-Date Report"
              className="bg-white rounded-[20px] border border-[#ECECF4] shadow-card p-5 sm:p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-[12px] bg-mint-100 text-mint-700 flex items-center justify-center shrink-0">
                      <CalendarRange className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-ink">
                        Month-to-Date Report
                      </h2>
                      <p className="text-xs text-ink-muted">
                        {formatReadableDate(mtd?.startDate)} –{' '}
                        {formatReadableDate(mtd?.endDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {mtdTir !== null && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-mint-100 text-mint-700">
                        {mtdTir}% In Range
                      </span>
                    )}
                    {mtd?.readings?.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleExport(mtd.readings, `month-to-date-${selectedDate}`)
                        }
                        className="h-8 px-2.5 rounded-[10px] border border-[#E2E2EE] bg-white hover:bg-[#F8F9FC] text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="h-3.5 w-3.5 text-ink-muted" />
                        CSV
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-3">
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
              </div>

              <div className="pt-1">
                <p className="text-xs font-semibold text-ink-muted mb-3">
                  Daily Average Trend (mg/dL)
                </p>
                {!mtd?.dailyBreakdown || mtd.dailyBreakdown.length === 0 ? (
                  <div className="rounded-[14px] border border-dashed border-[#E2E2EE] bg-[#FAFBFD]">
                    <EmptyState
                      icon={CalendarRange}
                      title="No month-to-date data"
                      description="Record readings in this period to view your month-to-date glucose curve."
                    />
                  </div>
                ) : (
                  <div className="h-[220px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={mtd.dailyBreakdown}
                        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="mtdLavender"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#8175E5"
                              stopOpacity={0.28}
                            />
                            <stop
                              offset="95%"
                              stopColor="#8175E5"
                              stopOpacity={0.02}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="4 4"
                          vertical={false}
                          stroke="#EFEFF6"
                        />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatShortChartDate}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#646482', fontSize: 11 }}
                        />
                        <YAxis
                          width={40}
                          domain={['auto', 'auto']}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#9393AE', fontSize: 11 }}
                        />
                        <Tooltip content={<TrendTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="average"
                          stroke="#8175E5"
                          strokeWidth={2.5}
                          fill="url(#mtdLavender)"
                          dot={{ r: 3.5, fill: '#8175E5', strokeWidth: 0 }}
                          activeDot={{ r: 5, fill: '#8175E5' }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </section>

            {/* C. Previous Monthly Report */}
            <section
              aria-label="Previous Monthly Report"
              className="bg-white rounded-[20px] border border-[#ECECF4] shadow-card p-5 sm:p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-[12px] bg-coral-50 text-coral-600 flex items-center justify-center shrink-0">
                      <CalendarClock className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-ink">
                        Previous Monthly Report
                      </h2>
                      <p className="text-xs text-ink-muted">
                        {monthly?.monthLabel} ({formatReadableDate(monthly?.startDate)}{' '}
                        – {formatReadableDate(monthly?.endDate)})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {monthlyTir !== null && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-mint-100 text-mint-700">
                        {monthlyTir}% In Range
                      </span>
                    )}
                    {monthly?.readings?.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleExport(monthly.readings, `monthly-${monthly.month}`)
                        }
                        className="h-8 px-2.5 rounded-[10px] border border-[#E2E2EE] bg-white hover:bg-[#F8F9FC] text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="h-3.5 w-3.5 text-ink-muted" />
                        CSV
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-3">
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
              </div>

              <div className="pt-1">
                <p className="text-xs font-semibold text-ink-muted mb-3">
                  {monthly?.monthLabel} Daily Average (mg/dL)
                </p>
                {!monthly?.dailyBreakdown || monthly.dailyBreakdown.length === 0 ? (
                  <div className="rounded-[14px] border border-dashed border-[#E2E2EE] bg-[#FAFBFD]">
                    <EmptyState
                      icon={CalendarClock}
                      title={`No readings in ${monthly?.monthLabel || 'previous month'}`}
                      description="No glucose readings were logged during the previous calendar month."
                    />
                  </div>
                ) : (
                  <div className="h-[220px] w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={monthly.dailyBreakdown}
                        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="4 4"
                          vertical={false}
                          stroke="#EFEFF6"
                        />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatShortChartDate}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#646482', fontSize: 11 }}
                        />
                        <YAxis
                          width={40}
                          domain={['auto', 'auto']}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: '#9393AE', fontSize: 11 }}
                        />
                        <Tooltip
                          content={<TrendTooltip />}
                          cursor={{ fill: '#F4F3FD', opacity: 0.55 }}
                        />
                        <Bar
                          dataKey="average"
                          fill="#38B287"
                          radius={[6, 6, 2, 2]}
                          maxBarSize={28}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
