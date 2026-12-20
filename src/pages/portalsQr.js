import './portalsQr.css';

// ============================================================================
// Pure-JS ISO/IEC 18004 QR Code Encoder (Model 2, Byte Mode, ECC-L, V1..V6)
// ============================================================================

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
}

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount) {
  let poly = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncodeBlock(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const buf = new Array(data.length + ecCount).fill(0);
  for (let i = 0; i < data.length; i++) buf[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const coef = buf[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        buf[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return buf.slice(data.length);
}

// Version specs for ECC Level L (Versions 1..6)
const QR_VERSIONS_L = [
  { version: 1, size: 21, totalData: 19, ecPerBlock: 7, blocks: 1, align: [] },
  { version: 2, size: 25, totalData: 34, ecPerBlock: 10, blocks: 1, align: [6, 18] },
  { version: 3, size: 29, totalData: 55, ecPerBlock: 15, blocks: 1, align: [6, 22] },
  { version: 4, size: 33, totalData: 80, ecPerBlock: 20, blocks: 1, align: [6, 26] },
  { version: 5, size: 37, totalData: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
  { version: 6, size: 41, totalData: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] },
];

function applyMaskPattern(maskId, r, c) {
  switch (maskId) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2 + (r * c) % 3) === 0;
    case 6: return (((r * c) % 2 + (r * c) % 3) % 2) === 0;
    case 7: return (((r + c) % 2 + (r * c) % 3) % 2) === 0;
    default: return false;
  }
}

function computeFormatBits(maskId) {
  // ECC L = 0b01
  const data = (0b01 << 3) | (maskId & 7);
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function scoreMatrixPenalty(grid) {
  const n = grid.length;
  let penalty = 0;

  // N1: 5+ consecutive same-color modules in rows/cols
  for (let r = 0; r < n; r++) {
    let runColor = grid[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c++) {
    let runColor = grid[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // N2: 2x2 same-color blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // N3: 1:1:3:1:1 finder-like ratios
  const matchesFinderRatio = (arr, i) =>
    arr[i] === 1 && arr[i + 1] === 0 && arr[i + 2] === 1 && arr[i + 3] === 1 &&
    arr[i + 4] === 1 && arr[i + 5] === 0 && arr[i + 6] === 1 && (
      (i >= 4 && arr[i - 1] === 0 && arr[i - 2] === 0 && arr[i - 3] === 0 && arr[i - 4] === 0) ||
      (i + 10 < arr.length && arr[i + 7] === 0 && arr[i + 8] === 0 && arr[i + 9] === 0 && arr[i + 10] === 0)
    );

  for (let r = 0; r < n; r++) {
    for (let c = 0; c <= n - 7; c++) {
      if (matchesFinderRatio(grid[r], c)) penalty += 40;
    }
  }
  const colBuf = new Uint8Array(n);
  for (let c = 0; c < n; c++) {
    for (let r = 0; r < n; r++) colBuf[r] = grid[r][c];
    for (let r = 0; r <= n - 7; r++) {
      if (matchesFinderRatio(colBuf, r)) penalty += 40;
    }
  }

  // N4: dark ratio deviation from 50%
  let dark = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) dark++;
    }
  }
  const pct = (dark * 100) / (n * n);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;

  return penalty;
}

export function encodeQrMatrix(text) {
  const rawBytes = new TextEncoder().encode(String(text || 'GENESIS-1.0'));
  let spec = QR_VERSIONS_L.find((v) => rawBytes.length <= v.totalData - 2);
  let payloadBytes = rawBytes;
  if (!spec) {
    spec = QR_VERSIONS_L[QR_VERSIONS_L.length - 1];
    payloadBytes = rawBytes.slice(0, spec.totalData - 2);
  }

  // Build bit stream: Byte Mode (0100) + 8-bit length + bytes + terminator + padding
  const bits = [];
  const pushBits = (val, count) => {
    for (let i = count - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(payloadBytes.length, 8);
  for (const b of payloadBytes) pushBits(b, 8);

  const totalDataBits = spec.totalData * 8;
  const term = Math.min(4, totalDataBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCodewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataCodewords.push(byte);
  }
  const padBytes = [0xec, 0x11];
  for (let i = 0; dataCodewords.length < spec.totalData; i++) {
    dataCodewords.push(padBytes[i % 2]);
  }

  // Split into RS blocks and interleave
  const dataPerBlock = spec.totalData / spec.blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataCodewords.slice(b * dataPerBlock, (b + 1) * dataPerBlock);
    dataBlocks.push(slice);
    ecBlocks.push(rsEncodeBlock(slice, spec.ecPerBlock));
  }

  const finalCodewords = [];
  for (let i = 0; i < dataPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalCodewords.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalCodewords.push(ecBlocks[b][i]);
  }

  const n = spec.size;
  const base = Array.from({ length: n }, () => new Uint8Array(n));
  const isFunc = Array.from({ length: n }, () => new Uint8Array(n));

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      base[r][c] = val ? 1 : 0;
      isFunc[r][c] = 1;
    }
  };

  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark = inside && (
          dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
        );
        setFunc(r, c, dark ? 1 : 0);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    const bit = i % 2 === 0 ? 1 : 0;
    setFunc(6, i, bit);
    setFunc(i, 6, bit);
  }

  // Alignment patterns
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      if (isFunc[ar][ac]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setFunc(ar + dr, ac + dc, dark ? 1 : 0);
        }
      }
    }
  }

  // Dark module
  setFunc(n - 8, 8, 1);

  // Reserve format info modules
  for (let i = 0; i <= 8; i++) {
    if (!isFunc[8][i]) setFunc(8, i, 0);
    if (!isFunc[i][8]) setFunc(i, 8, 0);
  }
  for (let i = n - 8; i < n; i++) {
    if (!isFunc[8][i]) setFunc(8, i, 0);
  }
  for (let i = n - 7; i < n; i++) {
    if (!isFunc[i][8]) setFunc(i, 8, 0);
  }

  // Place data bits in zig-zag
  const streamBits = [];
  for (const cw of finalCodewords) {
    for (let b = 7; b >= 0; b--) streamBits.push((cw >> b) & 1);
  }

  let bitIdx = 0;
  let upward = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = upward ? n - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!isFunc[r][c]) {
          base[r][c] = bitIdx < streamBits.length ? streamBits[bitIdx++] : 0;
        }
      }
    }
    upward = !upward;
  }

  // Evaluate masks 0..7 and pick lowest penalty
  let bestGrid = null;
  let bestPenalty = Infinity;

  for (let maskId = 0; maskId < 8; maskId++) {
    const candidate = base.map((row) => new Uint8Array(row));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!isFunc[r][c] && applyMaskPattern(maskId, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }

    const fmt = computeFormatBits(maskId);
    // Write top-left format bits (14..0)
    const tlCoords = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    ];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >> (14 - i)) & 1;
      candidate[tlCoords[i][0]][tlCoords[i][1]] = bit;
    }
    // Write split format copy
    for (let i = 0; i < 7; i++) {
      candidate[n - 1 - i][8] = (fmt >> (14 - i)) & 1;
    }
    for (let i = 0; i < 8; i++) {
      candidate[8][n - 8 + i] = (fmt >> (7 - i)) & 1;
    }

    const pen = scoreMatrixPenalty(candidate);
    if (pen < bestPenalty) {
      bestPenalty = pen;
      bestGrid = candidate;
    }
  }

  return bestGrid;
}

export function renderQrSvg(text, { margin = 2, fg = '#08152e', bg = '#ffffff', label = 'Genesis 1.0 Member QR' } = {}) {
  const matrix = encodeQrMatrix(text);
  const n = matrix.length;
  const total = n + margin * 2;
  let path = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        path += `M${c + margin},${r + margin}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" role="img" aria-label="${escapeHtml(label)}"><rect width="${total}" height="${total}" fill="${escapeHtml(bg)}"/><path d="${path}" fill="${escapeHtml(fg)}"/></svg>`;
}

// ============================================================================
// Domain Data, Persistent Demo Store & Helpers
// ============================================================================

