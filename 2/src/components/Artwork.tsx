export function Mark() {
  return (
    <svg className="mark" aria-hidden="true" viewBox="0 0 48 48" fill="currentColor">
      <path d="M3 23h37a18.5 18.5 0 0 1-37 0Zm12.5 14h12v6h-12z" />
      <path d="M22 20C12 20 8 15 8 8c9 0 14 4 14 12Zm2 0C23 9 29 4 39 4c0 9-5 16-15 16Z" />
      <path d="m35 28 10-8" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M10 28q1.5 4 6 6" fill="none" stroke="var(--cream)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

const icons = {
  bag: <path d="M5 7h14l1.3 13a1 1 0 0 1-1 1H4.7a1 1 0 0 1-1-1L5 7Zm4 2V6a3 3 0 1 1 6 0v3" />,
  arrow: <path d="M21 12H3m7 7-7-7 7-7" />,
  package: <path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12m-9-5 9 5 9-5M7.5 4.5l9 5v4" />,
  warning: <path d="M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3l8-14ZM12 9v5m0 3v.15" />,
  blades: <path d="M7 5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v13a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V5Zm0 10L17 6m-6 12h2M3 6v11M21 6v11" />,
  bowl: <path d="M2 9h17c0 12-15 13-17 0Zm17 0 3-4M6 17l-1 2m10-2 1 2M6.5 12h.1m3.1 0h.1m3.1 0h.1m-5 2.5h.1m3.1 0h.1" />,
  guard: <path d="M3 15c1 0 1.5-1 2-2 1-4 2.5-6 7-6s6 2 7 6c.5 1 1 2 2 2v2c-4 2-14 2-18 0v-2Zm5-7V6a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 15c5-2 13-2 18 0" />,
  egg: (
    <>
      <path d="M12 2c-4 0-8 8-8 12a8 8 0 1 0 16 0c0-4-4-12-8-12Z" />
      <circle cx="12" cy="14" r="4" />
    </>
  ),
  check: <path d="m5 12 5 5L20 7" />,
};

export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      className="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  );
}
