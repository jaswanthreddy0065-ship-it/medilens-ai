interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#0F172A" />
        <circle cx="14.5" cy="14.5" r="7" stroke="#38BDF8" strokeWidth="2.2" />
        <path
          d="M10.5 14.5H12.7L14 11.8L15.6 17L16.9 14.5H18.5"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 20L24.5 24.5"
          stroke="#06B6D4"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-semibold tracking-tight text-slate-900 text-lg">
        MediLens AI
      </span>
    </span>
  );
}
