import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
} from 'recharts';
import { Activity } from 'lucide-react';
import { SLOT_MAP, TIME_SLOTS, getGlucoseStatus } from '../utils/constants';
import EmptyState from './EmptyState';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  const status = getGlucoseStatus(item.value, item.slot);

  return (
    <div className="bg-white rounded-[14px] border border-[#ECECF4] shadow-modal px-4 py-3 text-left">
      <p className="text-xs font-semibold text-ink-muted">{item.slotLabel}</p>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="text-lg font-bold text-ink tabular-nums">
          {item.value}
        </span>
        <span className="text-xs font-medium text-ink-subtle">mg/dL</span>
      </div>
      <span
        className={`mt-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${status.pillClass}`}
      >
        {status.label}
      </span>
    </div>
  );
}

export default function GlucoseChart({ readings = [], onAddClick }) {
  if (!readings || readings.length === 0) {
    return (
      <div className="bg-white rounded-[18px] border border-[#ECECF4] p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div>
            <h2 className="text-base font-bold text-ink">
              Today&apos;s Glucose Overview
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Daily time-slot readings in mg/dL
            </p>
          </div>
        </div>
        <EmptyState
          icon={Activity}
          title="No readings logged today"
          description="Add your Morning (Fasting) or post-meal reading to visualize your daily blood glucose trend."
          actionLabel={onAddClick ? 'Add First Reading' : undefined}
          onAction={onAddClick}
        />
      </div>
    );
  }

  const chartData = readings.map((r) => {
    const meta = SLOT_MAP[r.slot] || {};
    return {
      ...r,
      shortLabel: meta.shortLabel || r.slot,
      slotLabel: meta.label || r.slotLabel || r.slot,
      color: meta.color || '#8175E5',
    };
  });

  return (
    <div className="bg-white rounded-[18px] border border-[#ECECF4] p-5 sm:p-6 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-bold text-ink">
            Today&apos;s Glucose Overview
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Readings across daily meal slots (mg/dL)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {TIME_SLOTS.map((slot) => (
            <div key={slot.value} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: slot.color }}
                aria-hidden="true"
              />
              <span className="text-xs font-medium text-ink-muted">
                {slot.shortLabel}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="h-[270px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
            barCategoryGap="24%"
          >
            <CartesianGrid
              strokeDasharray="4 4"
              vertical={false}
              stroke="#EFEFF6"
            />
            <XAxis
              dataKey="shortLabel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#646482', fontSize: 12, fontWeight: 500 }}
              dy={6}
            />
            <YAxis
              width={40}
              domain={[40, 'auto']}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#9393AE', fontSize: 12, fontWeight: 500 }}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: '#F4F3FD', opacity: 0.55 }}
            />
            <ReferenceLine
              y={140}
              stroke="#D8F5E8"
              strokeWidth={2}
              strokeDasharray="4 4"
            />
            <Bar dataKey="value" radius={[10, 10, 4, 4]} maxBarSize={56}>
              {chartData.map((entry) => (
                <Cell key={entry.id || entry.slot} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
