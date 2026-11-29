type P = { className?: string; strokeWidth?: number };

const base = (className: string | undefined) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  'aria-hidden': true,
});

export function Heart({ className, strokeWidth = 1.7, filled = false }: P & { filled?: boolean }) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 20.2S3.8 15 3.8 9.4A4.4 4.4 0 0 1 12 6.8a4.4 4.4 0 0 1 8.2 2.6c0 5.6-8.2 10.8-8.2 10.8Z" />
    </svg>
  );
}

export function Leaf({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M5 19c-1.4-6.4 3-11.4 12-11.8C17.6 15 13 20 5 19Z" />
      <path d="M5.4 18.6c2.6-3.4 5.4-5.8 9-7.4" />
      <path d="M11 8.4c0-2 1.2-3.4 3.2-4" />
    </svg>
  );
}

export function Cloud({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M7.2 17.5h9.1a3.3 3.3 0 0 0 .3-6.6 4.7 4.7 0 0 0-8.9-1.3 3.6 3.6 0 0 0-.5 7.9Z" />
      <path d="M9.4 20.2h5.4" opacity=".55" />
    </svg>
  );
}

export function Fog({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M4.5 9h11.8M7 12.4h12.2M4.8 15.8h11.6M8.3 19.2h7.4" />
    </svg>
  );
}

export function Cup({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M5.4 9.5h12v4.8a4.6 4.6 0 0 1-4.6 4.6H10a4.6 4.6 0 0 1-4.6-4.6V9.5Z" />
      <path d="M17.4 10.6h1.2a2.2 2.2 0 1 1 0 4.4h-1.2" />
      <path d="M8 5.6c0-.9.9-1.2.9-2.1M11.4 5.6c0-.9.9-1.2.9-2.1" opacity=".6" />
    </svg>
  );
}

export function Moon({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M19.5 14.4A7.8 7.8 0 0 1 9.6 4.5 7.9 7.9 0 1 0 19.5 14.4Z" />
    </svg>
  );
}

export function Sun({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <circle cx="12" cy="12" r="3.9" />
      <path d="M12 3.2v2.1M12 18.7v2.1M20.8 12h-2.1M5.3 12H3.2M18.2 5.8l-1.5 1.5M7.3 16.7l-1.5 1.5M18.2 18.2l-1.5-1.5M7.3 7.3 5.8 5.8" />
    </svg>
  );
}

export function Music({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M9.1 17.4V6.6l8-1.6v10.4" />
      <circle cx="6.7" cy="17.9" r="2.4" />
      <circle cx="14.7" cy="16.2" r="2.4" />
    </svg>
  );
}

export function ChevronLeft({ className, strokeWidth = 1.7 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M14.4 5.6 7.9 12l6.5 6.4" />
    </svg>
  );
}

export function ChevronRight({ className, strokeWidth = 1.7 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M9.6 5.6 16.1 12l-6.5 6.4" />
    </svg>
  );
}

