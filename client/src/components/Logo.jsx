import { Link } from 'react-router-dom';

export default function Logo({ to = '/', size = 'md', showTagline = false, light = false }) {
  const iconBox =
    size === 'lg' ? 'h-11 w-11 rounded-[14px]' : 'h-9 w-9 rounded-[11px]';
  const textSize = size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <Link
      to={to}
      className="inline-flex items-center gap-3 focus:outline-none group"
    >
      <span
        className={`${iconBox} bg-gradient-to-br from-teal-600 to-emerald-500 flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-[1.03] shrink-0`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5 text-white"
          aria-hidden="true"
        >
          <path
            d="M12 2.75C12 2.75 6.25 9.35 6.25 13.75C6.25 16.93 8.82 19.5 12 19.5C15.18 19.5 17.75 16.93 17.75 13.75C17.75 9.35 12 2.75 12 2.75Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.75 14H10.35L11.4 11.75L12.75 15.75L13.75 14H15.25"
            stroke="#CCFBF1"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`${textSize} font-bold tracking-tight ${
            light ? 'text-white' : 'text-slate-900'
          }`}
        >
          Sweety
        </span>
        {showTagline && (
          <span
            className={`text-[11px] font-medium mt-1 ${
              light ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Glucose Intelligence
          </span>
        )}
      </span>
    </Link>
  );
}
