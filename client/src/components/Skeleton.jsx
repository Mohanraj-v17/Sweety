export function StatCardSkeleton() {
  return (
    <div className="bg-white rounded-[18px] border border-[#ECECF4] p-5 shadow-card animate-pulse">
      <div className="flex items-start justify-between">
        <div className="h-4 w-24 bg-[#ECECF4] rounded-md" />
        <div className="h-10 w-10 bg-[#F3F4F8] rounded-[12px]" />
      </div>
      <div className="mt-5 h-8 w-20 bg-[#ECECF4] rounded-md" />
      <div className="mt-3 h-3 w-28 bg-[#F3F4F8] rounded-md" />
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="bg-white rounded-[18px] border border-[#ECECF4] p-6 shadow-card animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <div className="h-5 w-40 bg-[#ECECF4] rounded-md" />
          <div className="h-3.5 w-56 bg-[#F3F4F8] rounded-md" />
        </div>
        <div className="h-7 w-24 bg-[#F3F4F8] rounded-full" />
      </div>
      <div className="h-[260px] w-full bg-[#F8F9FC] rounded-[14px] flex items-end justify-around px-8 pb-6 gap-6">
        <div className="w-12 h-28 bg-[#ECECF4] rounded-t-lg" />
        <div className="w-12 h-44 bg-[#EAE7FB] rounded-t-lg" />
        <div className="w-12 h-36 bg-[#D8F5E8] rounded-t-lg" />
        <div className="w-12 h-32 bg-[#FFE4E1] rounded-t-lg" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 4 }) {
  return (
    <div className="bg-white rounded-[18px] border border-[#ECECF4] p-6 shadow-card animate-pulse">
      <div className="h-5 w-36 bg-[#ECECF4] rounded-md mb-5" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="h-12 w-full bg-[#F8F9FC] rounded-[12px]"
          />
        ))}
      </div>
    </div>
  );
}