const STORAGE_KEY = 'genesis1_portals_qr_state_v1';
export const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];
const ALLOWED_PPT_EXTENSIONS = ['.ppt', '.pptx', '.pdf'];
const MAX_PPT_BYTES = 25 * 1024 * 1024;

export const TEAMS = [
  {
    id: 'T01',
    code: 'GEN-01',
    name: 'AetherPulse',
    domain: 'AI & Autonomous Systems',
    track: 'Agentic Workflows',
    table: 'Bay A-04',
    members: [
      { id: 'M1', code: 'GEN1-T01-M1', name: 'Aarav Mehta', role: 'Team Lead · ML Systems' },
      { id: 'M2', code: 'GEN1-T01-M2', name: 'Diya Nair', role: 'Backend & APIs' },
      { id: 'M3', code: 'GEN1-T01-M3', name: 'Kabir Verma', role: 'Frontend & UX' },
      { id: 'M4', code: 'GEN1-T01-M4', name: 'Ananya Iyer', role: 'Data & Eval' },
    ],
  },
  {
    id: 'T02',
    code: 'GEN-02',
    name: 'VerdantGrid',
    domain: 'CleanTech & Sustainability',
    track: 'Smart Microgrids',
    table: 'Bay B-11',
    members: [
      { id: 'M1', code: 'GEN1-T02-M1', name: 'Rohan Kulkarni', role: 'Team Lead · IoT Edge' },
      { id: 'M2', code: 'GEN1-T02-M2', name: 'Meera Krishnan', role: 'Grid Forecasting' },
      { id: 'M3', code: 'GEN1-T02-M3', name: 'Siddharth Rao', role: 'Full-Stack' },
      { id: 'M4', code: 'GEN1-T02-M4', name: 'Tara Joshi', role: 'Product Design' },
    ],
  },
  {
    id: 'T03',
    code: 'GEN-03',
    name: 'KintsugiSec',
    domain: 'Cybersecurity & Trust',
    track: 'Zero-Trust Defense',
    table: 'Bay C-02',
    members: [
      { id: 'M1', code: 'GEN1-T03-M1', name: 'Vikramaditya Sen', role: 'Team Lead · AppSec' },
      { id: 'M2', code: 'GEN1-T03-M2', name: 'Nisha Kapoor', role: 'Cryptography' },
      { id: 'M3', code: 'GEN1-T03-M3', name: 'Devansh Gupta', role: 'Systems & Telemetry' },
    ],
  },
  {
    id: 'T04',
    code: 'GEN-04',
    name: 'LumenCare',
    domain: 'HealthTech & Accessibility',
    track: 'Assistive AI',
    table: 'Bay D-08',
    members: [
      { id: 'M1', code: 'GEN1-T04-M1', name: 'Ishita Banerjee', role: 'Team Lead · Vision' },
      { id: 'M2', code: 'GEN1-T04-M2', name: 'Arjun Malhotra', role: 'Mobile & Speech' },
      { id: 'M3', code: 'GEN1-T04-M3', name: 'Priya Deshmukh', role: 'Clinical UX' },
      { id: 'M4', code: 'GEN1-T04-M4', name: 'Neel Chatterjee', role: 'Cloud Infra' },
    ],
  },
];

