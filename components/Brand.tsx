export function Mark({ className = "h-7 w-[30px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 28" className={className} aria-hidden>
      <path d="M15 26C3 17 1 12 1 8A7 7 0 0 1 15 6A7 7 0 0 1 29 8C29 12 27 17 15 26Z" fill="var(--color-teal)" />
      <path d="M15 9L21 14V20H9V14Z" fill="#fff" />
    </svg>
  );
}

/** The hills and the house Pip lives in. */
export function Scene({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1440 760" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <path d="M0 560C260 480 460 590 760 530S1230 470 1440 540V760H0Z" fill="#C9E6E0" />
      <g fill="#A9D7CE">
        <circle cx="1240" cy="486" r="46" />
        <circle cx="1290" cy="504" r="36" />
        <circle cx="880" cy="516" r="30" />
        <circle cx="846" cy="524" r="22" />
      </g>
      <path d="M1010 372L1112 290L1214 372V540H1010Z" fill="#fff" />
      <path d="M992 384L1112 286L1232 384" fill="none" stroke="#5DB2AA" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1086 540V462C1086 426 1138 426 1138 462V540Z" fill="#8CCFC0" />
      <rect x="1036" y="410" width="34" height="38" rx="6" fill="#FBE3B4" />
      <rect x="1154" y="410" width="34" height="38" rx="6" fill="#FBE3B4" />
      <path d="M0 660C300 590 640 690 940 640S1290 620 1440 650V760H0Z" fill="#8CCFC0" />
    </svg>
  );
}
