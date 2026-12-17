import {
  siAndroidstudio,
  siBlender,
  siClaude,
  siCloudflare,
  siCloudinary,
  siFacebook,
  siFirebase,
  siHostinger,
  siHtml5,
  siInstagram,
  siJavascript,
  siMeta,
  siMongodb,
  siN8n,
  siNextdotjs,
  siReact,
  siTailwindcss,
  siVercel,
} from 'simple-icons';

interface ToolLogo {
  name: string;
  color: string;
  svg: string;
  key?: string;
}

const siSvg = (icon: { path: string }, name: string): string =>
  `<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true" role="img" data-brand="${name}"><path d="${icon.path}"/></svg>`;

const customSvg = (inner: string, name: string): string =>
  `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" aria-hidden="true" role="img" data-brand="${name}">${inner}</svg>`;

// Multi-color official Google G (monochrome currentColor at rest, 4-color on hover)
const GOOGLE_SVG = customSvg(
  `<path class="c-fill" style="--c:#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
   <path class="c-fill" style="--c:#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
   <path class="c-fill" style="--c:#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
   <path class="c-fill" style="--c:#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>`,
  'Google'
);

// Custom crisp geometric brand/discipline marks for symbols removed/not in simple-icons
const LINKEDIN_SVG = customSvg(
  `<rect x="2.5" y="2.5" width="19" height="19" rx="3.2" stroke="currentColor" stroke-width="1.7"/>
   <circle cx="7.4" cy="7.6" r="1.35" fill="currentColor"/>
   <path d="M6.2 10.6v7h2.4v-7H6.2Zm4.6 0v7h2.4v-3.7c0-1 .55-1.75 1.55-1.75s1.45.65 1.45 1.75v3.7h2.4v-4.2c0-2.1-1.15-3.1-2.8-3.1-1.2 0-2.05.55-2.6 1.3v-1h-2.4Z" fill="currentColor"/>`,
  'LinkedIn'
);

const OOP_SVG = customSvg(
  `<path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/>
   <path d="m4 7 8 4.5L20 7M12 11.5v10" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
   <circle cx="12" cy="11.5" r="2.1" fill="currentColor"/>`,
  'OOP'
);

const VSCODE_SVG = customSvg(
  `<path d="M17.2 2.6 21 4.4v15.2l-3.8 1.8L8.4 13.4l-4 3-1.9-1 4.1-3.4-4.1-3.4 1.9-1 4 3 8.8-8Zm-.2 4.6-5.2 4.8 5.2 4.8V7.2Z" fill="currentColor"/>`,
  'VS Code'
);

const ANTIGRAVITY_SVG = customSvg(
  `<path class="c-fill" style="--c:#60A5FA" d="M12 3.2 18.8 19.5h-2.7l-1.5-3.7H9.4l-1.5 3.7H5.2L12 3.2Zm0 5.3-1.8 4.7h3.6L12 8.5Z"/>
   <path class="c-stroke" style="--c:#38BDF8" d="M3.5 14.5c2.2-3.4 14.8-4.8 17.2-1.4" stroke-width="1.5" stroke-linecap="round"/>`,
  'Antigravity'
);

const CHATGPT_SVG = customSvg(
  `<path d="M10.4 3.4a4.2 4.2 0 0 1 7.2 2.5 4.2 4.2 0 0 1 2.7 6.9 4.2 4.2 0 0 1-1.9 7.4 4.2 4.2 0 0 1-6.9 1.6 4.2 4.2 0 0 1-7.4-2 4.2 4.2 0 0 1-1.7-7 4.2 4.2 0 0 1 2.1-7.3A4.2 4.2 0 0 1 10.4 3.4Z" stroke="currentColor" stroke-width="1.5"/>
   <polygon points="12,8.1 15.4,10.1 15.4,13.9 12,15.9 8.6,13.9 8.6,10.1" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>
   <path d="M12 8.1V3.8M15.4 10.1l3.6-2.1M15.4 13.9l3.6 2.1M12 15.9v4.2M8.6 13.9 5 16M8.6 10.1 5 8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>`,
  'ChatGPT'
);

