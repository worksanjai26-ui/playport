/** Green circle that pops in, then a checkmark that draws itself. */
export function CheckmarkDraw({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" aria-hidden className="mx-auto">
      <circle className="check-circle" cx="26" cy="26" r="25" fill="#059669" />
      <path
        className="check-path"
        d="M15 27l7 7 15-15"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
