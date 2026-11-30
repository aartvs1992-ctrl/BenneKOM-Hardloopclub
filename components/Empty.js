// Vriendelijke lege staat: kleine tekening, korte tekst en één duidelijke actie
const ART = {
  photos: (
    <g>
      <rect x="30" y="34" width="62" height="52" rx="6" transform="rotate(-8 61 60)" fill="var(--surface)" stroke="var(--line)" strokeWidth="2" />
      <g transform="rotate(6 70 62)">
        <rect x="40" y="30" width="64" height="58" rx="6" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2.4" />
        <rect x="46" y="36" width="52" height="38" rx="3" fill="color-mix(in srgb,var(--gold) 18%,var(--surface))" />
        <circle cx="86" cy="45" r="5" fill="var(--gold)" />
        <path d="M46 70l14-14 10 10 8-7 20 15v0H46z" fill="var(--navy)" opacity=".85" />
      </g>
    </g>
  ),
  calendar: (
    <g>
      <rect x="32" y="30" width="72" height="62" rx="9" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2.4" />
      <path d="M32 46h72" stroke="var(--ink)" strokeWidth="2.4" />
      <path d="M50 24v12M86 24v12" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" />
      <g fill="var(--line)"><rect x="42" y="54" width="10" height="9" rx="2" /><rect x="58" y="54" width="10" height="9" rx="2" /><rect x="74" y="54" width="10" height="9" rx="2" /><rect x="42" y="69" width="10" height="9" rx="2" /><rect x="58" y="69" width="10" height="9" rx="2" /></g>
      <rect x="74" y="69" width="10" height="9" rx="2" fill="var(--gold)" />
      <path d="M96 76l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="var(--gold)" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
    </g>
  ),
  run: (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 88c18-2 22-20 40-22s22 14 44-6" stroke="var(--line)" strokeWidth="6" />
      <path d="M22 88c18-2 22-20 40-22s22 14 44-6" stroke="var(--gold)" strokeWidth="2.4" strokeDasharray="2 7" />
      <path d="M106 60V28" stroke="var(--ink)" strokeWidth="2.4" />
      <path d="M106 29h20l-5 7 5 7h-20" fill="var(--gold)" stroke="var(--ink)" strokeWidth="2.4" />
      <circle cx="22" cy="88" r="5" fill="var(--navy)" />
    </g>
  ),
};

export default function Empty({ art = 'run', title, children, action }) {
  return (
    <div className="panel empty-state">
      <svg className="empty-art" viewBox="0 0 136 112" width="136" height="112" aria-hidden="true">
        <circle cx="68" cy="60" r="48" fill="var(--soft)" />
        {ART[art]}
      </svg>
      {title && <h3>{title}</h3>}
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  );
}
