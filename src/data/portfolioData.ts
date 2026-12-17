export type PhaseId = 'person' | 'architect' | 'unfiltered';

export interface PhaseMeta {
  id: PhaseId;
  path: string;
  index: string;
  label: string;
  title: string;
  description: string;
  accentHex: string;
  accentRgb: string;
  tagline: string;
}

export const PHASES: Record<PhaseId, PhaseMeta> = {
  person: {
    id: 'person',
    path: '/',
    index: '01',
    label: 'The Person',
    title: 'Kunal Pratap Singh — Product Builder · Growth · Operations',
    description:
      'Profile of Kunal Pratap Singh — cross-functional product builder, growth marketer, and operations lead based in Greater Noida.',
    accentHex: '#d92630',
    accentRgb: '217, 38, 48',
    tagline: 'Product Builder · Growth · Operations',
  },
  architect: {
    id: 'architect',
    path: '/business',
    index: '02',
    label: 'The Architect',
    title: 'Kunal Pratap Singh — Phase 02 · Selected Work & Execution Archive',
    description:
      'Selected work archive by Kunal Pratap Singh: live SaaS & web platforms, creative direction, Blender 3D studies, published cybersecurity writing, and verified experience.',
    accentHex: '#22C55E',
    accentRgb: '34, 197, 94',
    tagline: 'Selected Work · Systems · Design · 3D',
  },
  unfiltered: {
    id: 'unfiltered',
    path: '/vision',
    index: '03',
    label: 'The Unfiltered',
    title: 'Kunal Pratap Singh — Phase 03 · Private Archive',
    description: 'Private personal archive and unfiltered reflections behind frosted glass.',
    accentHex: '#c8232c',
    accentRgb: '200, 35, 44',
    tagline: 'Phase 03 · Private Archive',
  },
};

/* ============================================================================
   PHASE 01 — THE PERSON (Identity, Approach, Credentials & Capabilities Only)
   ============================================================================ */

