const BASE = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const Icons = {
  arrowRight: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  arrowUpRight: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`,
  arrowDown: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>`,
  arrowLeft: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`,
  sparkle: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 19l-1.9-6.4L4 10.7l6.1-1.9z"/></svg>`,
  trend: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>`,
  cog: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  infinity: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/></svg>`,
  hand: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-5.9-2.5L3.3 16a2 2 0 0 1 2.9-2.8L8 15"/></svg>`,
  lock: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  search: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/></svg>`,
  volume: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  close: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  diamond: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 3l8 9-8 9-8-9z"/></svg>`,
  alert: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 3l9 16H3z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>`,
  arrowsHorizontal: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/><path d="M3 12h18"/></svg>`,
  shield: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3Z"/><path d="m9.5 12 1.8 1.8 3.7-3.8"/></svg>`,
  eye: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  eyeOff: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M3 3l18 18"/><path d="M10.6 10.6a2.5 2.5 0 0 0 3.4 3.4"/><path d="M9.9 5.2A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.3"/><path d="M6.6 6.6C4 8.3 2 12 2 12s3.5 7 10 7c1.6 0 3-.3 4.3-.9"/></svg>`,
  check: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m5 12 5 5L20 7"/></svg>`,
  copy: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect x="9" y="9" width="11" height="11" rx="1"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>`,
  key: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
  mail: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 7 9 6 9-6"/></svg>`,
  logout: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>`,
  plus: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 5v14"/><path d="M5 12h14"/></svg>`,
  download: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M4 19h16"/></svg>`,
  mapPin: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z"/><circle cx="12" cy="11" r="2.2"/></svg>`,
  layers: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m12 3 9 4.5-9 4.5-9-4.5Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/></svg>`,
  graduation: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m2 10 10-5 10 5-10 5Z"/><path d="M6 12.5v4.5c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 10v5"/></svg>`,
  award: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="9" r="5"/><path d="M9 13.5 8 21l4-2 4 2-1-7.5"/></svg>`,
  code: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m8 8-5 4 5 4"/><path d="m16 8 5 4-5 4"/><path d="m13.5 5-3 14"/></svg>`,
  cpu: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M9.5 7V4M14.5 7V4M9.5 20v-3M14.5 20v-3M7 9.5H4M7 14.5H4M20 9.5h-3M20 14.5h-3"/></svg>`,
  box3d: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><path d="m4 7.5 8 4.5 8-4.5"/><path d="M12 12v9"/></svg>`,
  globe: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13 13 0 0 1 0 18"/><path d="M12 3a13 13 0 0 0 0 18"/></svg>`,
  layout: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9h18"/><path d="M9 9v11"/></svg>`,
  rocket: (cls = 'ico') =>
    `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>`,
};
