/**
 * Small inline icons, drawn in `currentColor` so the caller sets the colour
 * (navy `text-accent` or `text-gold`). Replaces emoji, which render
 * differently on every platform.
 */

type IconProps = { className?: string };

/** Candle with a flame — candle lighting. */
export function CandleIcon({ className = "size-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2.5c1.6 1.7 2.4 3 2.4 4a2.4 2.4 0 0 1-4.8 0c0-1 .8-2.3 2.4-4Z" fill="currentColor" stroke="none" />
      <rect x="9.25" y="9" width="5.5" height="10.5" rx="1.4" />
      <path d="M6.5 19.5h11" />
    </svg>
  );
}

/** Three stars — nightfall, havdalah. */
export function StarsIcon({ className = "size-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M8 3.5l1.05 2.62L11.7 7.2 9.05 8.27 8 10.9 6.95 8.27 4.3 7.2l2.65-1.08L8 3.5Z" />
      <path d="M16.5 9l.8 1.95 2 .8-2 .82-.8 1.93-.8-1.93-2-.82 2-.8.8-1.95Z" />
      <path d="M11 15.5l.65 1.6 1.65.65-1.65.67-.65 1.58-.65-1.58-1.65-.67 1.65-.65.65-1.6Z" />
    </svg>
  );
}

/** Phone with an arrow into it — add to home screen. */
export function InstallIcon({ className = "size-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="2.75" width="12" height="18.5" rx="2.5" />
      <path d="M10.75 18.5h2.5" />
      <path d="M12 7v6.5m0 0 2.25-2.25M12 13.5l-2.25-2.25" />
    </svg>
  );
}