export const PERSON_DATA = {
  location: 'Greater Noida, UP',
  email: 'kunalpratapsingh1947@gmail.com',
  phone: '+91 87964 75107',
  phoneHref: 'tel:+918796475107',
  linkedinUrl: 'https://www.linkedin.com/in/kunapratapsingh/',
  instagramUrl: 'https://www.instagram.com/kunalpsg/',
  rotatingLines: [
    'AI-Assisted Product Builder',
    'Growth & Paid Media Execution',
    'Operations & Team Leadership',
    'Creative to Technical Delivery',
  ],
  handwriting: ['Product', 'Growth', 'Operations'],
  eyebrow: 'Product Builder · Growth · Operations',
  nameLines: ['Kunal', 'Pratap Singh'],
  heroDesc:
    'Product builder, marketer, and operator in Greater Noida. I build practical web software and run its growth and daily operations.',
  heroImage: '/assets/kunal-portrait-sym.jpg',
  identityHighlights: [
    { icon: 'mapPin' as const, label: 'Location', value: 'Greater Noida', sub: 'Delhi NCR' },
    { icon: 'layers' as const, label: 'Focus', value: 'Product · Ops', sub: 'Build to Growth' },
    { icon: 'graduation' as const, label: 'Degree', value: 'MBA', sub: 'Analytics · Pursuing' },
    { icon: 'award' as const, label: 'Undergrad', value: 'B.Sc.', sub: '2023 – 2026' },
  ],
  aboutParagraphs: [
    'I bridge product engineering, performance growth, and ground operations — shipping clean interfaces quickly and owning outcomes after launch.',
    'Day-to-day stack: HTML/CSS/JavaScript, AI-assisted coding, Cloudflare, Firebase, AWS, Meta & Google Ads, SEO, Blender 3D, and team coordination.',
  ],
  pullQuote:
    'Turn real problems into working software — then run the growth and operations behind it.',
  workApproach: [
    {
      step: '01',
      title: 'Frame the Bottleneck',
      detail: 'Start from customer friction and team workflows before writing code.',
    },
    {
      step: '02',
      title: 'Ship Software Fast',
      detail: 'Build clean, responsive apps deployed on Cloudflare, Firebase & AWS.',
    },
    {
      step: '03',
      title: 'Pair With Distribution',
      detail: 'Connect every build to SEO, Meta/Google Ads, and sharp creatives.',
    },
    {
      step: '04',
      title: 'Own Follow-Through',
      detail: 'Drive QC, CRM hygiene, client communication, and team execution.',
    },
  ],
  roles: [
    {
      icon: 'code' as const,
      title: 'Product & Web',
      desc: 'Shipping responsive apps, CRMs, and landing systems using HTML/CSS/JS and AI workflows.',
    },
    {
      icon: 'trend' as const,
      title: 'Growth & Ads',
      desc: 'Running Meta Ads, Google Ads, technical/on-page SEO, and conversion campaigns.',
    },
    {
      icon: 'cog' as const,
      title: 'Ops & Leadership',
      desc: 'Leading task delegation, QC, client communication, and on-ground events.',
    },
    {
      icon: 'box3d' as const,
      title: 'Creative & 3D',
      desc: 'Creating Blender 3D scenes, thumbnails, ad creatives, and video edits in Photoshop & Premiere Pro.',
    },
  ],
  education: [
    {
      icon: 'graduation' as const,
      period: 'Pursuing',
      degree: 'MBA, Business Analytics',
      detail: 'Data-driven strategy & operations',
    },
    {
      icon: 'award' as const,
      period: '2023–2026',
      degree: 'Bachelor of Science (B.Sc.)',
      detail: 'Undergraduate degree',
    },
    {
      icon: 'layers' as const,
      period: '2021 · 2023',
      degree: 'Class X & XII (CBSE)',
      detail: 'High School (2021) · Intermediate (2023)',
    },
    {
      icon: 'shield' as const,
      period: 'Credentials',
      degree: 'Certifications & Tech',
      detail: 'Digital Marketing · NIELIT DIOM · CCC · C, C++, Java',
    },
  ],
  capabilities: [
    {
      icon: 'code' as const,
      name: 'Product & Web Delivery',
      tier: 'Core Strength',
      stack: 'HTML · CSS · JS · Cloudflare · AWS · Firebase',
    },
    {
      icon: 'trend' as const,
      name: 'Growth & Paid Media',
      tier: 'Hands-on Execution',
      stack: 'Meta Ads · Google Ads · SEO · Competitor Research',
    },
    {
      icon: 'cog' as const,
      name: 'Operations & Leadership',
      tier: 'Hands-on Execution',
      stack: 'Delegation · QC · Client Ops · Sales Support',
    },
    {
      icon: 'cpu' as const,
      name: 'AI & Workflow Automation',
      tier: 'Core Strength',
      stack: 'AI Prototyping · n8n · GitHub · Edge Deploys',
    },
    {
      icon: 'box3d' as const,
      name: 'Creative & 3D Production',
      tier: 'Production',
      stack: 'Blender 3D · Photoshop · Premiere Pro · Canva',
    },
  ],
};

/* ============================================================================
   PHASE 02 — THE ARCHITECT (Selected Work, Creative, 3D, Writing & Experience)
   ============================================================================ */

export interface SysNode {
  id: string;
  x: number;
  y: number;
  type: 'mother' | 'pillar' | 'leaf';
  name: string;
  role: string;
}

export interface CreativeWorkItem {
  id: string;
  title: string;
  category: 'branding' | 'advertising' | 'youtube' | 'education' | 'social' | 'banners';
  categoryLabel: string;
  image: string;
}