const AUTOMATIONS_SVG = customSvg(
  `<circle cx="6.2" cy="6.5" r="2.3" stroke="currentColor" stroke-width="1.6"/>
   <circle cx="17.8" cy="6.5" r="2.3" stroke="currentColor" stroke-width="1.6"/>
   <circle cx="12" cy="17.5" r="2.5" stroke="currentColor" stroke-width="1.6"/>
   <path d="M8.5 6.5h7M7.4 8.5l3.5 6.8M16.6 8.5l-3.5 6.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  'Automations'
);

const AWS_SVG = customSvg(
  `<path class="c-fill" style="--c:#FFFFFF" d="M4.2 12.2 6 6.2h1.5l1.8 6H8l-.4-1.4H5.9l-.4 1.4H4.2Zm2-2.6h1.1l-.55-1.9-.55 1.9Zm3.6 2.6L8.7 6.2H10l.65 4 1-4h1.1l1 4 .65-4h1.3l-1.1 6h-1.4l-.95-3.9-.95 3.9H9.8Zm6.3-1.2.9-.9c.45.45 1 .7 1.65.7.6 0 .95-.2.95-.55 0-.35-.35-.5-1.1-.7-1.15-.3-1.95-.75-1.95-1.75 0-1.05.95-1.75 2.15-1.75.85 0 1.65.25 2.25.8l-.85.9c-.45-.35-.9-.55-1.4-.55-.5 0-.8.2-.8.5 0 .35.35.5 1.15.7 1.15.3 1.9.75 1.9 1.75 0 1.1-.95 1.8-2.25 1.8-.95 0-1.9-.35-2.6-1.05Z"/>
   <path class="c-stroke" style="--c:#FF9900" d="M3.5 16.2c4.8 3.2 11.4 3.4 16.6.4m-1.7-.7 2.2.2-.8 2.1" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  'AWS'
);

const CICD_SVG = customSvg(
  `<path d="M18.18 8c5.1 0 5.1 8 0 8-5.1 0-7.13-8-12.74-8-4.58 0-4.58 8 0 8 5.61 0 7.64-8 12.74-8Z" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
   <path d="m14.8 8.3 2.5-.6-1.3 2.2M9.2 15.7l-2.5.6 1.3-2.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  'CI/CD'
);

const FLOW_AI_SVG = customSvg(
  `<path d="M3.5 9.5c3.2-4 6.4-4 9 0s5.8 4 8.5 0" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
   <path d="M3.5 15c3.2-4 6.4-4 9 0s5.8 4 8.5 0" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" opacity="0.65"/>`,
  'Flow AI'
);

const SORA_AI_SVG = customSvg(
  `<circle cx="12" cy="12" r="8.2" stroke="currentColor" stroke-width="1.6"/>
   <path d="M12 3.8c2.6 2.8 2.6 13.6 0 16.4M4.8 8.2c4.4-1.4 10-1.4 14.4 0M4.8 15.8c4.4 1.4 10 1.4 14.4 0" stroke="currentColor" stroke-width="1.35"/>`,
  'Sora AI'
);

