export function PhpLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <ellipse cx="16" cy="16" rx="14.5" ry="9.5" fill="#777BB4" fillOpacity="0.22" stroke="#8892BF" strokeWidth="1.6" />
      <text x="16" y="19.5" textAnchor="middle" fill="#A5B4FC" fontSize="9.5" fontWeight="800" fontFamily="monospace">
        PHP
      </text>
    </svg>
  );
}

export function LaravelLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <path
        d="M5 10.5L11.5 7L18 10.5V17.5L24.5 14L27.5 15.8V21.5L18 26.8L5 19.6V10.5Z"
        stroke="#FF2D20"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="#FF2D20"
        fillOpacity="0.16"
      />
      <path d="M5 10.5L11.5 14L18 10.5M11.5 14V23.2M18 17.5L24.5 21" stroke="#FF2D20" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function MySqlLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <ellipse cx="16" cy="9" rx="10" ry="4" fill="#00758F" fillOpacity="0.28" stroke="#38BDF8" strokeWidth="1.6" />
      <path d="M6 9V23C6 25.2 10.5 27 16 27C21.5 27 26 25.2 26 23V9" stroke="#38BDF8" strokeWidth="1.6" />
      <path d="M6 16C6 18.2 10.5 20 16 20C21.5 20 26 18.2 26 16" stroke="#F59E0B" strokeWidth="1.6" />
    </svg>
  );
}

export function PostgresLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <path
        d="M9 12.5C9 8.5 12 6 16 6C20 6 23 8.5 23 12.5C23 16 21 19 19 20.5V25C19 26.2 17.8 27 16.5 26.5C15.5 26 15.5 24.5 15.5 22.5H13.5C11 22.5 9 18 9 12.5Z"
        fill="#336791"
        fillOpacity="0.3"
        stroke="#60A5FA"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="13.5" cy="12.5" r="1.3" fill="#93C5FD" />
      <path d="M23 11.5C25.5 11.5 26.5 14 25.5 16.5C24.8 18.2 23 18.8 21.5 18.5" stroke="#60A5FA" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function SqlServerLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <rect x="5" y="6" width="22" height="6" rx="2" fill="#EF4444" fillOpacity="0.22" stroke="#F87171" strokeWidth="1.6" />
      <rect x="5" y="13.5" width="22" height="6" rx="2" fill="#EF4444" fillOpacity="0.16" stroke="#F87171" strokeWidth="1.6" />
      <rect x="5" y="21" width="22" height="5.5" rx="2" fill="#EF4444" fillOpacity="0.12" stroke="#F87171" strokeWidth="1.6" />
      <circle cx="9.5" cy="9" r="1" fill="#FCA5A5" />
      <circle cx="9.5" cy="16.5" r="1" fill="#FCA5A5" />
      <circle cx="9.5" cy="23.8" r="1" fill="#FCA5A5" />
    </svg>
  );
}

export function SupabaseLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <path
        d="M17.8 5L7.5 17.8H16.2L14.2 27L24.5 14.2H15.8L17.8 5Z"
        fill="#3ECF8E"
        fillOpacity="0.28"
        stroke="#3ECF8E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function JavaScriptLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <rect x="4" y="4" width="24" height="24" rx="5" fill="#F7DF1E" fillOpacity="0.2" stroke="#FACC15" strokeWidth="1.6" />
      <text x="17.5" y="22.5" textAnchor="middle" fill="#FDE047" fontSize="12" fontWeight="800" fontFamily="monospace">
        JS
      </text>
    </svg>
  );
}

export function TailwindLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <path
        d="M8.5 14.5C9.5 10.5 12 9 15.5 9.8C17.5 10.3 18.6 11.7 20 13C21.5 14.3 23 14.8 25 13.8C24 17.8 21.5 19.3 18 18.5C16 18 14.9 16.6 13.5 15.3C12 14 10.5 13.5 8.5 14.5Z"
        fill="#38BDF8"
        fillOpacity="0.3"
        stroke="#38BDF8"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 21C6.5 17 9 15.5 12.5 16.3C14.5 16.8 15.6 18.2 17 19.5C18.5 20.8 20 21.3 22 20.3C21 24.3 18.5 25.8 15 25C13 24.5 11.9 23.1 10.5 21.8C9 20.5 7.5 20 5.5 21Z"
        fill="#38BDF8"
        fillOpacity="0.22"
        stroke="#38BDF8"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HtmlCssLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <path d="M6 6H26L24.2 24L16 26.8L7.8 24L6 6Z" fill="#F97316" fillOpacity="0.2" stroke="#FB923C" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M11 11.5H21L20.4 16H11.8L12.2 20L16 21.2L19.8 20L20.1 17.5" stroke="#FDBA74" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CSharpLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <polygon points="16,4 27,10 27,22 16,28 5,22 5,10" fill="#9333EA" fillOpacity="0.24" stroke="#C084FC" strokeWidth="1.7" strokeLinejoin="round" />
      <text x="16" y="19.5" textAnchor="middle" fill="#E9D5FF" fontSize="10.5" fontWeight="800" fontFamily="monospace">
        C#
      </text>
    </svg>
  );
}

export function GitLogo({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <rect x="6" y="6" width="20" height="20" rx="4" transform="rotate(45 16 16)" fill="#F05032" fillOpacity="0.22" stroke="#FB7185" strokeWidth="1.6" />
      <circle cx="16" cy="11.5" r="2" fill="#FDA4AF" />
      <circle cx="16" cy="20.5" r="2" fill="#FDA4AF" />
      <circle cx="20.5" cy="16" r="2" fill="#FDA4AF" />
      <path d="M16 13.5V18.5M17.5 13L19 14.5" stroke="#FDA4AF" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