const PROBLEM_STATEMENTS = {
  'AI & Autonomous Systems': [
    {
      code: 'PS-AI-01',
      title: 'Deterministic Guardrails for Multi-Agent Campus Ops',
      difficulty: 'Track Alpha',
      brief: 'Build an auditable multi-agent orchestration layer that routes campus emergency & facility tickets while guaranteeing zero unauthorized tool calls.',
      deliverable: 'Live agent trace UI + policy verification benchmark.',
    },
    {
      code: 'PS-AI-02',
      title: 'Low-Latency Vernacular Voice Copilot for Rural Clinics',
      difficulty: 'Track Beta',
      brief: 'Create an offline-resilient voice triage assistant capable of structured symptom intake across regional dialects under 400ms latency.',
      deliverable: 'Working speech-to-structured-FHIR prototype.',
    },
  ],
  'CleanTech & Sustainability': [
    {
      code: 'PS-CL-01',
      title: 'Peer-to-Peer Solar Microgrid Load Balancer',
      difficulty: 'Track Alpha',
      brief: 'Design a predictive demand-response controller that balances rooftop solar surplus across residential microgrids during peak EV charging.',
      deliverable: 'Simulation dashboard + real-time dispatch algorithm.',
    },
    {
      code: 'PS-CL-02',
      title: 'Hyperlocal Urban Heat & Water Leak Telemetry',
      difficulty: 'Track Beta',
      brief: 'Combine low-cost sensor streams with satellite indices to detect municipal water leaks and urban heat islands in real time.',
      deliverable: 'Anomaly heat-map + automated alert pipeline.',
    },
  ],
  'Cybersecurity & Trust': [
    {
      code: 'PS-CY-01',
      title: 'Real-Time Deepfake & Voice-Clone Call Firewall',
      difficulty: 'Track Alpha',
      brief: 'Detect synthetic voice injection and replay attacks on live WebRTC calls with explainable acoustic provenance markers.',
      deliverable: 'Browser/WebRTC plugin + confidence telemetry.',
    },
    {
      code: 'PS-CY-02',
      title: 'Zero-Trust SBOM & Dependency Poisoning Sentinel',
      difficulty: 'Track Beta',
      brief: 'Verify transitive npm/PyPI package integrity at CI time using behavioral sandboxing and cryptographic attestation.',
      deliverable: 'CLI scanner + visual risk graph.',
    },
  ],
  'HealthTech & Accessibility': [
    {
      code: 'PS-HT-01',
      title: 'On-Device Sign Language & Lip-Sync Bridge',
      difficulty: 'Track Alpha',
      brief: 'Translate continuous sign language gestures into natural speech and live captions directly in-browser without cloud round-trips.',
      deliverable: 'Interactive camera demo + latency metrics.',
    },
    {
      code: 'PS-HT-02',
      title: 'Medication Adherence & Drug-Interaction Vision Lens',
      difficulty: 'Track Beta',
      brief: 'Scan blister packs and handwritten prescriptions to generate accessible audio schedules and conflict warnings for seniors.',
      deliverable: 'OCR-to-schedule web app + interaction checker.',
    },
  ],
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return d > 0 ? `${pad(d)}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function formatClockTime(isoString) {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '--:--:--';
  }
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getMemberQrPayload(team, member) {
  const slug = member.name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `GENESIS1|${team.id}|${member.id}|${slug}`;
}

export function resolveMemberByQrPayload(rawInput) {
  const trimmed = String(rawInput ?? '').trim();
  if (!trimmed) return null;
  const upper = trimmed.toUpperCase();

  for (const team of TEAMS) {
    for (const member of team.members) {
      const canonical = getMemberQrPayload(team, member);
      if (
        upper === canonical.toUpperCase() ||
        upper === member.code.toUpperCase() ||
        upper === `${team.id}-${member.id}` ||
        upper === `${team.code}-${member.id}`
      ) {
        return { team, member, payload: canonical };
      }
    }
  }
  return null;
}

function createInitialState() {
  const now = Date.now();
  return {
    activeTeamId: 'T01',
    activeMemberByTeam: { T01: 'M1', T02: 'M1', T03: 'M1', T04: 'M1' },
    hackathonDayLive: false,
    demoUnlockRound1: false,
    selectedProblemByTeam: {
      T01: 'PS-AI-01',
      T02: 'PS-CL-01',
      T03: 'PS-CY-01',
      T04: 'PS-HT-01',
    },
    roundDeadlines: {
      r1: now + (3 * 3600 + 42 * 60 + 18) * 1000,
      r2: now + (15 * 3600 + 30 * 60) * 1000,
      r3: now + (28 * 3600 + 15 * 60) * 1000,
    },
    roundDurations: {
      r1: 6 * 3600 * 1000,
      r2: 18 * 3600 * 1000,
      r3: 32 * 3600 * 1000,
    },
    pptSubmissions: {
      T03: {
        fileName: 'KintsugiSec_ZeroTrust_R1.pdf',
        fileSize: 4382910,
        uploadedAt: new Date(now - 24 * 60 * 1000).toISOString(),
        receiptId: 'PPT-T03-8F2A',
      },
    },
    assembled: {
      'GEN1-T03-M1': new Date(now - 95 * 60 * 1000).toISOString(),
      'GEN1-T03-M2': new Date(now - 92 * 60 * 1000).toISOString(),
      'GEN1-T03-M3': new Date(now - 88 * 60 * 1000).toISOString(),
    },
    mealsClaimed: {
      'GEN1-T03-M1': { Breakfast: new Date(now - 70 * 60 * 1000).toISOString() },
      'GEN1-T03-M2': { Breakfast: new Date(now - 68 * 60 * 1000).toISOString() },
    },
    mealLogs: [
      {
        id: 'ML-1002',
        memberCode: 'GEN1-T03-M2',
        memberName: 'Nisha Kapoor',
        teamName: 'KintsugiSec',
        teamCode: 'GEN-03',
        meal: 'Breakfast',
        timestamp: new Date(now - 68 * 60 * 1000).toISOString(),
        status: 'APPROVED',
      },
      {
        id: 'ML-1001',
        memberCode: 'GEN1-T03-M1',
        memberName: 'Vikramaditya Sen',
        teamName: 'KintsugiSec',
        teamCode: 'GEN-03',
        meal: 'Breakfast',
        timestamp: new Date(now - 70 * 60 * 1000).toISOString(),
        status: 'APPROVED',
      },
    ],
    duplicateBlockedCount: 0,
    activeMealSlot: 'Breakfast',
    rosterFilter: 'all',
    assemblyInput: '',
    mealInput: '',
    assemblyFeedback: null,
    mealFeedback: null,
    uploadError: '',
  };
}

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function loadState() {
  const fresh = createInitialState();
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw);
    if (!isPlainObject(parsed)) return fresh;
    const now = Date.now();
    // Ensure demo round timers always stay active if stale across days
    const deadlines = isPlainObject(parsed.roundDeadlines) ? parsed.roundDeadlines : fresh.roundDeadlines;
    const validDeadlines =
      Number.isFinite(deadlines.r1) &&
      Number.isFinite(deadlines.r2) &&
      Number.isFinite(deadlines.r3) &&
      deadlines.r3 > now;

    return {
      ...fresh,
      ...parsed,
      activeTeamId: TEAMS.some((t) => t.id === parsed.activeTeamId) ? parsed.activeTeamId : fresh.activeTeamId,
      activeMealSlot: MEAL_SLOTS.includes(parsed.activeMealSlot) ? parsed.activeMealSlot : fresh.activeMealSlot,
      rosterFilter: ['all', 'assembled', 'pending'].includes(parsed.rosterFilter) ? parsed.rosterFilter : fresh.rosterFilter,
      hackathonDayLive: Boolean(parsed.hackathonDayLive),
      demoUnlockRound1: Boolean(parsed.demoUnlockRound1),
      duplicateBlockedCount: Number.isFinite(parsed.duplicateBlockedCount) ? Math.max(0, parsed.duplicateBlockedCount) : fresh.duplicateBlockedCount,
      activeMemberByTeam: isPlainObject(parsed.activeMemberByTeam)
        ? { ...fresh.activeMemberByTeam, ...parsed.activeMemberByTeam }
        : fresh.activeMemberByTeam,
      selectedProblemByTeam: isPlainObject(parsed.selectedProblemByTeam)
        ? { ...fresh.selectedProblemByTeam, ...parsed.selectedProblemByTeam }
        : fresh.selectedProblemByTeam,
      roundDeadlines: validDeadlines ? deadlines : fresh.roundDeadlines,
      roundDurations: isPlainObject(parsed.roundDurations)
        ? { ...fresh.roundDurations, ...parsed.roundDurations }
        : fresh.roundDurations,
      pptSubmissions: isPlainObject(parsed.pptSubmissions) ? parsed.pptSubmissions : fresh.pptSubmissions,
      assembled: isPlainObject(parsed.assembled) ? parsed.assembled : fresh.assembled,
      mealsClaimed: isPlainObject(parsed.mealsClaimed) ? parsed.mealsClaimed : fresh.mealsClaimed,
      mealLogs: Array.isArray(parsed.mealLogs) ? parsed.mealLogs : fresh.mealLogs,
      assemblyInput: typeof parsed.assemblyInput === 'string' ? parsed.assemblyInput : '',
      mealInput: typeof parsed.mealInput === 'string' ? parsed.mealInput : '',
      uploadError: typeof parsed.uploadError === 'string' ? parsed.uploadError : '',
    };
  } catch {
    return fresh;
  }
}

function saveState(state) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

// ============================================================================
// Pure Rendering Helpers
// ============================================================================

function getActiveTeam(state) {
  return TEAMS.find((t) => t.id === state.activeTeamId) || TEAMS[0];
}

function getActiveMember(state, team) {
  const mId = state.activeMemberByTeam[team.id] || 'M1';
  return team.members.find((m) => m.id === mId) || team.members[0];
}

function isRound1Unlocked(state, now = Date.now()) {
  return Boolean(state.demoUnlockRound1 || now >= state.roundDeadlines.r1);
}

function computeOverviewStats(state) {
  const totalTeams = TEAMS.length;
  const totalMembers = TEAMS.reduce((sum, t) => sum + t.members.length, 0);
  const assembledMembers = TEAMS.reduce(
    (sum, t) => sum + t.members.filter((m) => Boolean(state.assembled[m.code])).length,
    0
  );
  const teamsCheckedIn = TEAMS.filter((t) =>
    t.members.some((m) => Boolean(state.assembled[m.code]))
  ).length;
  const fullTeamsCheckedIn = TEAMS.filter((t) =>
    t.members.every((m) => Boolean(state.assembled[m.code]))
  ).length;
  const pptReceived = TEAMS.filter((t) => Boolean(state.pptSubmissions[t.id])).length;

  const mealSlotCounts = {};
  for (const slot of MEAL_SLOTS) mealSlotCounts[slot] = 0;
  let approvedMeals = 0;
  for (const team of TEAMS) {
    for (const member of team.members) {
      const claims = state.mealsClaimed[member.code] || {};
      for (const slot of MEAL_SLOTS) {
        if (claims[slot]) {
          mealSlotCounts[slot]++;
          approvedMeals++;
        }
      }
    }
  }

  return {
    totalTeams,
    totalMembers,
    assembledMembers,
    teamsCheckedIn,
    fullTeamsCheckedIn,
    pptReceived,
    approvedMeals,
    mealSlotCounts,
  };
}

function renderTeamSwitcherHtml(state) {
  return TEAMS.map((team) => {
    const active = team.id === state.activeTeamId;
    const assembledCount = team.members.filter((m) => Boolean(state.assembled[m.code])).length;
    const hasPpt = Boolean(state.pptSubmissions[team.id]);
    return `
      <button type="button" class="pq-team-chip${active ? ' is-active' : ''}" data-select-team="${team.id}" aria-pressed="${active}">
        <div class="pq-team-chip-top">
          <span class="pq-team-code">${escapeHtml(team.code)}</span>
          <span class="pq-badge ${hasPpt ? 'green' : 'cyan'}">${assembledCount}/${team.members.length} In</span>
        </div>
        <span class="pq-team-name">${escapeHtml(team.name)}</span>
        <span class="pq-team-domain">${escapeHtml(team.domain)}</span>
      </button>
    `;
  }).join('');
}

function getRoundModels(state, now = Date.now()) {
  const r1Passed = isRound1Unlocked(state, now);
  const r1Rem = r1Passed ? 0 : Math.max(0, state.roundDeadlines.r1 - now);
  const r2Rem = Math.max(0, state.roundDeadlines.r2 - now);
  const r3Rem = Math.max(0, state.roundDeadlines.r3 - now);

  const pct = (rem, dur) => Math.max(6, Math.min(100, Math.round(((dur - rem) / dur) * 100)));

  return [
    {
      key: 'r1',
      label: 'Round 1 · Ideation',
      timer: r1Passed ? 'PASSED' : formatDuration(r1Rem),
      status: r1Passed ? 'PASSED' : state.hackathonDayLive ? 'LIVE NOW' : 'UPCOMING',
      badgeClass: r1Passed ? 'green' : 'cyan',
      cardClass: r1Passed ? 'is-passed' : 'is-active',
      meta: r1Passed
        ? 'Round 1 cleared · PPT dropzone unlocked'
        : state.hackathonDayLive
          ? 'Live ideation sprint · Pitch lock deadline'
          : 'Ideation & architecture lock countdown',
      progress: r1Passed ? 100 : pct(r1Rem, state.roundDurations.r1),
    },
    {
      key: 'r2',
      label: 'Round 2 · Prototype',
      timer: formatDuration(r2Rem),
      status: r1Passed ? 'NEXT PHASE' : 'QUEUED',
      badgeClass: r1Passed ? 'cyan' : 'amber',
      cardClass: r1Passed ? 'is-active' : '',
      meta: 'Working MVP build & mentor checkpoint',
      progress: pct(r2Rem, state.roundDurations.r2),
    },
    {
      key: 'r3',
      label: 'Final Pitch · Jury',
      timer: formatDuration(r3Rem),
      status: 'FINALE',
      badgeClass: 'cyan',
      cardClass: '',
      meta: 'Grand jury stage demo & ₹60K award',
      progress: pct(r3Rem, state.roundDurations.r3),
    },
  ];
}

function renderRoundsHtml(state, now = Date.now()) {
  return getRoundModels(state, now).map((r) => `
    <article class="pq-round-card ${r.cardClass}" data-round-card="${r.key}">
      <div class="pq-round-top">
        <span class="pq-round-label">${escapeHtml(r.label)}</span>
        <span class="pq-badge ${r.badgeClass}" data-round-status="${r.key}">${escapeHtml(r.status)}</span>
      </div>
      <div class="pq-round-timer" data-round-timer="${r.key}">${escapeHtml(r.timer)}</div>
      <div class="pq-round-meta" data-round-meta="${r.key}">${escapeHtml(r.meta)}</div>
      <div class="pq-progress-track">
        <div class="pq-progress-fill" data-round-progress="${r.key}" style="width:${r.progress}%"></div>
      </div>
    </article>
  `).join('');
}

function renderProblemStatementCardHtml(state, team) {
  const statements = PROBLEM_STATEMENTS[team.domain] || [];
  const selectedCode = state.selectedProblemByTeam[team.id] || statements[0]?.code;

  if (!state.hackathonDayLive) {
    return `
      <div class="pq-card-head">
        <h3 class="pq-card-title">Problem Statement Vault</h3>
        <span class="pq-badge amber">Pre-Event Locked</span>
      </div>
      <div class="pq-ps-locked">
        <div class="pq-ps-redacted">CLASSIFIED · SEALED UNTIL OPENING CEREMONY</div>
        <p style="margin:0 0 12px; color:rgba(230,244,255,0.85);">
          Statements for <strong>${escapeHtml(team.domain)}</strong> unlock automatically when Hackathon Day goes live at 09:00 IST.
        </p>
        <button type="button" class="pq-pill-btn is-live" data-toggle-live>
          Simulate Hackathon Day Live
        </button>
      </div>
    `;
  }

  return `
    <div class="pq-card-head">
      <h3 class="pq-card-title">Problem Statements · ${escapeHtml(team.domain)}</h3>
      <div style="display:flex; align-items:center; gap:8px;">
        <span class="pq-badge green">Hackathon Day Live</span>
        <button type="button" class="pq-mini-btn" data-toggle-live>Pre-Event Lock</button>
      </div>
    </div>
    <div class="pq-ps-list">
      ${statements.map((ps) => {
        const isSelected = ps.code === selectedCode;
        return `
          <div class="pq-ps-item${isSelected ? ' is-selected' : ''}" role="button" tabindex="0" data-select-ps="${ps.code}">
            <div class="pq-ps-item-head">
              <span class="pq-ps-code">${escapeHtml(ps.code)} · ${escapeHtml(ps.difficulty)}</span>
              <span class="pq-badge ${isSelected ? 'cyan' : ''}">${isSelected ? 'Active Selection' : 'Select Track'}</span>
            </div>
            <h4 class="pq-ps-title">${escapeHtml(ps.title)}</h4>
            <p class="pq-ps-desc">${escapeHtml(ps.brief)}</p>
            <p class="pq-ps-desc" style="margin-top:6px; color:#9ceeff;"><strong>Deliverable:</strong> ${escapeHtml(ps.deliverable)}</p>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderPptDropzoneCardHtml(state, team) {
  const unlocked = isRound1Unlocked(state);
  const submission = state.pptSubmissions[team.id];

  return `
    <div class="pq-card-head">
      <h3 class="pq-card-title">Round 1+ PPT Submission</h3>
      <span class="pq-badge ${submission ? 'green' : unlocked ? 'cyan' : 'amber'}">
        ${submission ? 'Submitted' : unlocked ? 'Dropzone Open' : 'Locked · Round 1'}
      </span>
    </div>
    <div class="pq-dropzone${unlocked ? '' : ' is-locked'}" data-ppt-dropzone>
      ${unlocked ? `
        <input class="pq-file-input" type="file" accept=".ppt,.pptx,.pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/pdf" data-ppt-input aria-label="Upload Round 1+ PPT or PDF deck" />
        <div class="pq-dropzone-icon">DROP DECK OR CLICK TO BROWSE</div>
        <p style="margin:0; font-size:0.95rem; color:rgba(232,246,255,0.85);">
          Accepted formats: <strong>.PPT</strong>, <strong>.PPTX</strong>, <strong>.PDF</strong> (max 25 MB) for <strong>${escapeHtml(team.name)}</strong>
        </p>
      ` : `
        <div class="pq-dropzone-icon">LOCKED UNTIL ROUND 1 PASSES</div>
        <p style="margin:0 0 12px; font-size:0.94rem; color:rgba(232,246,255,0.82);">
          Round 1 Ideation must pass before teams can upload their Round 1+ presentation deck.
        </p>
        <button type="button" class="pq-pill-btn is-active" data-toggle-demo-unlock>
          Unlock in Demo Mode
        </button>
      `}
    </div>
    ${state.uploadError ? `<div class="pq-upload-error" role="alert">${escapeHtml(state.uploadError)}</div>` : ''}
    ${submission ? `
      <div class="pq-upload-receipt">
        <div>
          <div style="font-weight:700; color:#b8ffe7;">✓ ${escapeHtml(submission.fileName)}</div>
          <div style="font-size:0.84rem; color:rgba(220,255,240,0.8);">
            ${formatBytes(submission.fileSize)} · Receipt <code>${escapeHtml(submission.receiptId)}</code> · ${formatClockTime(submission.uploadedAt)}
          </div>
        </div>
        <button type="button" class="pq-mini-btn" data-remove-ppt="${team.id}">Remove</button>
      </div>
    ` : ''}
  `;
}

function renderDigitalPassCardHtml(state, team) {
  const activeMember = getActiveMember(state, team);
  const payload = getMemberQrPayload(team, activeMember);
  const isAssembled = Boolean(state.assembled[activeMember.code]);
  const memberMeals = state.mealsClaimed[activeMember.code] || {};
  const qrSvg = renderQrSvg(payload, {
    margin: 2,
    fg: '#07142e',
    bg: '#ffffff',
    label: `QR Pass for ${activeMember.name} (${activeMember.code})`,
  });

  return `
    <div class="pq-card-head">
      <h3 class="pq-card-title">Digital Member QR Pass</h3>
      <span class="pq-badge ${isAssembled ? 'green' : 'cyan'}">${isAssembled ? 'Assembled ✓' : 'Check-In Ready'}</span>
    </div>
    <div class="pq-member-tabs" role="tablist" aria-label="Team members">
      ${team.members.map((m) => {
        const active = m.id === activeMember.id;
        return `
          <button type="button" class="pq-member-chip${active ? ' is-active' : ''}" data-select-member="${m.id}" role="tab" aria-selected="${active}">
            ${escapeHtml(m.name.split(' ')[0])}
          </button>
        `;
      }).join('')}
    </div>
    <div class="pq-pass-card">
      <div class="pq-pass-top">
        <div>
          <h4 class="pq-pass-member">${escapeHtml(activeMember.name)}</h4>
          <div class="pq-pass-role">${escapeHtml(activeMember.role)} · ${escapeHtml(team.name)} (${escapeHtml(team.table)})</div>
        </div>
        <span class="pq-badge cyan">${escapeHtml(activeMember.code)}</span>
      </div>
      <div class="pq-qr-frame" data-qr-svg-wrap>${qrSvg}</div>
      <div class="pq-payload-box" data-qr-payload>${escapeHtml(payload)}</div>
      <div class="pq-pass-actions">
        <button type="button" class="pq-pill-btn" data-copy-payload="${escapeHtml(payload)}">Copy Payload</button>
        <button type="button" class="pq-btn-primary" data-send-to-scanner="${escapeHtml(payload)}">Scan in Organizers ↓</button>
        <button type="button" class="pq-pill-btn" data-download-qr="${escapeHtml(activeMember.code)}">Download SVG</button>
      </div>
      <div style="font:700 0.78rem 'Rajdhani',sans-serif; letter-spacing:0.1em; text-transform:uppercase; color:rgba(215,240,255,0.75); margin-bottom:6px;">
        Digital Food Coupons (No Paper Coupons)
      </div>
      <div class="pq-meal-chips">
        ${MEAL_SLOTS.map((slot) => {
          const claimedAt = memberMeals[slot];
          return `
            <div class="pq-meal-chip${claimedAt ? ' is-claimed' : ''}" title="${claimedAt ? `Claimed at ${formatClockTime(claimedAt)}` : 'Available'}">
              ${escapeHtml(slot)}<br>${claimedAt ? '✓ Claimed' : '○ Open'}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderOrganizerStatsHtml(state) {
  const s = computeOverviewStats(state);
  return `
    <div class="pq-stat-card">
      <div class="pq-stat-label">Teams Checked In</div>
      <div class="pq-stat-value">${s.teamsCheckedIn} / ${s.totalTeams}</div>
      <div class="pq-stat-sub">${s.fullTeamsCheckedIn} full rosters assembled</div>
    </div>
    <div class="pq-stat-card">
      <div class="pq-stat-label">Members Assembled</div>
      <div class="pq-stat-value">${s.assembledMembers} / ${s.totalMembers}</div>
      <div class="pq-stat-sub">${Math.round((s.assembledMembers / s.totalMembers) * 100)}% floor arrival</div>
    </div>
    <div class="pq-stat-card">
      <div class="pq-stat-label">PPT Submissions</div>
      <div class="pq-stat-value">${s.pptReceived} / ${s.totalTeams}</div>
      <div class="pq-stat-sub">Round 1+ decks verified</div>
    </div>
    <div class="pq-stat-card">
      <div class="pq-stat-label">Meal Entries Logged</div>
      <div class="pq-stat-value">${s.approvedMeals}</div>
      <div class="pq-stat-sub">${state.duplicateBlockedCount} duplicate claim${state.duplicateBlockedCount === 1 ? '' : 's'} blocked</div>
    </div>
  `;
}

function renderFeedbackHtml(feedback) {
  if (!feedback) return '';
  return `<div class="pq-scan-feedback ${feedback.tone}" role="status">${escapeHtml(feedback.message)}</div>`;
}

function renderAssemblyPanelHtml(state) {
  const filter = state.rosterFilter;
  const rows = [];
  for (const team of TEAMS) {
    for (const member of team.members) {
      const checkedAt = state.assembled[member.code];
      if (filter === 'assembled' && !checkedAt) continue;
      if (filter === 'pending' && checkedAt) continue;
      rows.push({ team, member, checkedAt });
    }
  }

  return `
    <div class="pq-card-head">
      <h3 class="pq-card-title">Member Assembly Check-In (QR)</h3>
      <span class="pq-badge cyan">Hackathon Day</span>
    </div>
    <form class="pq-scanner-bar" data-assembly-form>
      <input
        class="pq-input"
        type="text"
        name="qrPayload"
        value="${escapeHtml(state.assemblyInput)}"
        placeholder="Scan or paste QR payload (e.g. GENESIS1|T01|M1|AARAV-MEHTA)"
        aria-label="Assembly QR payload input"
      />
      <button type="submit" class="pq-btn-primary">Verify &amp; Check In</button>
    </form>
    <div class="pq-quick-scan-row" aria-label="Quick demo QR payloads">
      <button type="button" class="pq-quick-btn" data-quick-assembly="GENESIS1|T01|M1|AARAV-MEHTA">Scan Aarav (T01)</button>
      <button type="button" class="pq-quick-btn" data-quick-assembly="GENESIS1|T01|M2|DIYA-NAIR">Scan Diya (T01)</button>
      <button type="button" class="pq-quick-btn" data-quick-assembly="GENESIS1|T02|M1|ROHAN-KULKARNI">Scan Rohan (T02)</button>
      <button type="button" class="pq-quick-btn is-invalid" data-quick-assembly="GENESIS1|T99|M9|FAKE-PASS">Test Invalid QR</button>
    </div>
    ${renderFeedbackHtml(state.assemblyFeedback)}
    <div class="pq-filter-row">
      <span style="font:700 0.85rem 'Rajdhani',sans-serif; letter-spacing:0.08em; text-transform:uppercase; color:rgba(220,240,255,0.8);">
        Live Roster (${rows.length})
      </span>
      <div style="display:flex; gap:6px;">
        <button type="button" class="pq-mini-btn" data-roster-filter="all" style="${filter === 'all' ? 'border-color:#31d8ff;background:rgba(49,216,255,0.22);' : ''}">All</button>
        <button type="button" class="pq-mini-btn" data-roster-filter="assembled" style="${filter === 'assembled' ? 'border-color:#31d8ff;background:rgba(49,216,255,0.22);' : ''}">Assembled</button>
        <button type="button" class="pq-mini-btn" data-roster-filter="pending" style="${filter === 'pending' ? 'border-color:#31d8ff;background:rgba(49,216,255,0.22);' : ''}">Pending</button>
      </div>
    </div>
    <div class="pq-roster-list">
      ${rows.length ? rows.map(({ team, member, checkedAt }) => `
        <div class="pq-roster-row">
          <div class="pq-roster-info">
            <span class="pq-roster-name">${escapeHtml(member.name)} <span style="color:var(--cyan,#31d8ff); font-size:0.84rem;">(${escapeHtml(member.code)})</span></span>
            <span class="pq-roster-meta">${escapeHtml(team.name)} · ${escapeHtml(team.table)} ${checkedAt ? `· Checked in at ${formatClockTime(checkedAt)}` : '· Awaiting arrival'}</span>
          </div>
          <div class="pq-roster-actions">
            <span class="pq-badge ${checkedAt ? 'green' : 'amber'}">${checkedAt ? 'Assembled' : 'Pending'}</span>
            ${checkedAt
              ? `<button type="button" class="pq-mini-btn" data-undo-assembly="${member.code}">Undo</button>`
              : `<button type="button" class="pq-mini-btn" data-checkin-member="${member.code}">Check In</button>`}
          </div>
        </div>
      `).join('') : '<div class="pq-empty">No members match this filter.</div>'}
    </div>
  `;
}

function renderMealPanelHtml(state) {
  const stats = computeOverviewStats(state);
  return `
    <div class="pq-card-head">
      <h3 class="pq-card-title">Meal &amp; Food Entry QR Logger</h3>
      <span class="pq-badge green">Zero Paper Coupons</span>
    </div>
    <div class="pq-meal-slots" role="group" aria-label="Select meal slot">
      ${MEAL_SLOTS.map((slot) => {
        const active = slot === state.activeMealSlot;
        return `
          <button type="button" class="pq-meal-slot-btn${active ? ' is-active' : ''}" data-meal-slot="${slot}" aria-pressed="${active}">
            <span>${escapeHtml(slot)}</span>
            <span class="pq-meal-slot-count">${stats.mealSlotCounts[slot]}</span>
          </button>
        `;
      }).join('')}
    </div>
    <form class="pq-scanner-bar" data-meal-form>
      <input
        class="pq-input"
        type="text"
        name="mealQrPayload"
        value="${escapeHtml(state.mealInput)}"
        placeholder="Scan member QR for ${escapeHtml(state.activeMealSlot)}"
        aria-label="Meal QR payload input"
      />
      <button type="submit" class="pq-btn-primary">Log ${escapeHtml(state.activeMealSlot)}</button>
    </form>
    <div class="pq-quick-scan-row">
      <button type="button" class="pq-quick-btn" data-quick-meal="GENESIS1|T01|M1|AARAV-MEHTA">Scan Aarav (T01)</button>
      <button type="button" class="pq-quick-btn" data-quick-meal="GENESIS1|T03|M1|VIKRAMADITYA-SEN">Scan Vikram (T03)</button>
      <button type="button" class="pq-quick-btn is-invalid" data-quick-meal="TAMPERED|QR|CODE">Test Invalid QR</button>
    </div>
    ${renderFeedbackHtml(state.mealFeedback)}
    <div class="pq-filter-row">
      <span style="font:700 0.85rem 'Rajdhani',sans-serif; letter-spacing:0.08em; text-transform:uppercase; color:rgba(220,240,255,0.8);">
        Real-Time Meal Feed (${state.mealLogs.length})
      </span>
    </div>
    <div class="pq-meal-log-list">
      ${state.mealLogs.length ? state.mealLogs.map((log) => {
        const badgeClass = log.status === 'APPROVED' ? 'green' : log.status === 'DUPLICATE' ? 'amber' : 'red';
        return `
          <div class="pq-log-row">
            <div class="pq-roster-info">
              <span class="pq-roster-name">${escapeHtml(log.memberName)} · <span style="color:var(--cyan,#31d8ff);">${escapeHtml(log.meal)}</span></span>
              <span class="pq-roster-meta">${escapeHtml(log.teamName)} (${escapeHtml(log.memberCode)}) · ${formatClockTime(log.timestamp)}</span>
            </div>
            <span class="pq-badge ${badgeClass}">${escapeHtml(log.status)}</span>
          </div>
        `;
      }).join('') : '<div class="pq-empty">No meal entries logged yet.</div>'}
    </div>
  `;
}

function renderPptOverviewStripHtml(state) {
  return TEAMS.map((team) => {
    const ppt = state.pptSubmissions[team.id];
    const assembled = team.members.filter((m) => Boolean(state.assembled[m.code])).length;
    return `
      <div class="pq-ppt-tile">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <strong style="font-size:0.95rem;">${escapeHtml(team.name)}</strong>
          <span class="pq-badge ${ppt ? 'green' : 'amber'}">${ppt ? 'PPT ✓' : 'Pending'}</span>
        </div>
        <div style="font-size:0.82rem; color:rgba(220,240,255,0.75);">
          ${assembled}/${team.members.length} assembled · ${ppt ? escapeHtml(ppt.fileName) : 'No deck uploaded'}
        </div>
      </div>
    `;
  }).join('');
}

export function renderPortalsQr() {
  const state = loadState();
  const team = getActiveTeam(state);
  const naturalR1Passed = Date.now() >= state.roundDeadlines.r1;
  const r1Unlocked = isRound1Unlocked(state);

  return `
    <section id="dashboard" aria-labelledby="pq-dash-heading">
      <div class="pq-header">
        <div>
          <div class="pq-eyebrow"><span class="pq-dot"></span>Participant Command Center</div>
          <h2 id="pq-dash-heading" class="pq-title">Team Dashboard</h2>
          <p class="pq-subtitle">Live round timers, event-day problem statements, Round 1+ deck upload, and member QR passes.</p>
        </div>
        <div class="pq-header-actions">
          <button type="button" class="pq-pill-btn is-live${state.hackathonDayLive ? ' is-active' : ''}" data-toggle-live aria-pressed="${state.hackathonDayLive}">
            ${state.hackathonDayLive ? '● Hackathon Day Live' : '○ Pre-Event Mode'}
          </button>
          <button type="button" class="pq-pill-btn${r1Unlocked ? ' is-active' : ''}" data-toggle-demo-unlock aria-pressed="${r1Unlocked}"${naturalR1Passed ? ' disabled' : ''}>
            ${naturalR1Passed ? '✓ Round 1 Passed' : state.demoUnlockRound1 ? '✓ Round 1 Passed (Demo)' : 'Lock: Round 1 Pending'}
          </button>
        </div>
      </div>

      <div class="pq-team-strip" data-team-switcher>
        ${renderTeamSwitcherHtml(state)}
      </div>

      <div class="pq-rounds-grid" data-rounds-grid>
        ${renderRoundsHtml(state)}
      </div>

      <div class="pq-dash-grid">
        <div class="pq-stack">
          <article class="pq-card" data-ps-card>
            ${renderProblemStatementCardHtml(state, team)}
          </article>
          <article class="pq-card" data-ppt-card>
            ${renderPptDropzoneCardHtml(state, team)}
          </article>
        </div>
        <div class="pq-stack">
          <article class="pq-card" data-pass-card>
            ${renderDigitalPassCardHtml(state, team)}
          </article>
        </div>
      </div>
    </section>

    <section id="organizers" aria-labelledby="pq-org-heading">
      <div class="pq-header">
        <div>
          <div class="pq-eyebrow"><span class="pq-dot"></span>Event Operations Console</div>
          <h2 id="pq-org-heading" class="pq-title">Organizers Console</h2>
          <p class="pq-subtitle">QR assembly check-in, digital meal coupon logging with duplicate prevention, and live submission telemetry.</p>
        </div>
        <div class="pq-header-actions">
          <button type="button" class="pq-pill-btn is-danger" data-reset-demo>Reset Demo Data</button>
        </div>
      </div>

      <div class="pq-stats-grid" data-org-stats>
        ${renderOrganizerStatsHtml(state)}
      </div>

      <div class="pq-org-grid">
        <article class="pq-card" data-org-assembly>
          ${renderAssemblyPanelHtml(state)}
        </article>
        <article class="pq-card" data-org-meals>
          ${renderMealPanelHtml(state)}
        </article>
      </div>

      <div class="pq-team-ppt-strip" data-org-ppt-strip>
        ${renderPptOverviewStripHtml(state)}
      </div>
    </section>
  `;
}

// ============================================================================
// Interactive Controller & Lifecycle
// ============================================================================

let activeDestroy = null;

export function initPortalsQr(container = document) {
  if (activeDestroy) {
    activeDestroy();
    activeDestroy = null;
  }

  const root = container || document;
  const hasExistingDash =
    (typeof Element !== 'undefined' && root instanceof Element && root.id === 'dashboard') ||
    Boolean(root.querySelector?.('#dashboard'));
  const hasExistingOrg =
    (typeof Element !== 'undefined' && root instanceof Element && root.id === 'organizers') ||
    Boolean(root.querySelector?.('#organizers'));

  if (typeof Element !== 'undefined' && root instanceof Element && !hasExistingDash && !hasExistingOrg) {
    root.innerHTML = renderPortalsQr();
  }

  const dashEl =
    typeof Element !== 'undefined' && root instanceof Element && root.id === 'dashboard'
      ? root
      : root.querySelector?.('#dashboard') || null;
  const orgEl =
    typeof Element !== 'undefined' && root instanceof Element && root.id === 'organizers'
      ? root
      : root.querySelector?.('#organizers') || null;
  if (!dashEl && !orgEl) return null;

  let state = loadState();
  let lastR1Unlocked = isRound1Unlocked(state);
  let logSeq = 0;
  const nextLogId = () => `ML-${Date.now().toString(36).toUpperCase()}-${(++logSeq).toString(36).toUpperCase()}`;

  function syncDashboardUi() {
    if (!dashEl) return;
    const now = Date.now();
    const team = getActiveTeam(state);
    const naturalR1Passed = now >= state.roundDeadlines.r1;
    const r1Unlocked = isRound1Unlocked(state, now);
    lastR1Unlocked = r1Unlocked;

    const liveBtn = dashEl.querySelector('[data-toggle-live]');
    if (liveBtn) {
      liveBtn.classList.toggle('is-active', state.hackathonDayLive);
      liveBtn.setAttribute('aria-pressed', String(state.hackathonDayLive));
      liveBtn.textContent = state.hackathonDayLive ? '● Hackathon Day Live' : '○ Pre-Event Mode';
    }

    const demoBtn = dashEl.querySelector('[data-toggle-demo-unlock]');
    if (demoBtn) {
      demoBtn.classList.toggle('is-active', r1Unlocked);
      demoBtn.setAttribute('aria-pressed', String(r1Unlocked));
      demoBtn.disabled = naturalR1Passed;
      demoBtn.textContent = naturalR1Passed
        ? '✓ Round 1 Passed'
        : state.demoUnlockRound1
          ? '✓ Round 1 Passed (Demo)'
          : 'Lock: Round 1 Pending';
    }

    const switcher = dashEl.querySelector('[data-team-switcher]');
    if (switcher) switcher.innerHTML = renderTeamSwitcherHtml(state);

    const roundsGrid = dashEl.querySelector('[data-rounds-grid]');
    if (roundsGrid) roundsGrid.innerHTML = renderRoundsHtml(state);

    const psCard = dashEl.querySelector('[data-ps-card]');
    if (psCard) psCard.innerHTML = renderProblemStatementCardHtml(state, team);

    const pptCard = dashEl.querySelector('[data-ppt-card]');
    if (pptCard) pptCard.innerHTML = renderPptDropzoneCardHtml(state, team);

    const passCard = dashEl.querySelector('[data-pass-card]');
    if (passCard) passCard.innerHTML = renderDigitalPassCardHtml(state, team);
  }

  function syncOrganizersUi() {
    if (!orgEl) return;
    const statsEl = orgEl.querySelector('[data-org-stats]');
    if (statsEl) statsEl.innerHTML = renderOrganizerStatsHtml(state);

    const assemblyEl = orgEl.querySelector('[data-org-assembly]');
    if (assemblyEl) assemblyEl.innerHTML = renderAssemblyPanelHtml(state);

    const mealsEl = orgEl.querySelector('[data-org-meals]');
    if (mealsEl) mealsEl.innerHTML = renderMealPanelHtml(state);

    const pptStripEl = orgEl.querySelector('[data-org-ppt-strip]');
    if (pptStripEl) pptStripEl.innerHTML = renderPptOverviewStripHtml(state);
  }

  function syncAll() {
    saveState(state);
    syncDashboardUi();
    syncOrganizersUi();
  }

  // Non-destructive 1-second timer tick (only updates timer nodes unless Round 1 unlocks)
  function tickCountdowns() {
    if (!dashEl) return;
    const now = Date.now();
    const unlockedNow = isRound1Unlocked(state, now);
    if (unlockedNow !== lastR1Unlocked) {
      syncDashboardUi();
      return;
    }
    const models = getRoundModels(state, now);
    for (const r of models) {
      const card = dashEl.querySelector(`[data-round-card="${r.key}"]`);
      if (card) {
        card.className = `pq-round-card ${r.cardClass}`.trim();
      }
      const timerEl = dashEl.querySelector(`[data-round-timer="${r.key}"]`);
      if (timerEl) timerEl.textContent = r.timer;
      const statusEl = dashEl.querySelector(`[data-round-status="${r.key}"]`);
      if (statusEl) {
        statusEl.className = `pq-badge ${r.badgeClass}`;
        statusEl.textContent = r.status;
      }
      const metaEl = dashEl.querySelector(`[data-round-meta="${r.key}"]`);
      if (metaEl) metaEl.textContent = r.meta;
      const progEl = dashEl.querySelector(`[data-round-progress="${r.key}"]`);
      if (progEl) progEl.style.width = `${r.progress}%`;
    }
  }

  const timerId = setInterval(tickCountdowns, 1000);

  function handlePptFile(file) {
    if (!file) return;
    const team = getActiveTeam(state);
    if (!isRound1Unlocked(state)) {
      state.uploadError = 'Round 1 has not passed yet. Unlock Demo Mode to test deck upload.';
      syncAll();
      return;
    }

    const name = file.name || '';
    const lower = name.toLowerCase();
    const validExt = ALLOWED_PPT_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      state.uploadError = `Unsupported file "${name}". Please upload a .ppt, .pptx, or .pdf presentation.`;
      syncAll();
      return;
    }
    if (!Number.isFinite(file.size) || file.size <= 0) {
      state.uploadError = `File "${name}" is empty or unreadable (0 bytes).`;
      syncAll();
      return;
    }
    if (file.size > MAX_PPT_BYTES) {
      state.uploadError = `File "${name}" exceeds the 25 MB limit (${formatBytes(file.size)}).`;
      syncAll();
      return;
    }

    state.uploadError = '';
    const receiptSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    state.pptSubmissions[team.id] = {
      fileName: name,
      fileSize: file.size,
      uploadedAt: new Date().toISOString(),
      receiptId: `PPT-${team.id}-${receiptSuffix}`,
    };
    syncAll();
  }

  function processAssemblyScan(rawPayload) {
    state.assemblyInput = rawPayload;
    const match = resolveMemberByQrPayload(rawPayload);
    if (!match) {
      state.assemblyFeedback = {
        tone: 'err',
        message: `Invalid QR payload "${String(rawPayload || '').trim() || '(empty)'}" — member not found in Genesis 1.0 roster.`,
      };
      syncAll();
      return;
    }

    const { team, member } = match;
    const existing = state.assembled[member.code];
    if (existing) {
      state.assemblyFeedback = {
        tone: 'warn',
        message: `${member.name} (${team.name}) is already marked assembled at ${formatClockTime(existing)}.`,
      };
      syncAll();
      return;
    }

    const nowIso = new Date().toISOString();
    state.assembled[member.code] = nowIso;
    state.assemblyInput = '';
    state.assemblyFeedback = {
      tone: 'ok',
      message: `✓ Assembled: ${member.name} (${member.code}) · ${team.name} (${team.table}) checked in at ${formatClockTime(nowIso)}.`,
    };
    syncAll();
  }

  function processMealScan(rawPayload) {
    state.mealInput = rawPayload;
    const meal = state.activeMealSlot;
    const match = resolveMemberByQrPayload(rawPayload);
    const nowIso = new Date().toISOString();

    if (!match) {
      state.mealLogs.unshift({
        id: nextLogId(),
        memberCode: 'UNKNOWN',
        memberName: 'Unverified QR',
        teamName: 'Rejected',
        teamCode: '---',
        meal,
        timestamp: nowIso,
        status: 'INVALID',
      });
      state.mealLogs = state.mealLogs.slice(0, 40);
      state.mealFeedback = {
        tone: 'err',
        message: `Invalid QR payload "${String(rawPayload || '').trim() || '(empty)'}" — meal entry denied.`,
      };
      syncAll();
      return;
    }

    const { team, member } = match;
    const memberClaims = state.mealsClaimed[member.code] || {};
    if (memberClaims[meal]) {
      state.duplicateBlockedCount += 1;
      state.mealLogs.unshift({
        id: nextLogId(),
        memberCode: member.code,
        memberName: member.name,
        teamName: team.name,
        teamCode: team.code,
        meal,
        timestamp: nowIso,
        status: 'DUPLICATE',
      });
      state.mealLogs = state.mealLogs.slice(0, 40);
      state.mealFeedback = {
        tone: 'warn',
        message: `DUPLICATE CLAIM BLOCKED: ${member.name} (${member.code}) already claimed ${meal} at ${formatClockTime(memberClaims[meal])}.`,
      };
      syncAll();
      return;
    }

    state.mealsClaimed[member.code] = { ...memberClaims, [meal]: nowIso };
    state.mealInput = '';
    state.mealLogs.unshift({
      id: nextLogId(),
      memberCode: member.code,
      memberName: member.name,
      teamName: team.name,
      teamCode: team.code,
      meal,
      timestamp: nowIso,
      status: 'APPROVED',
    });
    state.mealLogs = state.mealLogs.slice(0, 40);
    state.mealFeedback = {
      tone: 'ok',
      message: `✓ ${meal} logged for ${member.name} (${team.name}) at ${formatClockTime(nowIso)}. Digital coupon redeemed.`,
    };
    syncAll();
  }

  function onDashClick(e) {
    const teamBtn = e.target.closest('[data-select-team]');
    if (teamBtn) {
      state.activeTeamId = teamBtn.getAttribute('data-select-team');
      state.uploadError = '';
      syncAll();
      return;
    }

    const memberBtn = e.target.closest('[data-select-member]');
    if (memberBtn) {
      state.activeMemberByTeam[state.activeTeamId] = memberBtn.getAttribute('data-select-member');
      syncAll();
      return;
    }

    if (e.target.closest('[data-toggle-live]')) {
      state.hackathonDayLive = !state.hackathonDayLive;
      syncAll();
      return;
    }

    if (e.target.closest('[data-toggle-demo-unlock]')) {
      state.demoUnlockRound1 = !state.demoUnlockRound1;
      state.uploadError = '';
      syncAll();
      return;
    }

    const psBtn = e.target.closest('[data-select-ps]');
    if (psBtn) {
      state.selectedProblemByTeam[state.activeTeamId] = psBtn.getAttribute('data-select-ps');
      syncAll();
      return;
    }

    const removePptBtn = e.target.closest('[data-remove-ppt]');
    if (removePptBtn) {
      const tId = removePptBtn.getAttribute('data-remove-ppt');
      delete state.pptSubmissions[tId];
      state.uploadError = '';
      syncAll();
      return;
    }

    const copyBtn = e.target.closest('[data-copy-payload]');
    if (copyBtn) {
      const payload = copyBtn.getAttribute('data-copy-payload');
      const original = copyBtn.textContent;
      const showCopied = (ok) => {
        copyBtn.textContent = ok ? 'Copied ✓' : 'Select & Copy';
        setTimeout(() => {
          if (copyBtn.isConnected) copyBtn.textContent = original;
        }, 1400);
      };
      if (globalThis.navigator?.clipboard?.writeText) {
        globalThis.navigator.clipboard.writeText(payload).then(
          () => showCopied(true),
          () => showCopied(false)
        );
      } else if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
        const ta = document.createElement('textarea');
        ta.value = payload;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
          ok = document.execCommand('copy');
        } catch {
          ok = false;
        }
        ta.remove();
        showCopied(ok);
      } else {
        showCopied(false);
      }
      return;
    }

    const sendBtn = e.target.closest('[data-send-to-scanner]');
    if (sendBtn) {
      const payload = sendBtn.getAttribute('data-send-to-scanner');
      state.assemblyInput = payload;
      state.mealInput = payload;
      syncAll();
      orgEl?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      return;
    }

    const dlBtn = e.target.closest('[data-download-qr]');
    if (dlBtn) {
      const code = dlBtn.getAttribute('data-download-qr');
      const svgEl = dashEl.querySelector('[data-qr-svg-wrap] svg');
      if (svgEl && typeof Blob !== 'undefined' && typeof URL?.createObjectURL === 'function') {
        const blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${code}-pass.svg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }
  }

  function onDashKeydown(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      const psBtn = e.target.closest('[data-select-ps]');
      if (psBtn) {
        e.preventDefault();
        state.selectedProblemByTeam[state.activeTeamId] = psBtn.getAttribute('data-select-ps');
        syncAll();
      }
    }
  }

  function onDashChange(e) {
    if (e.target.matches('[data-ppt-input]')) {
      handlePptFile(e.target.files?.[0]);
    }
  }

  function onDashDragOver(e) {
    const dz = e.target.closest('[data-ppt-dropzone]');
    if (!dz) return;
    e.preventDefault();
    if (!dz.classList.contains('is-locked')) dz.classList.add('is-dragover');
  }

  function onDashDragLeave(e) {
    const dz = e.target.closest('[data-ppt-dropzone]');
    if (!dz) return;
    if (e.relatedTarget && typeof dz.contains === 'function' && dz.contains(e.relatedTarget)) return;
    dz.classList.remove('is-dragover');
  }

  function onDashDrop(e) {
    const dz = e.target.closest('[data-ppt-dropzone]');
    if (!dz) return;
    e.preventDefault();
    dz.classList.remove('is-dragover');
    handlePptFile(e.dataTransfer?.files?.[0]);
  }

  function onOrgClick(e) {
    if (e.target.closest('[data-reset-demo]')) {
      state = createInitialState();
      syncAll();
      return;
    }

    const filterBtn = e.target.closest('[data-roster-filter]');
    if (filterBtn) {
      state.rosterFilter = filterBtn.getAttribute('data-roster-filter');
      syncAll();
      return;
    }

    const quickAsm = e.target.closest('[data-quick-assembly]');
    if (quickAsm) {
      processAssemblyScan(quickAsm.getAttribute('data-quick-assembly'));
      return;
    }

    const checkinBtn = e.target.closest('[data-checkin-member]');
    if (checkinBtn) {
      processAssemblyScan(checkinBtn.getAttribute('data-checkin-member'));
      return;
    }

    const undoBtn = e.target.closest('[data-undo-assembly]');
    if (undoBtn) {
      const code = undoBtn.getAttribute('data-undo-assembly');
      delete state.assembled[code];
      state.assemblyFeedback = {
        tone: 'warn',
        message: `Check-in reverted for ${code}.`,
      };
      syncAll();
      return;
    }

    const mealSlotBtn = e.target.closest('[data-meal-slot]');
    if (mealSlotBtn) {
      state.activeMealSlot = mealSlotBtn.getAttribute('data-meal-slot');
      syncAll();
      return;
    }

    const quickMeal = e.target.closest('[data-quick-meal]');
    if (quickMeal) {
      processMealScan(quickMeal.getAttribute('data-quick-meal'));
    }
  }

  function onOrgSubmit(e) {
    if (e.target.matches('[data-assembly-form]')) {
      e.preventDefault();
      const input = e.target.querySelector('input[name="qrPayload"]');
      const hadFocus = typeof document !== 'undefined' && document.activeElement === input;
      processAssemblyScan(input?.value || '');
      if (hadFocus) orgEl?.querySelector('input[name="qrPayload"]')?.focus?.();
      return;
    }

    if (e.target.matches('[data-meal-form]')) {
      e.preventDefault();
      const input = e.target.querySelector('input[name="mealQrPayload"]');
      const hadFocus = typeof document !== 'undefined' && document.activeElement === input;
      processMealScan(input?.value || '');
      if (hadFocus) orgEl?.querySelector('input[name="mealQrPayload"]')?.focus?.();
    }
  }

  function onOrgInput(e) {
    if (e.target.name === 'qrPayload') state.assemblyInput = e.target.value;
    if (e.target.name === 'mealQrPayload') state.mealInput = e.target.value;
  }

  dashEl?.addEventListener('click', onDashClick);
  dashEl?.addEventListener('keydown', onDashKeydown);
  dashEl?.addEventListener('change', onDashChange);
  dashEl?.addEventListener('dragover', onDashDragOver);
  dashEl?.addEventListener('dragleave', onDashDragLeave);
  dashEl?.addEventListener('drop', onDashDrop);

  orgEl?.addEventListener('click', onOrgClick);
  orgEl?.addEventListener('submit', onOrgSubmit);
  orgEl?.addEventListener('input', onOrgInput);

  const destroy = () => {
    clearInterval(timerId);
    dashEl?.removeEventListener('click', onDashClick);
    dashEl?.removeEventListener('keydown', onDashKeydown);
    dashEl?.removeEventListener('change', onDashChange);
    dashEl?.removeEventListener('dragover', onDashDragOver);
    dashEl?.removeEventListener('dragleave', onDashDragLeave);
    dashEl?.removeEventListener('drop', onDashDrop);
    orgEl?.removeEventListener('click', onOrgClick);
    orgEl?.removeEventListener('submit', onOrgSubmit);
    orgEl?.removeEventListener('input', onOrgInput);
  };

  activeDestroy = destroy;
  return {
    destroy,
    getState: () => structuredClone(state),
  };
}
