import e from './Despegue.module.css'

/** La misma silueta en todas las escenas. Los apoyos caen a la altura 79. */
export function Hormiga() {
  return (
    <svg className={e.hormiga} viewBox="0 0 120 82" width="120" height="82" fill="currentColor"
      overflow="visible" aria-hidden="true" focusable="false">
      <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4.2">
        <path opacity=".64" d="M48 44 38 62 27 79 M56 40 65 59 58 79 M61 38 91 53 103 79" />
        <path d="M47 44 30 60 10 79 M52 41 48 60 42 79 M62 39 80 56 87 79" />
      </g>
      <g transform="translate(14 -69) scale(.16) rotate(36.5)">
        <path d="M347.3 592.1C333.6 460 421.8 381.3 509.8 415.2Q549 431 547.1 472.4C541 544.3 466.4 605.1 362.2 605.5Q349 605.4 347.3 592.1Z" />
        <path d="M550.6 386.8C544.5 330 595 281.5 640.3 292.6C697.1 306.5 680.7 421.4 594.9 428C591.4 461 564 477.1 535.5 470.9C483.6 459.8 500.8 388.1 550.6 386.8Z" />
        <g className={e.cabeza}>
          <g className={e.antenas} stroke="currentColor" strokeWidth="22" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M703 205 749 124 858 100" opacity=".78"/>
            <path d="M666.5 203.4 656.8 95.35 760.1 14.1" />
          </g>
          <path fillRule="evenodd" d="M621.9 291.4C594 228 632.5 186.5 697.2 197.8C750 207.1 789 249.8 802.3 292.4C808.5 318.9 794.4 331.5 763.1 340.6C702.4 356.9 641 328.2 621.9 291.4Z M686.2 247.1C691.1 228 727.3 245.9 723.8 262.2C720.7 282.5 680.9 265.8 686.2 247.1Z" />
        </g>
      </g>
    </svg>
  )
}