const PHOTOSHOP_SVG = customSvg(
  `<rect class="c-box" style="--bg:#001E36;--c:#31A8FF" x="2.5" y="2.5" width="19" height="19" rx="3.4" stroke-width="1.65"/>
   <path class="c-fill" style="--c:#31A8FF" d="M7.2 16.2V7.8h3c1.85 0 3 1 3 2.75 0 1.7-1.15 2.75-3 2.75H8.8v2.9H7.2Zm1.6-4.3h1.35c.9 0 1.45-.48 1.45-1.35s-.55-1.35-1.45-1.35H8.8v2.7Zm5.2 2.95.85-1.1c.55.45 1.15.7 1.75.7.65 0 1-.25 1-.62 0-.4-.4-.55-1.2-.78-1.1-.3-1.85-.8-1.85-1.85 0-1.1.9-1.85 2.15-1.85.85 0 1.55.28 2.1.78l-.8 1.08c-.45-.35-.9-.55-1.32-.55-.5 0-.82.22-.82.55 0 .35.35.5 1.15.72 1.12.3 1.92.8 1.92 1.88 0 1.18-.95 1.95-2.32 1.95-.95 0-1.88-.35-2.66-1.02Z"/>`,
  'Photoshop'
);

const PREMIERE_SVG = customSvg(
  `<rect class="c-box" style="--bg:#00005B;--c:#9999FF" x="2.5" y="2.5" width="19" height="19" rx="3.4" stroke-width="1.65"/>
   <path class="c-fill" style="--c:#9999FF" d="M7.3 16.2V7.8h3c1.85 0 3 1 3 2.75 0 1.7-1.15 2.75-3 2.75H8.9v2.9H7.3Zm1.6-4.3h1.35c.9 0 1.45-.48 1.45-1.35s-.55-1.35-1.45-1.35H8.9v2.7Zm5.7 4.3v-6.1h1.5v.95c.35-.65.95-1.08 1.85-1.08h.4v1.55h-.52c-1 0-1.63.58-1.63 1.73v2.95h-1.6Z"/>`,
  'Premiere Pro'
);

const EXCEL_SVG = customSvg(
  `<rect x="3.5" y="3" width="17" height="18" rx="2" stroke="currentColor" stroke-width="1.6"/>
   <path d="M3.5 9h17M3.5 15h17M12 3v18" stroke="currentColor" stroke-width="1.3" opacity="0.4"/>
   <path d="m7.2 8.2 4.6 7.6m0-7.6-4.6 7.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
  'Excel'
);

const WORD_SVG = customSvg(
  `<rect x="3.5" y="3" width="17" height="18" rx="2" stroke="currentColor" stroke-width="1.6"/>
   <path d="M13.5 8.5h4.2M13.5 12h4.2M13.5 15.5h4.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.45"/>
   <path d="m5.8 8.2 1.5 7.4 1.9-5 1.9 5 1.5-7.4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`,
  'MS Word'
);

const STRIP_ONE_LOGOS: ToolLogo[] = [
  { name: 'Google', color: '#4285F4', svg: GOOGLE_SVG },
  { name: 'Facebook', color: '#0866FF', svg: siSvg(siFacebook, 'Facebook') },
  { name: 'LinkedIn', color: '#0A66C2', svg: LINKEDIN_SVG },
  { name: 'Instagram', color: '#E1306C', key: 'instagram', svg: siSvg(siInstagram, 'Instagram') },
  { name: 'Meta', color: '#0081FB', svg: siSvg(siMeta, 'Meta') },
  { name: 'Next.js', color: '#FFFFFF', svg: siSvg(siNextdotjs, 'Next.js') },
  { name: 'React.js', color: '#61DAFB', svg: siSvg(siReact, 'React.js') },
  { name: 'Tailwind CSS', color: '#06B6D4', svg: siSvg(siTailwindcss, 'Tailwind CSS') },
  { name: 'MongoDB', color: '#47A248', svg: siSvg(siMongodb, 'MongoDB') },
  { name: 'Firebase', color: '#FFCA28', svg: siSvg(siFirebase, 'Firebase') },
  { name: 'Android Studio', color: '#3DDC84', svg: siSvg(siAndroidstudio, 'Android Studio') },
  { name: 'JavaScript', color: '#F7DF1E', svg: siSvg(siJavascript, 'JavaScript') },
  { name: 'OOP', color: '#A78BFA', svg: OOP_SVG },
  { name: 'HTML5', color: '#E34F26', svg: siSvg(siHtml5, 'HTML5') },
  { name: 'VS Code', color: '#007ACC', svg: VSCODE_SVG },
  { name: 'Antigravity', color: '#60A5FA', svg: ANTIGRAVITY_SVG },
  { name: 'ChatGPT', color: '#10A37F', svg: CHATGPT_SVG },
];

