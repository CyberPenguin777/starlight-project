interface TikTokIconProps {
  size?: number;
  className?: string;
}

/** Ícono minimalista de nota musical equivalente al glifo de TikTok. */
export function TikTokIcon({ size = 16, className = "" }: TikTokIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}