export const ARCHITECT_DATA = {
  tagline: 'CRMs · Frontend UI · Websites · Landing Pages · 3D & Design.',
  heroDesc:
    'Proof-of-work archive organized directly by role: CRM software built, frontend UI designed, websites, landing pages, Blender 3D, and published writing.',
  heroMetrics: [
    { icon: 'layers' as const, value: 2, suffix: '', label: 'CRM Software' },
    { icon: 'layout' as const, value: 3, suffix: '', label: 'Frontend UIs' },
    { icon: 'globe' as const, value: 5, suffix: '', label: 'Full Websites' },
    { icon: 'rocket' as const, value: 4, suffix: '', label: 'Landing Pages' },
  ],
  sysNodes: [
    { id: 'kps', x: 50, y: 11, type: 'mother', name: 'Execution Archive', role: 'Kunal Pratap Singh' },
    { id: 'crm', x: 17, y: 38, type: 'pillar', name: 'CRM Software', role: '2 Built Systems' },
    { id: 'web', x: 50, y: 38, type: 'pillar', name: 'UI · Sites · Pages', role: '3 UI · 5 Sites · 4 Pages' },
    { id: 'visual', x: 83, y: 38, type: 'pillar', name: 'Design · 3D · Writing', role: '13 Visuals · 6 3D · CDM' },
    { id: 'sahyak-re', x: 14, y: 64, type: 'leaf', name: 'Sahyak Real Estate', role: 'crm.sahyak.com' },
    { id: 'sahyak-adm', x: 27, y: 87, type: 'leaf', name: 'Admission CRM', role: 'app.sahyak.com' },
    { id: 'frontend', x: 50, y: 64, type: 'leaf', name: 'FindCollege · MMC · A360', role: 'Frontend UI Design' },
    { id: 'sites', x: 68, y: 87, type: 'leaf', name: '5 Websites + 4 Pages', role: 'Deeplink · Awards · CGA' },
    { id: 'craft3d', x: 86, y: 64, type: 'leaf', name: 'Creative & 3D Lab', role: 'Blender · Ads · Article' },
  ] as SysNode[],
  sysConns: [
    ['kps', 'crm'],
    ['kps', 'web'],
    ['kps', 'visual'],
    ['crm', 'sahyak-re'],
    ['crm', 'sahyak-adm'],
    ['web', 'frontend'],
    ['web', 'sites'],
    ['visual', 'craft3d'],
  ] as [string, string][],
  crmAndSoftware: [
    {
      role: 'Multi-Tenant CRM · Real Estate',
      workType: 'CRM Built',
      name: 'Sahyak Real Estate CRM',
      status: 'LIVE · BUILT BY KUNAL',
      url: 'https://crm.sahyak.com/',
      domain: 'crm.sahyak.com',
      desc: 'Multi-tenant real estate CRM with workspace access, lead pipelines, and daily sales tracking.',
      image: '/assets/projects/sahyak-crm.jpg',
    },
    {
      role: 'EdTech CRM · Admissions',
      workType: 'CRM Built',
      name: 'Admission CRM',
      status: 'LIVE · BUILT BY KUNAL',
      url: 'https://app.sahyak.com/',
      domain: 'app.sahyak.com',
      desc: 'Admissions CRM for consultancies and counselors — inquiry tracking, stage management, and follow-ups.',
      image: '/assets/projects/admission-crm.jpg',
    },
  ],
  frontendUiWork: [
    {
      name: 'FindCollege.ai',
      role: 'Frontend UI',
      status: 'LIVE',
      url: 'https://findcollege.ai/',
      domain: 'findcollege.ai',
      desc: 'Frontend interface for AI college discovery and JEE, NEET & CUET assessments.',
      image: '/assets/projects/findcollege.jpg',
    },
    {
      name: 'My Mentor Circle',
      role: 'Frontend UI',
      status: 'LIVE',
      url: 'https://www.mymentorcircle.com/',
      domain: 'mymentorcircle.com',
      desc: 'Frontend UI connecting schools, workshops, mentorship programs, and career fairs.',
      image: '/assets/projects/my-mentor-circle.jpg',
    },
    {
      name: 'Admission-360',
      role: 'Frontend UI',
      status: 'LIVE',
      url: 'https://www.admission-360.com/',
      domain: 'admission-360.com',
      desc: 'College search and multi-filter discovery UI across exams, degrees, and fees.',
      image: '/assets/projects/admission-360.jpg',
    },
  ],
  fullWebsites: [
    {
      name: 'Deeplink Creators',
      workType: 'Full Website',
      status: 'LIVE',
      url: 'https://deeplinkcreators.com/',
      domain: 'deeplinkcreators.com',
      desc: 'Corporate website for creator distribution, software workflows, and growth services.',
      image: '/assets/projects/deeplink-creators.jpg',
    },
    {
      name: 'RiskFortress',
      workType: 'Full Website',
      status: 'LIVE',
      url: 'https://riskfortress.in/',
      domain: 'riskfortress.in',
      desc: 'Dark-editorial strategic risk and intelligence website with practice verticals.',
      image: '/assets/projects/riskfortress.jpg',
    },
    {
      name: 'Mayalok Ventures',
      workType: 'Full Website',
      status: 'LIVE',
      url: 'https://mayalokventures.com/',
      domain: 'mayalokventures.com',
      desc: 'Venture-holding website organizing operating verticals, thesis, and inquiries.',
      image: '/assets/projects/mayalok-ventures.jpg',
    },
    {
      name: 'Trikaal Capital',
      workType: 'Full Website',
      status: 'LIVE',
      url: 'https://trikaal-capital.pages.dev/',
      domain: 'trikaal-capital.pages.dev',
      desc: 'Real estate deal-structuring website built on Cloudflare Pages.',
      image: '/assets/projects/trikaal-capital.jpg',
    },
    {
      name: 'OK Academy',
      workType: 'Full Website',
      status: 'LIVE',
      url: 'https://kunal1959.github.io/ok-academy/',
      domain: 'kunal1959.github.io/ok-academy',
      desc: 'Multi-section training institute website with course catalog and student inquiries.',
      image: '/assets/projects/ok-academy.jpg',
    },
  ],
  landingPages: [
    {
      name: 'FindCollege.ai — Intro',
      workType: 'Conversion Landing',
      status: 'LIVE',
      url: 'https://findcollege.ai/intro',
      domain: 'findcollege.ai/intro',
      desc: 'Conversion landing page for the AI Career & Stream Assessment funnel.',
      image: '/assets/projects/findcollege-intro.jpg',
    },
    {
      name: 'FindCollege.ai — Courses',
      workType: 'Product Landing',
      status: 'LIVE',
      url: 'https://findcollege.ai/courses',
      domain: 'findcollege.ai/courses',
      desc: 'High-contrast study pass page for JEE, NEET & foundation cohorts.',
      image: '/assets/projects/findcollege-courses.jpg',
    },
    {
      name: 'Education Mentor Awards',
      workType: 'Event Landing',
      status: 'LIVE',
      url: 'https://awards-page.pages.dev/',
      domain: 'awards-page.pages.dev',
      desc: 'School leadership recognition landing page with nominee category breakdowns.',
      image: '/assets/projects/awards-page.jpg',
    },
    {
      name: 'MMC Career Grant™',
      workType: 'Grant Landing',
      status: 'LIVE',
      url: 'https://event-page-cga.pages.dev/',
      domain: 'event-page-cga.pages.dev',
      desc: 'School grant qualification page with eligibility tiers and direct inquiry flow.',
      image: '/assets/projects/event-page-cga.jpg',
    },
  ],
  creativeWork: [
    {
      id: 'zina-logo',
      title: 'Zina Logistics Ltd. — Brand Mark',
      category: 'branding',
      categoryLabel: 'Branding & Identity',
      image: '/assets/creative/zina-logistics-logo.webp',
    },
    {
      id: 'vinmon-letterhead',
      title: 'Vinmon Pharmaceuticals — Official Letterhead',
      category: 'branding',
      categoryLabel: 'Branding & Identity',
      image: '/assets/creative/vinmon-letterhead.png',
    },
    {
      id: 'vitamin-c-ad',
      title: 'Skincare E-Commerce Performance Creative',
      category: 'advertising',
      categoryLabel: 'Advertising Creative',
      image: '/assets/creative/vitamin-c-ad.webp',
    },
    {
      id: 'coaching-ad',
      title: 'Executive Communication Workshop Ad',
      category: 'advertising',
      categoryLabel: 'Advertising Creative',
      image: '/assets/creative/communication-coaching-ad.webp',
    },
    {
      id: 'honest-talk-thumb',
      title: 'Class 10th Honest Talk — YouTube Packaging',
      category: 'youtube',
      categoryLabel: 'YouTube Thumbnail',
      image: '/assets/creative/honest-talk-thumb.jpg',
    },
    {
      id: 'nda-science-thumb',
      title: 'NDA 2025 Physics — Lecture Thumbnail',
      category: 'youtube',
      categoryLabel: 'YouTube Thumbnail',
      image: '/assets/creative/nda-science-thumb.webp',
    },
    {
      id: 'mbbs-consultant',
      title: 'All Admission Services — MBBS Lead Poster',
      category: 'education',
      categoryLabel: 'Education Campaign',
      image: '/assets/creative/mbbs-consultant-campaign.webp',
    },
    {
      id: 'gs-foundation',
      title: 'Grand Master 360 — Batch Launch Creative',
      category: 'education',
      categoryLabel: 'Education Campaign',
      image: '/assets/creative/gs-foundation-campaign.webp',
    },
    {
      id: 'helix-ecosystem',
      title: 'Helix Academy — Environmental Studies Thumb',
      category: 'education',
      categoryLabel: 'Education Campaign',
      image: '/assets/creative/helix-ecosystem-campaign.webp',
    },
    {
      id: 'right-guru-workshop',
      title: 'Right Guru Digital — Paid Workshop Visual',
      category: 'social',
      categoryLabel: 'Social Media Creative',
      image: '/assets/creative/right-guru-workshop.webp',
    },
    {
      id: 'shiv-navratri',
      title: 'Shiv Computer Institute — Festival Creative',
      category: 'social',
      categoryLabel: 'Social Media Creative',
      image: '/assets/creative/shiv-computer-festival.webp',
    },
    {
      id: 'history-ias-banner',
      title: 'History IAS Academy — Facebook Cover Banner',
      category: 'banners',
      categoryLabel: 'Banners & Posters',
      image: '/assets/creative/history-ias-banner.webp',
    },
    {
      id: 'indian-mission-banner',
      title: 'Developer Recruitment Mission Banner',
      category: 'banners',
      categoryLabel: 'Banners & Posters',
      image: '/assets/creative/indian-mission-banner.webp',
    },
  ] as CreativeWorkItem[],
  work3d: [
    {
      id: 'room-3d',
      title: 'Futuristic Room',
      medium: 'Blender · Interior Visualization',
      desc: 'Architectural bedroom layout with recessed ceiling illumination, timber millwork, and reflective floor shaders.',
      image: '/assets/3d/room.webp',
      modelUrl: '/models/showcase/room.glb',
      fileSizeLabel: '2.4 MB',
    },
    {
      id: 'furniture-3d',
      title: 'Furniture Visualization',
      medium: 'Blender · Hard-Surface Product Study',
      desc: 'Modular desk unit modeled with matte cabinet framing, copper-tone drawers, and studio softbox shadows.',
      image: '/assets/3d/furniture.webp',
      modelUrl: '/models/showcase/table.glb',
      fileSizeLabel: '0.1 MB',
    },
    {
      id: 'mobile-3d',
      title: 'Electronics / Mobile Design',
      medium: 'Blender · Consumer Hardware Render',
      desc: 'Smartphone hardware study with radial brushed camera ring, anisotropic backplate gradients, and rim lighting.',
      image: '/assets/3d/mobile.webp',
      modelUrl: '/models/showcase/my-phone.glb',
      fileSizeLabel: '3.7 MB',
    },
    {
      id: 'architecture-3d',
      title: 'Architectural Visualization',
      medium: 'Blender · Atmospheric Environment',
      desc: 'Moody exterior scene combining procedural mist, iron perimeter fencing, stone textures, and warm lantern lighting.',
      image: '/assets/3d/architecture.jpg',
      modelUrl: '/models/showcase/graveyard.glb',
      fileSizeLabel: '24.1 MB',
    },
    {
      id: 'laptop-3d',
      title: 'Laptop Design',
      medium: 'Blender · Industrial Design Study',
      desc: 'Portable workstation render modeling brushed aluminum palm rests, keycaps, hinge geometry, and display bezel.',
      image: '/assets/3d/laptop.webp',
      modelUrl: '/models/showcase/laptop.glb',
      fileSizeLabel: '1.0 MB',
    },
    {
      id: 'stand-3d',
      title: 'Creative Stand Design',
      medium: 'Blender · Utility Accessory Concept',
      desc: 'Integrated desk phone cradle and pen-holder concept modeled cleanly in studio grey to highlight bevel proportions.',
      image: '/assets/3d/stand.webp',
      modelUrl: '/models/showcase/mobile-stand.glb',
      fileSizeLabel: '3.9 MB',
    },
  ],
  publishedWriting: {
    category: 'Published Writing · Thought Leadership',
    publication: 'Cyber Defense Magazine',
    title: 'The Forensic Blindspot: Why your 14-day Log Policy Voids Your Cyber Insurance',
    topics: ['Cybersecurity Logging', 'Forensic Readiness', 'Cyber-Insurance Risk'],
    summary:
      'Analysis showing how 14-day log retention erases pre-breach forensic timelines and leaves organizations unable to satisfy cyber-insurance claim audits.',
    url: 'https://www.cyberdefensemagazine.com/the-forensic-blindspot-why-your-14-day-log-policy-voids-your-cyber-insurance/',
  },
  testimonials: [
    {
      name: 'Mr. Ram Shankar Rathore',
      role: 'Manager, OK Academy',
      avatar: '/assets/avatars/ram-shankar.webp',
      quote:
        'We needed designs and visuals for our coaching promotions, and Kunal did a great job. The posters and videos were clean, attractive, and exactly what we wanted. He understands how to present educational content in a professional way.',
    },
    {
      name: 'Rajeev Rajput',
      role: 'CEO, Right Guru Digital',
      avatar: '/assets/avatars/rajeev-rajput.webp',
      quote:
        'I run a digital marketing agency myself, and honestly, it’s rare to find a creative designer like Kunal. His work is simple yet professional, and he always delivers on time. I definitely recommend him on behalf of Right Guru.',
    },
    {
      name: 'Govind Sharma',
      role: 'Founder, Real Estate Agency (Lal Kua, Ghaziabad)',
      avatar: '/assets/avatars/govind-sharma.jpg',
      quote:
        'Working with Kunal from the early stages of our business was a great decision. He handled our website, digital presence, and marketing with full responsibility. Reliable and results-focused, I would highly recommend him.',
    },
  ],
  experience: [
    {
      year: '2026',
      period: 'May 2026 – Oct 2026',
      company: 'ECTEDPRO Services Pvt. Ltd.',
      title: 'Marketing & Digital Execution',
      desc: 'Executed social media, content planning, Meta Ads, Google Ads, event handling, and team coordination across three brands: Admission-360, FindCollege.ai, and My Mentor Circle.',
    },
    {
      year: '2026',
      period: 'Mar 2026 – Apr 2026 · Noida',
      company: 'Global Birth Developer',
      title: 'Sales & Support Executive',
      desc: 'Managed customer queries, direct issue resolution, structured interaction records, escalations, and follow-ups in a fast-paced customer-facing environment.',
    },
    {
      year: '2025',
      period: 'Jan 2025 · Greater Noida',
      company: 'Right Guru Digital',
      title: 'Team Leader (Marketing & Client Ops) · Web Dev · Graphic Designer',
      desc: 'Coordinated team tasks, QC, and client communication; built responsive sites & landing pages on Cloudflare, GitHub, AWS & Firebase; ran Meta/Google Ads, SEO, AI automation, and campaign visuals.',
    },
    {
      year: '2024',
      period: 'Sep 2024 – Dec 2024 · Noida',
      company: 'Astro Invite',
      title: '3D Artist',
      desc: 'Created 3D visual assets, modelling, visual composition, rendering, and animations for digital invitations and promotional campaigns.',
    },
    {
      year: '2024+',
      period: 'Jan 2024 – Present · Greater Noida',
      company: 'Independent Freelancer',
      title: 'Web Development, Design & Social Media',
      desc: 'Delivered end-to-end websites, graphic design assets, and social media management independently for clients from scoping to launch.',
    },
  ],
};

