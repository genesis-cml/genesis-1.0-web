export interface ChapterConfig {
  id: string;
  index: string;
  title: string;
  jpLabel: string;
  startPct: number;
  endPct: number;
}

export interface TrackItem {
  id: string;
  index: string;
  title: string;
  jpTitle: string;
  summary: string;
}

export const GENESIS_CONFIG = {
  brand: {
    name: 'GENESIS',
    version: '1.0',
    jpTitle: '創世プロトコル',
    tagline: 'A 36-hour engineering hackathon across five domains.',
  },
  palette: {
    black: '#040203',
    ultramarine: '#5C060E',
    electricBlue: '#B80F1E',
    aqua: '#FF2A3B',
    text: '#FFF2F3',
  },
  event: {
    dates: '[Dates — TBA]',
    venue: '[Venue — TBA]',
    prizes: '[Prizes — $10,000 Pool / Tier Details TBA]',
    sponsors: '[Sponsors — Announcing Soon]',
    registrationLink: '[Registration Link — Provisional Pass]',
  },
  assets: {
    hdri: '/world/hdri/street_night_1k.hdr',
    chapters: {
      skyline: '/world/chapters/skyline.glb',
      cameraRig: '/world/chapters/camera_rig.glb',
      ch1: '/world/chapters/ch1_hero.glb',
      ch2: '/world/chapters/ch2_alley.glb',
      ch3: '/world/chapters/ch3_hall.glb',
      ch4: '/world/chapters/ch4_bridge.glb',
      ch5: '/world/chapters/ch5_tower.glb',
      ch6: '/world/chapters/ch6_portal.glb',
    },
    sequenceCount: 19,
    sequencePath: (idx: number) =>
      `/world/sequence/frame_${String(idx).padStart(2, '0')}.webp`,
  },
  chapters: [
    { id: 'ch1-hero', index: '01', title: 'Genesis', jpLabel: '創世', startPct: 0, endPct: 0.15 },
    { id: 'ch2-about', index: '02', title: 'About', jpLabel: '概要', startPct: 0.15, endPct: 0.3 },
    { id: 'ch3-tracks', index: '03', title: 'Tracks', jpLabel: '領域', startPct: 0.3, endPct: 0.5 },
    { id: 'ch4-timeline', index: '04', title: 'Timeline', jpLabel: '日程', startPct: 0.5, endPct: 0.65 },
    { id: 'ch5-prizes', index: '05', title: 'Prizes & Sponsors', jpLabel: '賞金', startPct: 0.65, endPct: 0.82 },
    { id: 'ch6-register', index: '06', title: 'FAQ & Register', jpLabel: '登録', startPct: 0.82, endPct: 1.0 },
  ] as ChapterConfig[],
  tracks: [
    {
      id: 'autonomous-ai',
      index: '01',
      title: 'Autonomous AI',
      jpTitle: '自律知能',
      summary: 'Multi-Agent Systems · Edge Inference · Verification',
    },
    {
      id: 'decentralized-infra',
      index: '02',
      title: 'Open Protocols',
      jpTitle: '分散基盤',
      summary: 'Zero-Knowledge · Digital Identity · P2P Mesh',
    },
    {
      id: 'cyber-resilience',
      index: '03',
      title: 'Cybersecurity',
      jpTitle: '零信頼防衛',
      summary: 'Runtime Telemetry · Supply-Chain · Zero-Trust',
    },
    {
      id: 'spatial-creative',
      index: '04',
      title: 'Spatial WebGL',
      jpTitle: '空間表現',
      summary: 'Three.js & WebGPU · Audio-Visuals · Motion Craft',
    },
    {
      id: 'civic-open',
      index: '05',
      title: 'Civic & Hardware',
      jpTitle: '社会実装',
      summary: 'Urban Sensing · Accessibility · Open Hardware',
    },
  ] as TrackItem[],
  timelineMilestones: [
    { step: '01', label: 'Kickoff', status: '[Dates — TBA]' },
    { step: '02', label: 'Build Window', status: '36 Hours' },
    { step: '03', label: 'Checkpoints', status: '[Dates — TBA]' },
    { step: '04', label: 'Submissions', status: '[Dates — TBA]' },
    { step: '05', label: 'Live Demos', status: '[Venue — TBA]' },
    { step: '06', label: 'Awards', status: '[Prizes — TBA]' },
  ],
  faq: [
    { q: 'Who can participate?', a: 'Students, engineers, designers, and builders aged 18+.' },
    { q: 'What is the squad size?', a: '2–4 builders per squad.' },
    { q: 'When and where is Genesis 1.0?', a: '[Dates] · [Venue]' },
    { q: 'How do we register?', a: '[Registration Link] — Use the Register button to reserve a provisional pass.' },
  ],
} as const;
