export default function BrandLogo({ size = 'md', showWordmark = true, inverted = false }) {
  const boxSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-sm' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={`${boxSize} shrink-0`}
        aria-hidden="true"
      >
        <rect
          width="64"
          height="64"
          rx="16"
          fill={inverted ? '#0D9488' : '#0F172A'}
        />
        <path
          d="M12 22a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v5a5 5 0 0 0 0 10v5a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6v-5a5 5 0 0 0 0-10v-5Z"
          fill={inverted ? '#0F172A' : '#0D9488'}
        />
        <rect x="20" y="24" width="7" height="7" rx="1.5" fill="#F8FAFC" />
        <rect x="37" y="24" width="7" height="7" rx="1.5" fill="#F8FAFC" />
        <rect x="20" y="34" width="7" height="7" rx="1.5" fill="#F8FAFC" />
        <rect x="30" y="27" width="4" height="4" rx="1" fill="#0F172A" />
        <rect x="30" y="34" width="4" height="7" rx="1" fill="#F8FAFC" />
        <rect x="37" y="34" width="7" height="3" rx="1" fill="#F8FAFC" />
        <rect x="37" y="39" width="3" height="2" rx="0.5" fill="#0F172A" />
        <rect x="41" y="39" width="3" height="2" rx="0.5" fill="#F8FAFC" />
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-bold tracking-tight ${textSize} ${
            inverted ? 'text-white' : 'text-slate-900'
          }`}
        >
          pass<span className="text-teal-600">-</span>me
        </span>
      )}
    </span>
  );
}
