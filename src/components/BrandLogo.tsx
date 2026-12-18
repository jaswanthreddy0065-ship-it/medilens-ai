interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 34 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="34" height="34" rx="10" fill="#0B4F4A" />
        <rect x="0.75" y="0.75" width="32.5" height="32.5" rx="9.25" stroke="#14B8A6" strokeOpacity="0.35" />
        {/* Medical cross subtle frame + vital pulse */}
        <path
          d="M17 6.5V10.5M17 23.5V27.5M6.5 17H9.5M24.5 17H27.5"
          stroke="#5EEAD4"
          strokeOpacity="0.55"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="17" cy="17" r="7.2" stroke="#99F6E4" strokeWidth="1.75" />
        <path
          d="M11.6 17H14L15.4 13.7L17.4 20.3L18.9 17H22.4"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-bold tracking-tight text-[#0F2927] text-lg">
        MediLens AI
      </span>
    </span>
  );
}
