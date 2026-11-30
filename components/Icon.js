// Eén set strakke lijn-iconen in de stijl van de tabbalk (in plaats van emoji).
// Gebruik: <Icon name="check" /> — schaalt mee met de tekst en neemt de tekstkleur over.
const P = {
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  clap: <g><path d="M12.5 9.6l-2.6-2.6a1.4 1.4 0 0 1 2-2l4.6 4.6c1.8 1.8 2 5.2-.3 7.5s-5.6 2.2-7.6.2l-3.8-3.8a1.4 1.4 0 0 1 2-2l1.6 1.6M8.6 13.6l-2.9-2.9a1.4 1.4 0 0 1 2-2l3 3M10.7 11.7L6.9 7.9a1.4 1.4 0 0 1 2-2l4 4" /><path d="M15.4 2.6l.5 1.8M18.9 4.1l-1.2 1.4M20.6 7.4l-1.8.4" /></g>,
  sun: <g><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></g>,
  cloud: <path d="M7 18.5h10a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 18.5z" />,
  cloudsun: <g><path d="M8.5 5.2a3.6 3.6 0 0 1 5.4 2.2M5 9.5H3.5M6.4 4.9l-1-1M11 2.5v1.3" /><path d="M8 20h9a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.6 1.3A3 3 0 0 0 8 20z" /></g>,
  rain: <g><path d="M7 15h10a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 15z" /><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5" /></g>,
  snow: <g><path d="M7 14h10a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 14z" /><path d="M8 18h.01M12 17.5h.01M16 18h.01M10 21h.01M14 21h.01" strokeWidth="2.6" /></g>,
  wind: <path d="M3 9h11a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 17h7" />,
  drop: <path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z" />,
  moon: <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" />,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />,
  calendar: <g><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></g>,
  home: <path d="M3.5 11L12 4l8.5 7v8.5a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z" />,
  pin: <g><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></g>,
  route: <g><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7" /></g>,
  camera: <g><path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.3" r="3.5" /></g>,
  thumb: <g><path d="M7.5 10.5v9.5H4.5a1 1 0 0 1-1-1v-7.5a1 1 0 0 1 1-1z" /><path d="M7.5 10.5L11 3.5a2.3 2.3 0 0 1 2.3 2.6l-.6 3.4h5.6a2 2 0 0 1 2 2.4l-1.3 6.3a2.2 2.2 0 0 1-2.2 1.8H7.5" /></g>,
  trophy: <g><path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z" /><path d="M7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4M12 13.5V17M8.5 20.5h7M9.5 17h5v3.5h-5z" /></g>,
  lock: <g><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></g>,
  bell: <g><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></g>,
  tag: <g><path d="M3.5 12.3V4.5a1 1 0 0 1 1-1h7.8l8.2 8.2a1.2 1.2 0 0 1 0 1.7l-7.1 7.1a1.2 1.2 0 0 1-1.7 0z" /><circle cx="8" cy="8" r="1.4" /></g>,
  users: <g><circle cx="9" cy="8" r="3.3" /><path d="M2.5 19.5c0-3.4 2.9-5.5 6.5-5.5s6.5 2.1 6.5 5.5M16 4.8a3.2 3.2 0 0 1 0 6.2M17.8 14.3c2.3.6 3.7 2.4 3.7 5.2" /></g>,
  crown: <path d="M3.5 8l4.3 3.5L12 5l4.2 6.5L20.5 8l-1.8 10.5H5.3z" />,
  send: <path d="M4 12l16-8-6 16-2.6-6.6z M11.4 13.4L20 4" />,
  flag: <g><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" /></g>,
  sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />,
  warn: <g><path d="M12 4l9 16H3z" /><path d="M12 10v4.5M12 17.5v.1" /></g>,
  medal: <g><circle cx="12" cy="14.5" r="5.5" /><path d="M8.5 9.8L6 3.5h4l2 4.5 2-4.5h4l-2.5 6.3" /></g>,
  stopwatch: <g><circle cx="12" cy="13.5" r="7" /><path d="M12 13.5V9.5M10 3h4M18.5 7l1.5-1.5" /></g>,
  gauge: <g><path d="M4 17a8 8 0 1 1 16 0" /><path d="M12 17l4-5" /></g>,
  chat: <path d="M4.5 5h15a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H9.5l-5 4z" />,
  news: <g><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M7.5 8.5h9M7.5 12h9M7.5 15.5h5" /></g>,
  book: <g><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" /></g>,
  shirt: <path d="M8.5 3.5L4 6l1.8 4.3 2.2-1v11.2h8V9.3l2.2 1L20 6l-4.5-2.5a3.5 3.5 0 0 1-7 0z" />,
  singlet: <path d="M8.5 3.5v2.5a3.5 3.5 0 0 0 7 0V3.5h2.5v5l-1.5 2v10h-9v-10L6 8.5v-5z" />,
  external: <g><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></g>,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20z" />,
  plus: <path d="M12 5v14M5 12h14" />,
};
const FILLED = new Set(['star']);

export default function Icon({ name, size = '1.1em', fill, className = '', style, label }) {
  const p = P[name];
  if (!p) return null;
  const solid = fill ?? FILLED.has(name);
  return (
    <svg className={'icon ' + className} viewBox="0 0 24 24" width={size} height={size} aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined}
      style={{ fill: solid ? 'currentColor' : 'none', ...style }}>{p}</svg>
  );
}
