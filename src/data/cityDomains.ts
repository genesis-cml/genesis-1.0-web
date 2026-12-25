export interface CityDomain {
  id: string;
  code: string;
  city: string;
  campusSpot: string;
  coords: string;
  accent: string;
  domainTitle: string;
  summary: string;
  focusAreas: string[];
  desktopImg: string;
  mobileImg: string;
  imgAlt: string;
}

export const CITY_DOMAINS: CityDomain[] = [
  {
    id: 'autonomous-ai',
    code: 'TYO-01',
    city: 'TOKYO',
    campusSpot: 'GAT Palm Boulevard',
    coords: '35.6762° N · 139.6503° E',
    accent: '#38BDF8',
    domainTitle: 'Autonomous AI',
    summary: 'Reasoning agents, local inference engines, and reliable human-in-the-loop tools.',
    focusAreas: ['Multi-Agent Systems', 'Edge Inference', 'Verification'],
    desktopImg: '/assets/college/gat_facade_hires.webp',
    mobileImg: '/assets/college/gat_facade_hires.webp',
    imgAlt: 'Global Academy of Technology grand front portico and lawn',
  },
  {
    id: 'decentralized-infra',
    code: 'KYO-02',
    city: 'KYOTO',
    campusSpot: 'GAT Colonnade Courtyard',
    coords: '35.0116° N · 135.7681° E',
    accent: '#F43F5E',
    domainTitle: 'Open Protocols',
    summary: 'Verifiable computation, private identity primitives, and resilient peer networks.',
    focusAreas: ['Zero-Knowledge', 'Digital Identity', 'P2P Mesh'],
    desktopImg: '/assets/college/gat_court_hires.webp',
    mobileImg: '/assets/college/gat_court_hires.webp',
    imgAlt: 'Global Academy of Technology grand colonnade courtyard and tower',
  },
  {
    id: 'cyber-resilience',
    code: 'OSA-03',
    city: 'OSAKA',
    campusSpot: 'GAT Hall of Fame Wing',
    coords: '34.6937° N · 135.5023° E',
    accent: '#A855F7',
    domainTitle: 'Cybersecurity',
    summary: 'Runtime anomaly detection, sandboxing, and automated defense for critical systems.',
    focusAreas: ['Runtime Telemetry', 'Supply-Chain Security', 'Zero-Trust'],
    desktopImg: '/assets/college/gat_hall.png',
    mobileImg: '/assets/college/gat_hall.png',
    imgAlt: 'Global Academy of Technology placement and trophy hall',
  },
  {
    id: 'spatial-creative',
    code: 'SPK-04',
    city: 'SAPPORO',
    campusSpot: 'GAT Grand Balcony',
    coords: '43.0618° N · 141.3545° E',
    accent: '#22D3EE',
    domainTitle: 'Spatial WebGL',
    summary: 'Real-time shaders, interactive 3D worlds, and expressive motion interfaces.',
    focusAreas: ['Three.js & WebGPU', 'Audio-Visuals', 'Motion Craft'],
    desktopImg: '/assets/college/gat_portico_hires.webp',
    mobileImg: '/assets/college/gat_portico_hires.webp',
    imgAlt: 'Global Academy of Technology columns and clock tower',
  },
  {
    id: 'civic-open',
    code: 'NGO-05',
    city: 'NAGANO',
    campusSpot: 'GAT Campus Cafeteria Hub',
    coords: '36.6485° N · 138.1942° E',
    accent: '#34D399',
    domainTitle: 'Civic & Open Hardware',
    summary: 'Practical urban, climate, and accessibility solutions built on open standards.',
    focusAreas: ['Urban Sensing', 'Accessibility', 'Open Hardware'],
    desktopImg: '/assets/college/gat_cafeteria.png',
    mobileImg: '/assets/college/gat_cafeteria.png',
    imgAlt: 'Global Academy of Technology campus cafeteria hub',
  },
];
