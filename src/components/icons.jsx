const base = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

export const ArrowRight = ({ size = 20 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const ArrowLeft = ({ size = 18 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <path d="M15 6l-6 6 6 6" />
  </svg>
);

export const External = ({ size = 13 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.6">
    <path d="M7 17L17 7M8 7h9v9" />
  </svg>
);

export const Pencil = ({ size = 18 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2">
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    <path d="M13 7l4 4" />
  </svg>
);

export const Trash = ({ size = 18 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2">
    <path d="M4 7h16" />
    <path d="M10 11v6M14 11v6" />
    <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
    <path d="M9 7V4h6v3" />
  </svg>
);

export const Plus = ({ size = 20 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const Close = ({ size = 20 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const Share = ({ size = 16 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.2">
    <path d="M12 3v12M7 8l5-5 5 5" />
    <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
  </svg>
);