export function Close({ className, strokeWidth = 1.8 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function Download({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M12 4v10.4M7.8 10.6 12 14.8l4.2-4.2" />
      <path d="M5 17.4v1.4a1.2 1.2 0 0 0 1.2 1.2h11.6A1.2 1.2 0 0 0 19 18.8v-1.4" />
    </svg>
  );
}

export function Share({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M12 15.6V4.4M8.2 8 12 4.2 15.8 8" />
      <path d="M5 13.4v5.2A1.4 1.4 0 0 0 6.4 20h11.2a1.4 1.4 0 0 0 1.4-1.4v-5.2" />
    </svg>
  );
}

export function Plane({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M21 3 3.8 10.4l6.6 2.6 2.6 6.6L21 3Z" />
      <path d="M10.4 13 21 3" />
    </svg>
  );
}

export function Send({ className, strokeWidth = 1.7 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M4.5 12 20 5l-3.4 15-5.1-5.6L4.5 12Z" />
      <path d="M11.5 14.4 20 5" />
    </svg>
  );
}

export function Pen({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M15.4 4.6a2 2 0 0 1 2.8 0l1.2 1.2a2 2 0 0 1 0 2.8l-9.2 9.2-4.6 1.4 1.4-4.6 8.4-10Z" />
      <path d="M13.8 6.2 17.8 10.2" />
    </svg>
  );
}

export function WallIcon({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <rect x="3.6" y="4.4" width="7.4" height="6.4" rx="1.4" />
      <rect x="13" y="4.4" width="7.4" height="9.2" rx="1.4" />
      <rect x="3.6" y="13.2" width="7.4" height="6.4" rx="1.4" />
      <rect x="13" y="16" width="7.4" height="3.6" rx="1.4" />
    </svg>
  );
}

export function CalendarIcon({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <rect x="3.8" y="5.4" width="16.4" height="14.4" rx="2.6" />
      <path d="M3.8 9.8h16.4M8.2 3.6v3.4M15.8 3.6v3.4" />
    </svg>
  );
}

export function Person({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <circle cx="12" cy="8.4" r="3.8" />
      <path d="M4.8 20c.7-3.5 3.5-5.6 7.2-5.6s6.5 2.1 7.2 5.6" />
    </svg>
  );
}

export function Lock({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <rect x="5" y="10.4" width="14" height="9.6" rx="2.4" />
      <path d="M8.4 10.4V8a3.6 3.6 0 0 1 7.2 0v2.4" />
    </svg>
  );
}

export function Wind({ className, strokeWidth = 1.6 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M3.6 9h9.2a2.6 2.6 0 1 0-2.6-2.6" />
      <path d="M3.6 13.2h12.8a2.6 2.6 0 1 1-2.6 2.6" />
      <path d="M3.6 17.4h5.8" />
    </svg>
  );
}

export function Sparkle({ className, strokeWidth = 1.5 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M12 4.2l1.7 4.4 4.4 1.7-4.4 1.7L12 16.4l-1.7-4.4L5.9 10.3l4.4-1.7L12 4.2Z" />
      <path d="M18.4 16.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" opacity=".7" />
    </svg>
  );
}

export function Threads({ className, strokeWidth = 1.5 }: P) {
  return (
    <svg {...base(className)} strokeWidth={strokeWidth}>
      <path d="M16.4 8.6c-.9-1.5-2.4-2.4-4.4-2.4-3.4 0-5.5 2.6-5.5 5.8s2.1 5.8 5.5 5.8c3 0 5-1.7 5-4.1 0-2.2-1.6-3.6-4-3.6-2 0-3.2.9-3.2 2.3 0 1.2.9 2 2.2 2 1 0 1.7-.5 2-1.4" />
      <path d="M20.6 11.7c0-4.5-3.6-7.7-8.6-7.7-5.3 0-8.9 3.6-8.9 8.4 0 4.8 3.5 8 8.7 8 2.2 0 4-.5 5.4-1.5" opacity=".55" />
    </svg>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <path
        d="M6.5 25V14.2C6.5 9.4 10.7 5.6 16 5.6s9.5 3.8 9.5 8.6V25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="16" cy="11.6" r="2.1" fill="currentColor" opacity=".75" />
      <path
        d="M11.4 25c0-3.4 1.4-6.2 3.6-8.4"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity=".8"
      />
      <path
        d="M20.2 17.6c1.6 0 2.9 1.2 2.9 2.7 0 1.9-2.4 3.6-2.9 4-.5-.4-2.9-2.1-2.9-4 0-1.5 1.3-2.7 2.9-2.7Z"
        fill="currentColor"
        opacity=".85"
      />
    </svg>
  );
}

export function Flower({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M12 7.4v9.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M12 13.4c-2.8 0-4.4-1.4-4.4-3.6 2.6 0 4.4 1.2 4.4 3.6Z" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 11.2c2.6 0 4.2-1.3 4.2-3.5-2.5 0-4.2 1.2-4.2 3.5Z" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="16.8" r="1.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}