const STRIP_TWO_LOGOS: ToolLogo[] = [
  { name: 'Claude AI', color: '#D97757', svg: siSvg(siClaude, 'Claude AI') },
  { name: 'Cloudinary', color: '#4F6BFF', svg: siSvg(siCloudinary, 'Cloudinary') },
  { name: 'Automations', color: '#F59E0B', svg: AUTOMATIONS_SVG },
  { name: 'n8n', color: '#EA4B71', svg: siSvg(siN8n, 'n8n') },
  { name: 'AWS', color: '#FF9900', svg: AWS_SVG },
  { name: 'Cloudflare', color: '#F38020', svg: siSvg(siCloudflare, 'Cloudflare') },
  { name: 'CI/CD', color: '#38BDF8', svg: CICD_SVG },
  { name: 'Hostinger', color: '#7C5CFF', svg: siSvg(siHostinger, 'Hostinger') },
  { name: 'Vercel', color: '#FFFFFF', svg: siSvg(siVercel, 'Vercel') },
  { name: 'Flow AI', color: '#2DD4BF', svg: FLOW_AI_SVG },
  { name: 'Sora AI', color: '#38BDF8', svg: SORA_AI_SVG },
  { name: 'Photoshop', color: '#31A8FF', svg: PHOTOSHOP_SVG },
  { name: 'Premiere Pro', color: '#9999FF', svg: PREMIERE_SVG },
  { name: 'Blender', color: '#EA7600', svg: siSvg(siBlender, 'Blender') },
  { name: 'Excel', color: '#21A366', svg: EXCEL_SVG },
  { name: 'MS Word', color: '#2B7CD3', svg: WORD_SVG },
];

function renderTile(item: ToolLogo, isDuplicate: boolean): string {
  const brandKeyAttr = item.key ? ` data-brand-key="${item.key}"` : '';
  const a11yAttrs = isDuplicate
    ? ` aria-hidden="true"`
    : ` tabindex="0" aria-label="${item.name}"`;
  const cls = isDuplicate ? 'tool-logo-tile dup' : 'tool-logo-tile';
  return `<span class="${cls}" data-name="${item.name}"${brandKeyAttr} style="--brand:${item.color}"${a11yAttrs}>${item.svg}</span>`;
}

function renderTrack(logos: ToolLogo[], dirClass: 'dir-ltr' | 'dir-rtl'): string {
  const tiles = logos.map((item) => renderTile(item, false)).join('');
  const dupTiles = logos.map((item) => renderTile(item, true)).join('');

  return `
    <div class="logo-marquee-row">
      <div class="logo-marquee-track ${dirClass}">
        ${tiles}
        ${dupTiles}
      </div>
    </div>
  `;
}

export function renderSoftwareLogoStrips(): string {
  return `
    <div class="ed-tool-marquee-wrap" aria-label="Software, frameworks, AI & tools stack">
      <svg class="brand-svg-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="brand-ig-grad" cx="30%" cy="107%" r="150%">
            <stop offset="0%" stop-color="#fdf497" />
            <stop offset="5%" stop-color="#fdf497" />
            <stop offset="45%" stop-color="#fd5949" />
            <stop offset="60%" stop-color="#d6249f" />
            <stop offset="90%" stop-color="#285AEB" />
          </radialGradient>
        </defs>
      </svg>
      ${renderTrack(STRIP_ONE_LOGOS, 'dir-ltr')}
      ${renderTrack(STRIP_TWO_LOGOS, 'dir-rtl')}
    </div>
  `;
}