/* ============================================================================
   PHASE 03 — THE UNFILTERED
   ============================================================================ */

export const UNFILTERED_DATA = {
  sub: 'Ambitions · Contradictions · Realities',
  heroDesc:
    "This is where I keep the thoughts I don't share publicly — the questions that excite me, the doubts that disturb me, and the version of myself most people never see.",
  handQuestions: ['Power?', 'Education?', 'India?', 'Legacy?', 'Freedom?'],
  stats: [
    { value: 100, suffix: '+', label: 'Journal Entries' },
    { value: 7, suffix: '', label: 'Core Themes' },
    { value: null, display: '∞', suffix: '', label: 'Unanswered Questions' },
    { value: 1, suffix: '', label: 'Raw Me' },
  ],
  whyThisExists: [
    "A portfolio shows what I want people to know. This archive exists for what I don't usually show.",
    "Some entries here are beliefs. Some are questions. Some are contradictions I haven't resolved. None are presented as instructions for how anyone else should live.",
    "If you're reading this — you were trusted enough to be let in. That's not a small thing.",
  ],
  ambitionQuestions: [
    { q: 'What do I want?', a: 'Not just success — a specific kind of impact.', em: 'specific' },
    { q: 'Why do I want it?', a: 'Not for status. For the freedom it creates.', em: 'freedom' },
    { q: 'What would I sacrifice?', a: 'Time. Comfort. Certainty. Most of my twenties.', em: 'Most of my twenties.' },
    { q: 'What would I refuse?', a: 'My values. My people. The person I actually am.', em: 'The person I actually am.' },
    { q: 'How much is enough?', a: "A question I haven't fully answered yet.", em: 'answered' },
  ],
  darkRoomWords: [
    'Fear',
    'Control',
    'Obsession',
    'Insecurity',
    'Failure',
    'Loneliness',
    'Recognition',
    'Uncertainty',
  ],
  philosophy: [
    {
      key: 'power',
      num: '01',
      name: 'Power',
      preview: 'Used or wielded?',
      left: 'Power used well builds infrastructure other people can stand on. It gives you the ability to decide — and decisions are what shape outcomes at scale.',
      right: 'Power corrupts subtly. Not through dramatic evil — through small conveniences. The moment you stop being questioned is the moment you start getting worse.',
    },
    {
      key: 'money',
      num: '02',
      name: 'Money',
      preview: 'Freedom or cage?',
      left: "Money is stored freedom. Every rupee you don't need to earn tomorrow is an hour you can spend on what actually matters to you.",
      right: 'Money can become the thing you optimize for without noticing. It grows quiet, then it grows hungry, then it grows you.',
    },
    {
      key: 'education',
      num: '03',
      name: 'Education',
      preview: "What's broken?",
      left: 'Indian education produces credentials, not capability. The opportunity is to build systems that produce actual builders and thinkers.',
      right: 'Reform at scale is slow. Most "edtech" replaces one broken system with a shinier one that has the same incentives.',
    },
    {
      key: 'identity',
      num: '04',
      name: 'Identity',
      preview: 'Who am I when alone?',
      left: "Identity is what remains when nobody is watching and nothing needs to be performed. That's the version worth building.",
      right: 'Identity can also become a cage — the story you told about yourself at 22 can quietly become the thing you defend at 32.',
    },
    {
      key: 'morality',
      num: '05',
      name: 'Morality',
      preview: "Lines I won't cross?",
      left: "A clear moral line simplifies everything downstream. When you know what you won't do, decisions get faster, not slower.",
      right: 'Lines drawn in comfortable conditions often break under pressure. The real test is whether they survive when the cost is high.',
    },
    {
      key: 'freedom',
      num: '06',
      name: 'Freedom',
      preview: 'From what? For what?',
      left: "Freedom is not the absence of constraint. It's the ability to choose your constraints.",
      right: 'Unlimited freedom becomes paralysis. Some structure is what makes freedom usable.',
    },
    {
      key: 'legacy',
      num: '07',
      name: 'Legacy',
      preview: "After I'm gone?",
      left: "Legacy is not what people remember about you. It's what continues to function because of you.",
      right: 'Chasing legacy is often just ego wearing a longer time horizon.',
    },
  ],
  confessions: [
    {
      num: '001',
      cat: 'ambition',
      title: 'The Real Reason I Want Power',
      date: '12 Sep 2026',
      thought:
        "I used to tell myself it was about impact. About building things. About legacy. Some of that is true. But the honest version is that I want power because I'm tired of being at the mercy of people who have it.",
      hand: "Power is not the goal. It's the safety net.",
      then: 'That ambition was pure — that if the mission was good, the desire for control was justified.',
      now: 'Ambition is rarely pure. The mission is real, but so is the fear. Both are true. The question is whether I can hold both without lying to myself about which one is driving.',
      unknown: 'Whether I would still want this if nobody was watching.',
    },
    {
      num: '002',
      cat: 'failures',
      title: 'What Success Actually Costs',
      date: '08 Sep 2026',
      thought:
        "Every hour spent building is an hour not spent being present with someone who mattered. I've gotten better at pretending this doesn't weigh on me. I haven't gotten better at it not being true.",
      hand: 'The bill always arrives. Sometimes late.',
      then: 'That sacrifice was temporary — a phase you pass through and then coast.',
      now: "The sacrifice isn't temporary. It's a permanent tax that changes shape over time.",
      unknown: "Whether the people I've been building for will feel it was worth it.",
    },
    {
      num: '003',
      cat: 'fear',
      title: "Things I'm Afraid To Tell Anyone",
      date: '03 Sep 2026',
      thought:
        "That I might be more comfortable with the idea of building than with actually building. That the version of me that exists in my head — the founder, the operator, the one who knows what he's doing — might not survive contact with the version reality requires.",
      hand: "The fear isn't failing. It's finding out I was never the person I said I was.",
      then: 'That doubt was a signal to stop.',
      now: 'Doubt is a signal to look harder, not to walk away.',
      unknown: 'Where the line is between self-honesty and self-sabotage.',
    },
    {
      num: '004',
      cat: 'people',
      title: "People I've Outgrown, Quietly",
      date: '28 Aug 2026',
      thought:
        "Some friendships don't end — they just get quieter. There's no fight, no reason, nothing to point at. One day you realize you haven't spoken in months, and both of you have decided not to notice.",
      hand: "Growing is not always loud. Sometimes it's silent distance.",
      then: 'That real relationships survive any gap.',
      now: "Real relationships survive intentional gaps. Passive ones don't.",
      unknown: 'How many of these I should try to repair versus let go.',
    },
    {
      num: '005',
      cat: 'ideas',
      title: 'On Building Systems vs Building Products',
      date: '22 Aug 2026',
      thought:
        'A product solves a problem. A system solves the problem of the problem repeating. Most people I meet want to build products because products ship. Systems are invisible and take longer to prove.',
      hand: 'Products get applause. Systems get compounding.',
      then: 'That a great product was the highest expression of building.',
      now: 'That the person who builds the system the products run on has more leverage than any single product.',
      unknown: 'Whether I have the patience for a decade of invisible work.',
    },
  ],
};
