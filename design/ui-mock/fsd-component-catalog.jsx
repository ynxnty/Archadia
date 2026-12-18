import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useMemo,
} from 'react';
import {
  FolderGit2,
  FolderOpen,
  FileCode,
  FileText,
  GitBranch,
  Search,
  Plus,
  Github,
  Tag,
  Sun,
  Moon,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Check,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Compass,
  Clock,
  Pause,
  Play,
  RefreshCw,
  ArrowUpRight,
  Layers,
  X,
  ArrowLeft,
  GitPullRequest,
  Network,
  Columns2,
  CircleDot,
  ArrowRight,
  Database,
  Cpu,
  Radio,
  Cable,
  Layout,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  GitCommit,
  GripHorizontal,
  Server,
  FileSearch,
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Trash2,
  WifiOff,
  Settings,
  Lock,
  Info,
  Save,
  BookOpen,
  Code2,
  Box,
  Palette,
  Sliders,
  Terminal,
  Copy,
  FlaskConical,
} from 'lucide-react';

// ============================================================================
// 0. APP LAYER: Global UI Environment Context (Zero `isDark` Prop Drilling!)
//    FSD Path: src/renderer/shared/config/ui-env-context.tsx
// ============================================================================

const UIEnvContext = createContext({
  theme: 'light',
  isDark: false,
  toggleTheme: () => {},
  motionEnabled: true,
  toggleMotion: () => {},
  stressMode: false,
  toggleStressMode: () => {},
  triggerToast: (_msg) => {},
});

function useUIEnv() {
  return useContext(UIEnvContext);
}

// ============================================================================
// SHARED CONTRACTS / v2 MOCK DOMAIN DATA (Standard + Monorepo Stress-Test)
// FSD Path: src/shared-contracts/mocks/*
// ============================================================================

const WORKSPACES_DATA = [
  {
    id: 'archadia',
    org: 'acme',
    name: 'archadia',
    branch: 'main',
    localPath: '~/dev/acme/archadia',
    lastOpened: '2m ago',
    openPrs: 6,
    adrsCount: 7,
    adrDir: 'docs/adr',
    hasFlow: true,
    originUrl: 'https://github.com/acme/archadia.git',
    tree: [
      {
        name: '.ael',
        type: 'dir',
        badge: 'spec',
        children: [
          { name: 'architecture.ael', type: 'file', kind: 'ael' },
          { name: 'dataflow.json', type: 'file', kind: 'ael' },
        ],
      },
      {
        name: 'docs/adr',
        type: 'dir',
        badge: '7 ADRs',
        children: [
          { name: '0015-zero-copy-ast-worker-pool.md', type: 'file', kind: 'adr' },
          { name: '0014-safe-storage-keychain-rotation.md', type: 'file', kind: 'adr' },
          { name: '0012-orpc-messageport.md', type: 'file', kind: 'adr' },
        ],
      },
    ],
  },
  {
    id: 'enterprise-observability-monorepo',
    org: 'acme-cloud-platform',
    name: 'enterprise-observability-monorepo',
    branch: 'feat/distributed-otlp-arrow-columnar-ingestion-pipeline-v4',
    localPath: '~/dev/acme-cloud-platform/enterprise-observability-monorepo/packages/collector-core',
    lastOpened: '38m ago',
    openPrs: 19,
    adrsCount: 24,
    adrDir: 'docs/architecture/decisions',
    hasFlow: true,
    originUrl: 'https://github.com/acme-cloud-platform/enterprise-observability-monorepo.git',
    tree: [
      {
        name: '.ael',
        type: 'dir',
        badge: 'spec',
        children: [
          { name: 'collector-topology-boundaries.ael', type: 'file', kind: 'ael' },
          { name: 'cross-region-replication-flow.json', type: 'file', kind: 'ael' },
        ],
      },
      {
        name: 'docs/architecture/decisions',
        type: 'dir',
        badge: '24 ADRs',
        children: [
          { name: '0024-apache-arrow-zero-copy-ipc-batches.md', type: 'file', kind: 'adr' },
          { name: '0023-backpressure-adaptive-tail-sampling.md', type: 'file', kind: 'adr' },
        ],
      },
    ],
  },
  {
    id: 'payment-core',
    org: 'acme',
    name: 'payment-core',
    branch: 'feat/ledger-v2',
    localPath: '~/dev/acme/payment-core',
    lastOpened: '3h ago',
    openPrs: 4,
    adrsCount: 9,
    adrDir: 'docs/adr',
    hasFlow: false,
    originUrl: 'https://github.com/acme/payment-core.git',
    tree: [
      {
        name: '.ael',
        type: 'dir',
        badge: 'spec',
        children: [{ name: 'ledger-boundaries.ael', type: 'file', kind: 'ael' }],
      },
    ],
  },
];

const V2_COMPONENTS = [
  {
    id: 'renderer-fsd',
    label: 'Renderer / FSD',
    type: 'FRONTEND',
    layer: 'Presentation',
    icon: 'layout',
    iconGradient: 'from-[#2B8B84] to-[#243D78]',
    pathGlob: 'src/renderer/{pages,widgets,features,entities,shared}/**',
    tech: 'React · TanStack · Zustand',
    x: 30,
    y: 115,
    aelInvariants: [
      'forbid import from src/main/** and src/worker/**',
      'enforce strict FSD unidirectional slice imports (Steiger)',
      'require oRPC client for all cross-process calls',
    ],
    relatedAdrs: ['ADR-0015', 'ADR-0012', 'ADR-0009'],
  },
  {
    id: 'orpc-bridge',
    label: 'oRPC Bridge',
    type: 'IPC LAYER',
    layer: 'Boundary',
    icon: 'cable',
    iconGradient: 'from-[#3AA7A0] to-[#243D78]',
    pathGlob: 'src/main/rpc/**',
    tech: 'oRPC · MessagePort · Zod',
    x: 345,
    y: 115,
    aelInvariants: [
      'validate all procedure inputs and outputs with Zod schemas',
      'forbid binding local TCP/HTTP ports on host machine',
    ],
    relatedAdrs: ['ADR-0012', 'ADR-0014'],
  },
  {
    id: 'main-process',
    label: 'Main Process',
    type: 'ELECTRON',
    layer: 'Orchestrator',
    icon: 'server',
    iconGradient: 'from-[#243D78] to-[#162752]',
    pathGlob: 'src/main/app/**',
    tech: 'Electron 34 · Lifecycle',
    x: 660,
    y: 20,
    aelInvariants: [
      'enforce sandbox: true & contextIsolation: true',
      'offload all AST/Git/FS scans > 5ms to UtilityProcess',
    ],
    relatedAdrs: ['ADR-0012', 'ADR-0014', 'ADR-0004'],
  },
  {
    id: 'keychain-vault',
    label: 'Keychain / Auth Vault',
    type: 'SECURITY',
    layer: 'Credential Store',
    icon: 'shield',
    iconGradient: 'from-[#243D78] via-[#2B8B84] to-[#1D6362]',
    pathGlob: 'src/main/security/{keychain,pat,gh-cli}/**',
    tech: 'safeStorage · gh CLI · PAT',
    x: 660,
    y: 115,
    aelInvariants: [
      'never persist plaintext tokens in SQLite or JSON config files',
      'never expose raw PAT strings across MessagePort to Renderer',
      'reuse gh CLI tokens on demand via gh auth token; never copy or store them',
      'enforce read-only GitHub scopes (Metadata, Contents, Issues, Pull requests: Read-only)',
      'fall back to an in-memory PAT session when OS keyring is unavailable',
    ],
    relatedAdrs: ['ADR-0014', 'ADR-0012'],
  },
  {
    id: 'utility-process',
    label: 'UtilityProcess',
    type: 'COMPUTE',
    layer: 'Isolate',
    icon: 'cpu',
    iconGradient: 'from-[#2B8B84] to-[#1D6362]',
    pathGlob: 'src/worker/runtime/**',
    tech: 'Node Worker · MessagePort',
    x: 660,
    y: 255,
    aelInvariants: [
      'execute exclusively inside Electron UtilityProcess isolate',
      'zero synchronous fs.* calls on Main thread',
    ],
    relatedAdrs: ['ADR-0015', 'ADR-0011', 'ADR-0009'],
  },
  {
    id: 'sqlite-drizzle',
    label: 'SQLite + Drizzle',
    type: 'STORAGE',
    layer: 'Persistence',
    icon: 'database',
    iconGradient: 'from-[#2D509A] to-[#243D78]',
    pathGlob: 'src/main/db/**',
    tech: 'SQLite · Drizzle ORM',
    x: 980,
    y: 20,
    aelInvariants: ['auto-run bundled Drizzle migrate() on boot (<15ms)'],
    relatedAdrs: ['ADR-0013', 'ADR-0012', 'ADR-0004'],
  },
  {
    id: 'github-sync',
    label: 'GitHub Sync',
    type: 'ADAPTER',
    layer: 'Remote & FS',
    icon: 'radio',
    iconGradient: 'from-[#3CA69E] to-[#2B8B84]',
    pathGlob: 'src/main/{github,watcher}/**',
    tech: '@parcel/watcher · REST',
    x: 980,
    y: 115,
    aelInvariants: ['coalesce rapid FS bursts over a 150ms debounce window'],
    relatedAdrs: ['ADR-0013', 'ADR-0011', 'ADR-0014'],
  },
  {
    id: 'ael-adr-parser',
    label: 'AEL / ADR Parser',
    type: 'PARSER',
    layer: 'Static Engine',
    icon: 'parser',
    iconGradient: 'from-[#2B8B84] via-[#28647E] to-[#243D78]',
    pathGlob: 'src/worker/parser/**',
    tech: 'AST · Markdown · Globs',
    x: 980,
    y: 255,
    aelInvariants: ['100% deterministic static parsing (zero LLM inference calls)'],
    relatedAdrs: ['ADR-0015', 'ADR-0009', 'ADR-0011'],
  },
];

const V2_PRS = [
  {
    id: 'PR-152',
    number: 152,
    title:
      'End-to-end streaming AST & .ael/ incremental graph pipeline with zero-copy MessagePort batching across monorepo workspaces',
    status: 'Open',
    author: 'k.tanaka',
    branch: 'feat/streaming-zero-copy-ael-graph-indexer-monorepo',
    updatedAt: '4m ago',
    additions: 864,
    deletions: 192,
    summary: `Refactors the entire repository indexing pipeline so large multi-package monorepos (50,000+ tracked source files and 120+ ADR Markdown documents) never stall the Electron Main process or cause frame drops during Spatial Canvas pan/zoom gestures.

Key architectural changes introduced in this Pull Request:
1. Splits .ael/ specification parsing into a two-phase incremental AST pass inside UtilityProcess, caching unchanged directory subtrees by git tree SHA.
2. Streams batch invalidation diffs over a dedicated MessagePort directly into SQLite WAL transactions.`,
    impactedNodes: {
      'renderer-fsd': { additions: 148, deletions: 41 },
      'orpc-bridge': { additions: 112, deletions: 24 },
      'utility-process': { additions: 214, deletions: 52 },
      'ael-adr-parser': { additions: 268, deletions: 49 },
    },
    changedFiles: [
      { path: 'src/worker/parser/ast/visitors/incremental-boundary-glob-resolver.ts', componentId: 'ael-adr-parser', adds: '+118', dels: '-19' },
      { path: 'src/worker/runtime/pool/zero-copy-transferable-batch-queue.ts', componentId: 'utility-process', adds: '+112', dels: '-28' },
      { path: 'src/main/rpc/procedures/architecture-graph-stream.router.ts', componentId: 'orpc-bridge', adds: '+78', dels: '-15' },
    ],
    unmappedFiles: [
      { path: 'docs/runbook/incremental-indexing-troubleshooting.md', adds: '+18', dels: '-2' },
      { path: 'scripts/benchmarks/parse-ael-50k.sh', adds: '+42', dels: '-0' },
    ],
  },
  {
    id: 'PR-149',
    number: 149,
    title:
      'GitHub Auth with Fine-Grained PAT and gh CLI Credential Reuse (safeStorage + Keyring Fallback)',
    status: 'Open',
    author: 'a.sato',
    branch: 'feat/github-auth-pat-gh-cli',
    updatedAt: '27m ago',
    additions: 348,
    deletions: 64,
    summary: `Implements the v1 GitHub authentication strategy from ADR-0004:
- Fine-grained Personal Access Token registration with read-only scope guidance.
- On-demand reuse of local gh CLI credentials without storing the token.
- Non-blocking banner and in-memory PAT fallback when safeStorage / OS keyring is unavailable.
Priority is PAT -> gh CLI -> unauthenticated. OAuth Device Flow is out of scope for v1.`,
    impactedNodes: {
      'keychain-vault': { additions: 196, deletions: 28 },
      'github-sync': { additions: 94, deletions: 22 },
      'orpc-bridge': { additions: 24, deletions: 6 },
    },
    changedFiles: [
      { path: 'src/main/security/keychain/safe-storage-encrypted-vault.ts', componentId: 'keychain-vault', adds: '+88', dels: '-12' },
      { path: 'src/main/security/pat/pat-input-validator.ts', componentId: 'keychain-vault', adds: '+62', dels: '-8' },
      { path: 'src/main/security/keychain/linux-kwallet-secret-service-guard.ts', componentId: 'keychain-vault', adds: '+14', dels: '-2' },
      { path: 'src/main/github/client/etag-conditional-rest-fetcher.ts', componentId: 'github-sync', adds: '+64', dels: '-15' },
    ],
  },
  {
    id: 'PR-142',
    number: 142,
    title: 'oRPC IPC Migration',
    status: 'Open',
    author: 'k.tanaka',
    branch: 'feat/orpc-ipc-migration',
    updatedAt: '5h ago',
    additions: 142,
    deletions: 28,
    summary:
      'Replaces manual ipcMain/preload channels with typed oRPC procedures over Electron MessagePort and enforces Zod runtime validation.',
    impactedNodes: {
      'renderer-fsd': { additions: 34, deletions: 12 },
      'orpc-bridge': { additions: 84, deletions: 19 },
    },
    changedFiles: [
      { path: 'src/main/rpc/router.ts', componentId: 'orpc-bridge', adds: '+48', dels: '-11' },
      { path: 'src/renderer/shared/api/orpc.ts', componentId: 'renderer-fsd', adds: '+22', dels: '-8' },
    ],
  },
];

const V2_ADRS = {
  'ADR-0015': {
    id: 'ADR-0015',
    title: 'Streaming Incremental AST & .ael/ Subtree Indexing Pipeline for 50k+ File Monorepos',
    status: 'Accepted',
    date: '2026-12-14',
    filePath: 'docs/adr/0015-zero-copy-ast-worker-pool.md',
    context:
      'Full-repository .ael/ glob evaluation on 50,000+ file monorepos took ~1,900ms on cold start and spiked UtilityProcess RSS memory above 620MB.',
    decision:
      'Partition .ael/ boundary evaluation by top-level workspace package keyed by git tree SHA digests and stream compact binary delta batches over MessagePort.',
    sequenceActors: ['UtilityProcess', 'AEL / ADR Parser', 'SQLite + Drizzle'],
    sequenceSteps: [
      { from: 0, to: 0, label: '1. Compare git tree SHA per subtree' },
      { from: 0, to: 1, label: '2. parseDirtySubtrees(changedGlobs[])' },
      { from: 1, to: 1, label: '3. Extract .ael/ + Mermaid AST' },
      { from: 1, to: 0, label: '4. Return compact GraphDeltaPayload' },
      { from: 0, to: 2, label: '5. BEGIN WAL TX -> upsertDelta()' },
      { from: 2, to: 0, label: '6. COMMIT OK (9ms)' },
      { from: 0, to: 0, label: '7. Emit invalidateQueries(graph)' },
    ],
    consequences: {
      positive: [
        'Reduces warm branch-switch re-indexing time on 50k-file monorepos from ~1,900ms down to 28ms p95.',
        'Cuts peak UtilityProcess heap usage by 68% via streaming diff readers.',
        'Preserves 60fps canvas pan/zoom responsiveness during background indexing.',
      ],
      tradeoffs: [
        'Adds cache-invalidation bookkeeping when .ael/ root macro definitions are edited.',
        'Requires SQLite migration 0007 to store per-directory git tree SHA digests.',
      ],
    },
  },
  'ADR-0014': {
    id: 'ADR-0014',
    title: 'GitHub Auth via gh CLI Credential Reuse & Encrypted Fine-Grained PATs (No OAuth Device Flow)',
    status: 'Proposed',
    date: '2026-12-10',
    filePath: 'docs/adr/0014-github-auth-gh-cli-and-pat.md',
    context:
      'Storing plaintext GitHub tokens in local SQLite or JSON config files creates unacceptable credential leakage risks across personal and SSO org repos. OAuth Device Flow needs an OAuth App, a coarse repo scope, and many polling/expiry states.',
    decision:
      'Use two read-only auth methods in v1: reuse local gh CLI credentials on demand (never stored) and encrypt fine-grained PATs with Electron safeStorage. Priority: PAT -> gh CLI -> unauthenticated. When OS keyring is unavailable, keep PAT in memory for the session and show a non-blocking banner.',
    sequenceActors: ['Renderer / FSD', 'Keychain / Auth Vault', 'GitHub Sync'],
    sequenceSteps: [
      { from: 0, to: 1, label: '1. orpc.auth.status()' },
      { from: 1, to: 1, label: '2. Decrypt PAT or run gh auth token' },
      { from: 1, to: 2, label: '3. Inject Authorization header (read-only)' },
      { from: 2, to: 0, label: '4. Synced PRs (token never exposed)' },
    ],
    consequences: {
      positive: [
        'Zero plaintext secrets ever touch SQLite tables, logs, or Renderer heap memory.',
        'Instant zero-config onboarding when a valid `gh` CLI session is detected.',
        'Fine-grained PATs limit permissions to Metadata, Contents, Issues, and Pull requests reads.',
      ],
      tradeoffs: [
        'Headless Linux without unlocked Secret Service / KWallet requires an in-memory PAT session fallback plus a non-blocking banner.',
        'Users without gh CLI must create and paste a fine-grained PAT manually.',
      ],
    },
  },
};

const V2_ISSUES = [
  {
    id: 'ISS-219',
    number: 219,
    title:
      'Memory spike and 1.8s frame hitch when indexing monorepos with >50,000 files and deeply nested .ael/ glob overrides',
    status: 'Open',
    labels: [
      'performance',
      'utility-process',
      'monorepo-scale',
      'ael-parser',
      'memory-footprint',
      'high-priority',
      'v1.0-blocker',
    ],
    assignee: 'k.tanaka',
    description:
      'Reproduction on Arch Linux (Wayland) & macOS Sequoia: switching branches across 54,200 files climbs UtilityProcess heap to ~630MB. Verify unbroken path wrapping: packages/telemetry-collector/src/renderer/features/distributed-trace-flamegraph/model/adapters/otlp-arrow-batch-decoder.worker.ts',
  },
  {
    id: 'ISS-204',
    number: 204,
    title: 'Validate all IPC payloads at boundary with Zod',
    status: 'Open',
    labels: ['security', 'ipc', 'v1.0'],
    assignee: 'k.tanaka',
    description:
      'Ensure every oRPC procedure enforces strict Zod input and output validation so malformed Renderer payloads are rejected.',
  },
];

// ============================================================================
// 1. SHARED/LIB: Pure Geometry & v2 Folded-Ribbon 'A' Emblem Precomputation
// ============================================================================

// FSD Path: src/renderer/shared/lib/orthogonal-path.ts
function buildOrthogonalPath(
  x1,
  y1,
  x2,
  y2,
  channelRatio = 0.5,
  labelSegment = 'mid',
  radius = 8
) {
  const dy = y2 - y1;
  const dx = x2 - x1;

  if (Math.abs(dy) < 2) {
    return {
      pathD: `M ${x1} ${y1} L ${x2} ${y2}`,
      labelX: (x1 + x2) / 2,
      labelY: y1,
    };
  }

  const midX = x1 + dx * channelRatio;
  const signY = dy > 0 ? 1 : -1;
  const signX1 = midX >= x1 ? 1 : -1;
  const signX2 = x2 >= midX ? 1 : -1;

  const r = Math.min(
    radius,
    Math.abs(dy) / 2,
    Math.abs(midX - x1) / 2,
    Math.abs(x2 - midX) / 2
  );

  const pathD = [
    `M ${x1} ${y1}`,
    `L ${midX - signX1 * r} ${y1}`,
    `Q ${midX} ${y1} ${midX} ${y1 + signY * r}`,
    `L ${midX} ${y2 - signY * r}`,
    `Q ${midX} ${y2} ${midX + signX2 * r} ${y2}`,
    `L ${x2} ${y2}`,
  ].join(' ');

  const labelX =
    labelSegment === 'start'
      ? (x1 + midX) / 2
      : labelSegment === 'mid'
      ? (x1 + x2) / 2
      : (midX + x2) / 2;
  const labelY = labelSegment === 'start' ? y1 : labelSegment === 'mid' ? (y1 + y2) / 2 : y2;

  return { pathD, labelX, labelY };
}

// FSD Path: src/renderer/shared/lib/emblem-ascii.ts (Exact v2 3-Layer Folded Ribbon 'A')
const EMBLEM_COLS = 64;
const EMBLEM_ROWS = 29;

const EMBLEM_RIBBON_LAYERS = [
  // Layer 0 (Back): Cobalt under-arch & right wing loop
  {
    layer: 0,
    width: 0.088,
    points: [
      { pos: [-0.56, 0.24], color: [24, 134, 210] },
      { pos: [-0.22, 0.07], color: [20, 118, 198] },
      { pos: [0.06, 0.13], color: [17, 104, 182] },
      { pos: [0.22, 0.30], color: [18, 112, 192] },
      { pos: [0.33, 0.60], color: [20, 122, 204] },
      { pos: [0.76, 0.88], color: [18, 132, 218] },
      { pos: [0.57, 0.24], color: [64, 152, 216] },
    ],
  },
  // Layer 1 (Mid): Upper-left orange diamond fold crossing under center to right shoulder
  {
    layer: 1,
    width: 0.092,
    points: [
      { pos: [0.0, -0.88], color: [255, 102, 34] },
      { pos: [-0.34, -0.46], color: [255, 110, 40] },
      { pos: [0.0, -0.06], color: [238, 96, 42] },
      { pos: [0.57, 0.24], color: [206, 124, 96] },
    ],
  },
  // Layer 2 (Front): Upper-right orange-gold ribbon sweeping over center into left cyan wing & center bridge
  {
    layer: 2,
    width: 0.094,
    points: [
      { pos: [0.0, -0.88], color: [255, 116, 38] },
      { pos: [0.34, -0.46], color: [255, 154, 46] },
      { pos: [0.0, -0.06], color: [235, 182, 122] },
      { pos: [-0.57, 0.24], color: [86, 218, 242] },
      { pos: [-0.76, 0.88], color: [28, 188, 236] },
      { pos: [-0.33, 0.60], color: [42, 204, 236] },
      { pos: [-0.18, 0.28], color: [98, 204, 216] },
      { pos: [0.19, 0.06], color: [218, 158, 112] },
      { pos: [0.57, 0.24], color: [112, 168, 214] },
    ],
  },
];

function precomputeEmblemGrid() {
  const cells = new Array(EMBLEM_COLS * EMBLEM_ROWS).fill(null);

  for (let r = 0; r < EMBLEM_ROWS; r++) {
    const ny = (r / (EMBLEM_ROWS - 1)) * 2.04 - 1.02;
    for (let c = 0; c < EMBLEM_COLS; c++) {
      const nx = ((c / (EMBLEM_COLS - 1)) * 2.04 - 1.02) * 1.04;

      let topHit = null;
      let upperLayerMinDist = 999;

      for (let lIdx = EMBLEM_RIBBON_LAYERS.length - 1; lIdx >= 0; lIdx--) {
        const ribbon = EMBLEM_RIBBON_LAYERS[lIdx];
        const pts = ribbon.points;
        let bestSeg = null;

        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1].pos;
          const b = pts[i].pos;
          const vx = b[0] - a[0];
          const vy = b[1] - a[1];
          const len2 = vx * vx + vy * vy;
          if (len2 < 1e-6) continue;

          const t = Math.max(0, Math.min(1, ((nx - a[0]) * vx + (ny - a[1]) * vy) / len2));
          const cx = a[0] + t * vx;
          const cy = a[1] + t * vy;
          const dx = nx - cx;
          const dy = ny - cy;
          const dist = Math.hypot(dx, dy);

          if (dist <= ribbon.width && (!bestSeg || dist < bestSeg.dist)) {
            const len = Math.sqrt(len2);
            const normX = -vy / len;
            const normY = vx / len;
            const side = (dx * normX + dy * normY) / ribbon.width;
            const cA = pts[i - 1].color;
            const cB = pts[i].color;
            bestSeg = {
              dist,
              side,
              normX,
              normY,
              layer: ribbon.layer,
              rgb: [
                cA[0] + (cB[0] - cA[0]) * t,
                cA[1] + (cB[1] - cA[1]) * t,
                cA[2] + (cB[2] - cA[2]) * t,
              ],
            };
          }
        }

        if (bestSeg && !topHit) {
          topHit = {
            ...bestSeg,
            nx,
            ny,
            occlusion: upperLayerMinDist < ribbon.width * 1.65 ? 0.58 : 1.0,
          };
        }

        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1].pos;
          const b = pts[i].pos;
          const vx = b[0] - a[0];
          const vy = b[1] - a[1];
          const len2 = vx * vx + vy * vy;
          if (len2 < 1e-6) continue;
          const t = Math.max(0, Math.min(1, ((nx - a[0]) * vx + (ny - a[1]) * vy) / len2));
          const d = Math.hypot(nx - (a[0] + t * vx), ny - (a[1] + t * vy));
          if (d < upperLayerMinDist) upperLayerMinDist = d;
        }
      }

      if (topHit) {
        cells[r * EMBLEM_COLS + c] = topHit;
      }
    }
  }
  return cells;
}

const EMBLEM_GRID_CELLS = precomputeEmblemGrid();
const EMBLEM_ASCII_RAMP = '.:+*#%@▓█';

// ============================================================================
// 1. SHARED/UI LAYER: Domain-Agnostic Primitives (`src/renderer/shared/ui/*`)
// ============================================================================

// FSD Path: src/renderer/shared/ui/status-pill/StatusPill.tsx
function StatusPill({ status }) {
  const { isDark } = useUIEnv();
  const styles = isDark
    ? {
        Open: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        Draft: 'bg-slate-800 text-slate-300 border-slate-700',
        Accepted: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        Proposed: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        'Up to date': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      }
    : {
        Open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Draft: 'bg-slate-100 text-slate-600 border-slate-200',
        Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Proposed: 'bg-amber-50 text-amber-800 border-amber-200',
        'Up to date': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-semibold uppercase tracking-wider border ${
        styles[status] || styles.Draft
      }`}
    >
      {status}
    </span>
  );
}

// FSD Path: src/renderer/shared/ui/comp-icon/CompIcon.tsx (Supports 8 v2 icons incl. `shield`)
function CompIcon({ type, className = 'w-4 h-4' }) {
  switch (type) {
    case 'layout':
      return <Layout className={className} />;
    case 'cable':
      return <Cable className={className} />;
    case 'server':
      return <Server className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'radio':
      return <Radio className={className} />;
    case 'parser':
      return <FileSearch className={className} />;
    default:
      return <Layers className={className} />;
  }
}

// FSD Path: src/renderer/shared/ui/sliding-pill-switch/SlidingPillSwitch.tsx
function SlidingPillSwitch({ options, value, onChange, variant = 'surface', widthClass = 'w-[268px]' }) {
  const { isDark } = useUIEnv();
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const isBrand = variant === 'brand';

  return (
    <div
      className={`relative grid grid-cols-2 p-1 border shrink-0 transition-colors duration-300 ${
        isBrand ? 'rounded-full' : 'rounded-xl'
      } ${widthClass} ${
        isDark
          ? 'bg-[#080C12] border-white/[0.07]'
          : 'bg-slate-100/90 border-slate-200/90 shadow-inner'
      }`}
    >
      <div
        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isBrand
            ? activeIndex === 1
              ? 'rounded-full bg-gradient-to-r from-[#2B8B84] to-[#243D78] border border-white/[0.12] shadow-sm'
              : isDark
              ? 'rounded-full bg-[#152436] border border-white/[0.10]'
              : 'rounded-full bg-[#243D78]'
            : isDark
            ? 'rounded-lg bg-[#121E2C] border border-white/[0.10] shadow-sm'
            : 'rounded-lg bg-white border border-slate-200/70 shadow-sm'
        }`}
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
      />
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              isBrand ? 'rounded-full' : 'rounded-lg'
            } ${
              isBrand
                ? active
                  ? 'text-[#E8F6FA]'
                  : isDark
                  ? 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                  : 'text-slate-600 hover:text-slate-900'
                : active
                ? isDark
                  ? 'text-[#BBE9F4]'
                  : 'text-slate-900'
                : isDark
                ? 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {Icon && <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#2B8B84]' : ''}`} />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// FSD Path: src/renderer/shared/ui/ambient-backdrop/AmbientMeshBackdrop.tsx
function AmbientMeshBackdrop({ isPrImpactActive = false }) {
  const { isDark, motionEnabled } = useUIEnv();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      {isDark ? (
        <>
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background: isPrImpactActive
                ? 'radial-gradient(ellipse 80% 52% at 15% 108%, rgba(245,158,11,0.22) 0%, rgba(249,115,22,0.09) 40%, rgba(3,5,8,0) 72%), radial-gradient(ellipse 72% 54% at 90% 98%, rgba(36,61,120,0.40) 0%, rgba(3,5,8,0) 70%)'
                : 'radial-gradient(ellipse 80% 52% at 12% 108%, rgba(187,233,244,0.18) 0%, rgba(43,139,132,0.24) 36%, rgba(3,5,8,0) 72%), radial-gradient(ellipse 72% 56% at 92% 98%, rgba(36,61,120,0.44) 0%, rgba(3,5,8,0) 70%)',
            }}
          />
          <div
            className={`absolute -bottom-24 left-12 w-80 h-60 rounded-full blur-3xl transition-colors duration-700 ${
              motionEnabled ? 'animate-aurora-slow' : ''
            }`}
            style={{
              background: isPrImpactActive
                ? 'radial-gradient(circle, rgba(245,158,11,0.18), rgba(244,63,94,0.06), transparent 70%)'
                : 'radial-gradient(circle, rgba(43,139,132,0.26), rgba(187,233,244,0.10), transparent 70%)',
            }}
          />
        </>
      ) : (
        <>
          <div
            className={`absolute -top-24 -left-20 w-80 h-80 rounded-full blur-3xl transition-colors duration-700 ${
              motionEnabled ? 'animate-aurora-slow' : ''
            } ${
              isPrImpactActive
                ? 'bg-gradient-to-br from-amber-300/40 via-orange-200/25 to-rose-200/20'
                : 'bg-gradient-to-br from-[#BBE9F4]/55 via-[#2B8B84]/20 to-[#243D78]/15'
            }`}
          />
          <div
            className={`absolute -bottom-24 -right-16 w-80 h-80 rounded-full blur-3xl transition-colors duration-700 ${
              motionEnabled ? 'animate-aurora-reverse' : ''
            } ${
              isPrImpactActive
                ? 'bg-gradient-to-tr from-rose-300/30 via-amber-200/25 to-orange-100/20'
                : 'bg-gradient-to-tr from-[#243D78]/20 via-[#2B8B84]/20 to-[#BBE9F4]/40'
            }`}
          />
        </>
      )}
    </div>
  );
}

// FSD Path: src/renderer/shared/ui/infinite-canvas/InfiniteCanvas.tsx
function InfiniteCanvas({ camera, onChangeCamera, isPrImpactActive = false, heightClass = 'h-72', children }) {
  const { isDark } = useUIEnv();
  const [isPanning, setIsPanning] = useState(false);
  const viewportRef = useRef(null);
  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const handleWheel = (e) => {
      e.preventDefault();
      const cam = cameraRef.current;
      const rect = el.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;

      const isTrackpadPan = !e.ctrlKey && !e.metaKey && Math.abs(e.deltaX) > 0;
      if (isTrackpadPan) {
        onChangeCamera({
          ...cam,
          x: cam.x - e.deltaX,
          y: cam.y - e.deltaY,
        });
        return;
      }

      const intensity = e.ctrlKey || e.metaKey ? 0.01 : 0.0018;
      const factor = Math.exp(-e.deltaY * intensity);
      const nextZoom = Math.min(2.0, Math.max(0.35, cam.zoom * factor));
      const ratio = nextZoom / cam.zoom;

      onChangeCamera({
        x: pointerX - (pointerX - cam.x) * ratio,
        y: pointerY - (pointerY - cam.y) * ratio,
        zoom: nextZoom,
      });
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [onChangeCamera]);

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.button !== 1) return;
    if (e.button === 0 && e.target.closest('button')) return;

    e.preventDefault();
    setIsPanning(true);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = cameraRef.current.x;
    const origY = cameraRef.current.y;

    const onMove = (moveEvent) => {
      onChangeCamera({
        ...cameraRef.current,
        x: origX + (moveEvent.clientX - startX),
        y: origY + (moveEvent.clientY - startY),
      });
    };

    const onUp = () => {
      setIsPanning(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const gridStep = Math.max(10, 22 * camera.zoom);

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      className={`relative w-full ${heightClass} rounded-2xl border overflow-hidden touch-none select-none transition-colors duration-300 ${
        isPanning ? 'cursor-grabbing' : 'cursor-grab'
      } ${isDark ? 'bg-[#030508] border-white/[0.08]' : 'bg-[#F5F9FB] border-slate-200'}`}
      style={{
        backgroundImage: isDark
          ? 'radial-gradient(circle, rgba(187,233,244,0.14) 1px, transparent 1px)'
          : 'radial-gradient(circle, rgba(36,61,120,0.18) 1px, transparent 1px)',
        backgroundSize: `${gridStep}px ${gridStep}px`,
        backgroundPosition: `${camera.x}px ${camera.y}px`,
      }}
    >
      <AmbientMeshBackdrop isPrImpactActive={isPrImpactActive} />
      <div
        className="absolute top-0 left-0 origin-top-left will-change-transform z-10"
        style={{
          transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

// FSD Path: src/renderer/shared/ui/notice-banner/NoticeBanner.tsx
function NoticeBanner({ tone = 'info', icon: Icon = Info, title, children, action }) {
  const { isDark } = useUIEnv();
  const palette = {
    info: isDark
      ? 'bg-sky-500/10 border-sky-400/30 text-sky-200'
      : 'bg-sky-50 border-sky-200 text-sky-900',
    warning: isDark
      ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
      : 'bg-amber-50 border-amber-200 text-amber-900',
    error: isDark
      ? 'bg-rose-500/10 border-rose-400/30 text-rose-200'
      : 'bg-rose-50 border-rose-200 text-rose-900',
    neutral: isDark
      ? 'bg-white/[0.04] border-white/[0.08] text-slate-200'
      : 'bg-slate-50 border-slate-200 text-slate-700',
  };
  const sub = isDark ? 'text-[#A9C1CC]' : 'opacity-80';
  return (
    <div
      role="status"
      className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] leading-relaxed ${
        palette[tone] || palette.info
      }`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
      <div className="min-w-0 flex-1">
        {title && <div className="font-bold">{title}</div>}
        <div className={title ? `mt-0.5 ${sub}` : sub}>{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// FSD Path: src/renderer/shared/ui/state-panel/StatePanel.tsx
function StatePanel({
  tone = 'neutral',
  icon: Icon = Info,
  eyebrow,
  title,
  description,
  details,
  actions,
  compact = false,
}) {
  const { isDark } = useUIEnv();
  const toneMap = {
    info: {
      wrap: isDark ? 'border-sky-400/25 bg-sky-500/[0.06]' : 'border-sky-200/90 bg-sky-50/50',
      icon: isDark
        ? 'bg-sky-500/15 text-sky-300 border-sky-400/30'
        : 'bg-sky-50 text-sky-700 border-sky-200',
    },
    warning: {
      wrap: isDark
        ? 'border-amber-400/25 bg-amber-500/[0.06]'
        : 'border-amber-200/90 bg-amber-50/50',
      icon: isDark
        ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
        : 'bg-amber-50 text-amber-800 border-amber-200',
    },
    error: {
      wrap: isDark ? 'border-rose-400/25 bg-rose-500/[0.06]' : 'border-rose-200/90 bg-rose-50/50',
      icon: isDark
        ? 'bg-rose-500/15 text-rose-300 border-rose-400/30'
        : 'bg-rose-50 text-rose-700 border-rose-200',
    },
    neutral: {
      wrap: isDark
        ? 'border-white/[0.08] bg-white/[0.025]'
        : 'border-slate-200/90 bg-white/90',
      icon: isDark
        ? 'bg-white/[0.05] text-[#BBE9F4] border-white/[0.08]'
        : 'bg-slate-100 text-[#243D78] border-slate-200',
    },
  };
  const t = toneMap[tone] || toneMap.neutral;
  const detailLines = details ? (Array.isArray(details) ? details : [details]) : null;
  return (
    <div
      className={`rounded-2xl border flex flex-col items-center text-center ${
        compact ? 'p-4' : 'p-6 sm:p-7'
      } ${t.wrap}`}
    >
      <span
        className={`rounded-2xl border flex items-center justify-center mb-3 ${
          compact ? 'p-2.5' : 'p-3'
        } ${t.icon}`}
      >
        <Icon className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
      </span>
      {eyebrow && (
        <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400 mb-1">
          {eyebrow}
        </div>
      )}
      <h4
        className={`font-bold tracking-[-0.02em] ${
          compact ? 'text-[12px]' : 'text-[13.5px]'
        } ${isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}`}
      >
        {title}
      </h4>
      <p
        className={`text-[11px] leading-relaxed mt-1.5 max-w-md ${
          isDark ? 'text-[#9AB6C4]' : 'text-slate-600'
        }`}
      >
        {description}
      </p>
      {detailLines && (
        <div
          className={`mt-3 w-full max-w-md rounded-xl border px-3 py-2 text-left font-mono text-[10px] leading-relaxed tabular-nums-strict break-words ${
            isDark
              ? 'bg-[#04070B] border-white/[0.07] text-[#C8E4EE]'
              : 'bg-white/90 border-slate-200/90 text-slate-700'
          }`}
        >
          {detailLines.map((line, idx) => (
            <div key={idx} className="break-words">
              {line}
            </div>
          ))}
        </div>
      )}
      {actions && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{actions}</div>
      )}
    </div>
  );
}

// ============================================================================
// 2. ENTITIES LAYER: Domain Models & Pure Display UI (`src/renderer/entities/*`)
// ============================================================================

// FSD Path: src/renderer/entities/workspace/ui/RecentWorkspaceStrip.tsx
function RecentWorkspaceStrip({ workspace, onOpen }) {
  const { isDark } = useUIEnv();
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full rounded-2xl backdrop-blur-md border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[11px] tabular-nums-strict transition-colors cursor-pointer ${
        isDark
          ? 'bg-[#080C12]/78 hover:bg-[#0C141E] border-white/[0.08] hover:border-[#2B8B84]/70 text-[#8FAAB8]'
          : 'bg-white/85 hover:bg-white border-slate-200/85 hover:border-[#2B8B84] text-slate-600 shadow-2xs'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 max-w-full sm:max-w-[64%]">
        <ShieldCheck className="w-4 h-4 text-[#2B8B84] shrink-0" />
        <span className="text-[10px] uppercase tracking-wider opacity-70 shrink-0">Recent:</span>
        <span className={`font-semibold truncate ${isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}`}>
          {workspace.org}/{workspace.name}
        </span>
        <span className="truncate hidden sm:inline opacity-75">({workspace.localPath})</span>
      </div>
      <div className="flex items-center gap-4 shrink-0">
        <span>
          <strong className={isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}>{workspace.openPrs}</strong> PRs
        </span>
        <span>
          <strong className={isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}>{workspace.adrsCount}</strong> ADRs
        </span>
        <span className="inline-flex items-center gap-1 text-[10.5px]">
          <Clock className="w-3 h-3 text-[#2B8B84]" />
          {workspace.lastOpened}
        </span>
      </div>
    </button>
  );
}

// FSD Path: src/renderer/entities/workspace/ui/WorkspaceDirectoryTree.tsx
function WorkspaceDirectoryTree({ tree }) {
  const { isDark } = useUIEnv();
  return (
    <div
      className={`p-3.5 rounded-xl border space-y-2.5 ${
        isDark ? 'bg-[#05080D] border-white/[0.07]' : 'bg-slate-50/80 border-slate-200/80'
      }`}
    >
      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
        Directory Preview
      </div>
      <div className="space-y-2">
        {tree.map((dir) => (
          <div key={dir.name} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5 min-w-0 truncate">
                <FolderOpen className="w-3.5 h-3.5 text-[#2B8B84] shrink-0" />
                <span className="truncate">{dir.name}/</span>
              </span>
              {dir.badge && (
                <span
                  className={`px-1.5 py-0.2 rounded text-[9px] font-semibold shrink-0 ${
                    isDark ? 'bg-[#2B8B84]/20 text-[#BBE9F4]' : 'bg-[#BBE9F4]/45 text-[#243D78]'
                  }`}
                >
                  {dir.badge}
                </span>
              )}
            </div>
            <div className="pl-5 space-y-1">
              {dir.children.map((file) => (
                <div
                  key={file.name}
                  className={`flex items-center gap-1.5 text-[10.5px] truncate ${
                    isDark ? 'text-[#8FAAB8]' : 'text-slate-600'
                  }`}
                >
                  {file.kind === 'ael' ? (
                    <Layers className="w-3 h-3 text-[#2B8B84] shrink-0" />
                  ) : file.kind === 'adr' ? (
                    <FileText className="w-3 h-3 text-[#243D78] shrink-0" />
                  ) : (
                    <FileCode className="w-3 h-3 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate">{file.name}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// FSD Path: src/renderer/entities/arch-node/ui/ArchNodeCard.tsx
function ArchNodeCard({
  node,
  visualState = 'default', // 'default' | 'selected' | 'scope' | 'pr-impact'
  prDiff = { additions: 196, deletions: 28 },
  compact = false,
  draggable = false,
  onPointerDown,
  onClick,
}) {
  const { isDark, motionEnabled } = useUIEnv();
  const isPrImpact = visualState === 'pr-impact';
  const isSelected = visualState === 'selected';
  const isScope = visualState === 'scope';

  const cardStyle = isDark
    ? isPrImpact
      ? 'bg-[#120E0B]/95 border-2 border-amber-400/85 shadow-[0_12px_32px_rgba(245,158,11,0.2)] ring-4 ring-amber-500/12'
      : isSelected
      ? 'bg-[#09121B]/96 border border-[#BBE9F4]/65 shadow-[0_12px_34px_rgba(43,139,132,0.3)] ring-4 ring-[#2B8B84]/20'
      : isScope
      ? 'bg-[#0A111A]/95 border border-[#2B8B84]/70 shadow-lg'
      : 'bg-[#080C12]/94 border border-white/[0.07] shadow-[0_10px_28px_rgba(0,0,0,0.65)] hover:border-[#2B8B84]/60'
    : isPrImpact
    ? 'bg-white/95 border-2 border-amber-400 shadow-[0_12px_28px_rgba(245,158,11,0.22)] ring-4 ring-amber-500/10'
    : isSelected
    ? 'bg-white/95 border-2 border-[#2B8B84] shadow-[0_12px_28px_rgba(43,139,132,0.2)] ring-4 ring-[#2B8B84]/15'
    : isScope
    ? 'bg-white/95 border-2 border-[#243D78]/40 shadow-md'
    : 'bg-white/95 border border-slate-200/90 shadow-[0_4px_14px_rgba(15,23,42,0.05)] hover:border-[#2B8B84]/60';

  return (
    <div
      className="relative shrink-0"
      style={{ width: 250, height: compact ? 104 : 124 }}
    >
      {isPrImpact && motionEnabled && (
        <span className="pointer-events-none absolute -inset-1 rounded-[18px] bg-gradient-to-r from-amber-400/40 via-orange-400/30 to-rose-400/40 animate-impact-halo" />
      )}

      <button
        type="button"
        onPointerDown={onPointerDown}
        onClick={onClick}
        className={`relative w-full h-full flex flex-col justify-between text-left p-4 rounded-2xl backdrop-blur-md spring-lift transition-colors duration-300 ${
          draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
        } ${cardStyle}`}
      >
        <div className="absolute -top-2.5 right-3 flex items-center gap-1">
          {isPrImpact ? (
            <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-[9.5px] font-semibold shadow-sm tabular-nums-strict">
              +{prDiff.additions} -{prDiff.deletions}
            </span>
          ) : (
            <span
              className={`px-2 py-0.5 rounded-full border text-[9px] font-semibold uppercase tracking-wider ${
                isDark
                  ? 'bg-[#05080D] border-white/[0.07] text-[#8AA4B2]'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              {node.type}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`p-2 rounded-xl shrink-0 text-white shadow-xs ${
              isPrImpact
                ? 'bg-gradient-to-br from-amber-500 to-rose-500'
                : `bg-gradient-to-br ${node.iconGradient}`
            }`}
          >
            <CompIcon type={node.icon} className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div
              className={`text-[12.5px] font-bold tracking-[-0.02em] truncate ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              {node.label}
            </div>
            <div className="text-[10px] text-slate-400 truncate">{node.tech}</div>
          </div>
        </div>

        <div
          className={`text-[10px] truncate ${
            isDark ? 'text-[#BBE9F4]/90' : 'text-[#2B8B84]'
          }`}
        >
          {node.pathGlob}
        </div>

        {!compact && (
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="truncate">{node.layer}</span>
            <span
              className={`font-semibold shrink-0 ml-2 ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {node.relatedAdrs.length} ADR
            </span>
          </div>
        )}
      </button>
    </div>
  );
}

// FSD Path: src/renderer/entities/pull-request/ui/PrListItem.tsx
function PrListItem({ pr, actionsSlot }) {
  const { isDark } = useUIEnv();
  return (
    <div
      className={`p-4 rounded-xl border space-y-3 ${
        isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <StatusPill status={pr.status} />
            <span className={`text-[11px] font-bold tabular-nums-strict ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
              PR #{pr.number}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] max-w-full truncate ${
                isDark
                  ? 'bg-[#0E141E] border-white/[0.07] text-[#D6EEF5]'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <GitCommit className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{pr.branch}</span>
            </span>
          </div>
          <h4 className={`text-[14px] font-bold tracking-[-0.02em] leading-snug ${isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}`}>
            {pr.title}
          </h4>
          <p className={`text-[10.5px] mt-1 tabular-nums-strict ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
            @{pr.author} · <span className="text-emerald-500 font-semibold">+{pr.additions}</span>{' '}
            <span className="text-rose-400 font-semibold">-{pr.deletions}</span> · {pr.updatedAt}
          </p>
        </div>
        {actionsSlot && <div className="shrink-0">{actionsSlot}</div>}
      </div>
      <p className={`text-[11.5px] leading-relaxed whitespace-pre-line ${isDark ? 'text-[#C2DCE6]' : 'text-slate-600'}`}>
        {pr.summary}
      </p>
    </div>
  );
}

// FSD Path: src/renderer/entities/pull-request/ui/ChangedFileRow.tsx
// NOTE: FSD Slot Pattern (`targetNodeSlot`) prevents importing `entities/arch-node`
function ChangedFileRow({ path, adds, dels, targetNodeSlot }) {
  const { isDark } = useUIEnv();
  return (
    <div
      className={`px-3.5 py-2.5 flex items-center justify-between gap-3 text-[11px] tabular-nums-strict ${
        isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50/80'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <FileCode className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className={`truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`} title={path}>
          {path}
        </span>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="text-emerald-500 font-semibold">{adds}</span>
        <span className="text-rose-400 font-semibold">{dels}</span>
        {targetNodeSlot}
      </div>
    </div>
  );
}

// FSD Path: src/renderer/entities/pull-request/ui/PrAdrLinkRoutes.tsx
const V2_PR_ADR_LINKS = [
  {
    adrId: 'ADR-0015',
    title: 'Streaming Incremental AST & .ael/ Subtree Indexing Pipeline for 50k+ File Monorepos',
    routes: [
      {
        via: 'component',
        components: ['renderer-fsd', 'orpc-bridge', 'utility-process', 'ael-adr-parser'],
      },
    ],
  },
  {
    adrId: 'ADR-0012',
    title: 'In-Memory oRPC over Electron MessagePort',
    routes: [
      { via: 'component', components: ['renderer-fsd', 'orpc-bridge'] },
      { via: 'body', reference: 'ADR-0012' },
    ],
  },
  {
    adrId: 'ADR-0008',
    title: 'Read-Only GitHub API Discipline for All Remote Fetches',
    routes: [{ via: 'body', reference: 'docs/adr/0008-read-only-github-api.md' }],
  },
];

function PrAdrLinkRoutes({ links, onOpen }) {
  const { isDark } = useUIEnv();
  if (!links || links.length === 0) {
    return (
      <span className={`text-[11px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
        No linked ADRs
      </span>
    );
  }
  return (
    <div className="space-y-2">
      {links.map((link) => (
        <div
          key={link.adrId}
          className={`p-2.5 rounded-xl border space-y-2 ${
            isDark ? 'bg-[#0A0F17]/80 border-white/[0.06]' : 'bg-slate-50/80 border-slate-200/80'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onOpen && onOpen(link.adrId)}
              className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${
                isDark
                  ? 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-400/30 text-indigo-300'
                  : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700'
              }`}
            >
              {link.adrId}
            </button>
            <span
              className={`text-[11px] truncate ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
              title={link.title}
            >
              {link.title}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {link.routes.map((route, idx) =>
              route.via === 'component' ? (
                <span
                  key={`${route.via}-${idx}`}
                  title={`Linked via impacted Component: ${(route.components || []).join(', ')}`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-semibold max-w-full ${
                    isDark
                      ? 'bg-indigo-500/10 border-indigo-400/25 text-indigo-200'
                      : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                  }`}
                >
                  <Network className="w-3 h-3 shrink-0" />
                  <span className="shrink-0">Via Component</span>
                  <span className="truncate opacity-80">
                    {route.components && route.components.length > 0
                      ? route.components.slice(0, 3).join(', ') +
                        (route.components.length > 3 ? ` +${route.components.length - 3}` : '')
                      : 'none'}
                  </span>
                </span>
              ) : (
                <span
                  key={`${route.via}-${idx}`}
                  title={`Referenced in PR body: ${route.reference || link.adrId}`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-semibold max-w-full ${
                    isDark
                      ? 'bg-sky-500/10 border-sky-400/25 text-sky-200'
                      : 'bg-sky-50 border-sky-200 text-sky-800'
                  }`}
                >
                  <FileText className="w-3 h-3 shrink-0" />
                  <span className="shrink-0">Referenced in body</span>
                  {route.reference && route.reference !== link.adrId && (
                    <span className="truncate opacity-80">{route.reference}</span>
                  )}
                </span>
              )
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// FSD Path: src/renderer/entities/pull-request/ui/UnmappedFilesGroup.tsx
function UnmappedFilesGroup({ files, variant = 'detail' }) {
  const { isDark } = useUIEnv();
  if (!files || files.length === 0) return null;
  if (variant === 'inspector') {
    return (
      <div className="space-y-1.5">
        <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-amber-500 flex items-center gap-1.5">
          <AlertTriangle className="w-3 h-3" />
          Unmapped
        </div>
        <div className="space-y-1">
          {files.map((f) => (
            <div
              key={f.path}
              className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[10px] tabular-nums-strict ${
                isDark
                  ? 'bg-amber-500/[0.06] border-amber-500/[0.16] text-slate-200'
                  : 'bg-amber-50/70 border-amber-200/80 text-slate-800'
              }`}
            >
              <span className="truncate" title={f.path}>
                {f.path.split('/').pop()}
              </span>
              <span className={`shrink-0 font-semibold ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
                {f.adds} {f.dels}
              </span>
            </div>
          ))}
        </div>
        <div className={`text-[9.5px] leading-relaxed ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
          PR の変更ファイルのうち、どの Component の owns グロブにも一致しないもの。
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-500">
        <AlertTriangle className="w-3 h-3" />
        Unmapped ({files.length})
        <span className="normal-case tracking-normal font-normal text-slate-400">
          · どの Component の owns グロブにも一致しないファイル
        </span>
      </div>
      <div
        className={`rounded-xl border divide-y overflow-hidden tabular-nums-strict ${
          isDark
            ? 'bg-amber-500/[0.03] border-amber-500/20 divide-amber-500/10'
            : 'bg-amber-50/40 border-amber-200/80 divide-amber-100'
        }`}
      >
        {files.map((f) => (
          <ChangedFileRow
            key={f.path}
            path={f.path}
            adds={f.adds}
            dels={f.dels}
            targetNodeSlot={
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                  isDark
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                Unmapped
              </span>
            }
          />
        ))}
      </div>
    </div>
  );
}

// FSD Path: src/renderer/entities/adr/ui/SequenceDiagramSVG.tsx
// Includes v2 Unicode-aware `visualWidth` calculation and 7-step support
function SequenceDiagramSVG({ actors, steps }) {
  const { isDark, motionEnabled } = useUIEnv();
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  useEffect(() => {
    setActiveStepIdx(0);
    if (!motionEnabled || steps.length <= 1) return;
    const timer = setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % steps.length);
    }, 1500);
    return () => clearInterval(timer);
  }, [steps, motionEnabled]);

  const activeStep = steps[activeStepIdx] || steps[0];
  const arrowColor = isDark ? '#BBE9F4' : '#2B8B84';
  const dimArrowColor = isDark ? '#32526B' : '#94A3B8';
  const lifelineColor = isDark ? '#2B4670' : '#CBD5E1';
  const boxFill = isDark ? '#0A0F16' : '#FFFFFF';
  const boxStroke = isDark ? '#2B8B84' : '#CBD5E1';
  const activeBoxStroke = isDark ? '#BBE9F4' : '#243D78';
  const actorTextColor = isDark ? '#F0F9FC' : '#0F172A';
  const labelTextColor = isDark ? '#E2F3F8' : '#1E293B';
  const labelBgFill = isDark ? '#030508' : '#F8FAFC';
  const labelBgStroke = isDark ? '#243D78' : '#E2E8F0';
  const rowGap = 48;
  const svgHeight = Math.max(220, 92 + steps.length * rowGap);

  return (
    <svg viewBox={`0 0 600 ${svgHeight}`} className="w-full h-auto block overflow-visible">
      <defs>
        <filter id="v2-seq-packet-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation={isDark ? '2.8' : '1.6'} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {actors.map((actor, idx) => {
        const cx = 100 + idx * 200;
        const isActorActive =
          motionEnabled && activeStep && (activeStep.from === idx || activeStep.to === idx);
        return (
          <g key={actor}>
            <line
              x1={cx}
              y1={38}
              x2={cx}
              y2={svgHeight - 14}
              stroke={isActorActive ? arrowColor : lifelineColor}
              strokeOpacity={isActorActive ? 0.55 : 0.9}
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <rect
              x={cx - 72}
              y={8}
              width={144}
              height={30}
              rx={8}
              fill={boxFill}
              stroke={isActorActive ? activeBoxStroke : boxStroke}
              strokeWidth={isActorActive ? '1.75' : '1.25'}
            />
            <text
              x={cx}
              y={27}
              textAnchor="middle"
              fill={actorTextColor}
              className="text-[10.5px] font-semibold"
            >
              {actor}
            </text>
          </g>
        );
      })}

      {steps.map((step, idx) => {
        const y = 84 + idx * rowGap;
        const x1 = 100 + step.from * 200;
        const x2 = 100 + step.to * 200;
        const isSelf = step.from === step.to;
        const goingRight = x2 > x1;
        const isActive = !motionEnabled || idx === activeStepIdx;
        const stroke = isActive ? arrowColor : dimArrowColor;
        const labelText = step.label;
        const visualWidth = Array.from(labelText).reduce(
          (sum, ch) => sum + (ch.charCodeAt(0) > 127 ? 11 : 6.4),
          0
        );
        const labelW = Math.min(310, Math.max(124, visualWidth + 24));
        const labelCenterX = isSelf ? x1 + 48 + labelW / 2 : (x1 + x2) / 2;

        const motionPath = isSelf
          ? `M ${x1} ${y} L ${x1 + 38} ${y} L ${x1 + 38} ${y + 16} L ${x1 + 4} ${y + 16}`
          : `M ${x1} ${y} L ${goingRight ? x2 - 4 : x2 + 4} ${y}`;

        return (
          <g
            key={idx}
            onMouseEnter={() => setActiveStepIdx(idx)}
            className="cursor-pointer"
            style={{ opacity: isActive ? 1 : 0.52, transition: 'opacity 0.28s ease' }}
          >
            {isSelf ? (
              <>
                <path
                  d={`M ${x1} ${y} L ${x1 + 38} ${y} L ${x1 + 38} ${y + 16} L ${x1 + 9} ${y + 16}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isActive ? '2.2' : '1.75'}
                  strokeLinejoin="round"
                  strokeDasharray={motionEnabled && isActive ? '5 4' : undefined}
                  className={motionEnabled && isActive ? 'animate-flow-dash' : ''}
                />
                <polygon
                  points={`${x1 + 1},${y + 16} ${x1 + 10},${y + 11.5} ${x1 + 10},${y + 20.5}`}
                  fill={stroke}
                />
              </>
            ) : (
              <>
                <circle cx={x1} cy={y} r="3" fill={stroke} />
                <line
                  x1={x1}
                  y1={y}
                  x2={goingRight ? x2 - 9 : x2 + 9}
                  y2={y}
                  stroke={stroke}
                  strokeWidth={isActive ? '2.2' : '1.75'}
                  strokeDasharray={motionEnabled && isActive ? '5 4' : undefined}
                  className={motionEnabled && isActive ? 'animate-flow-dash' : ''}
                />
                <polygon
                  points={
                    goingRight
                      ? `${x2 - 1},${y} ${x2 - 10},${y - 4.5} ${x2 - 10},${y + 4.5}`
                      : `${x2 + 1},${y} ${x2 + 10},${y - 4.5} ${x2 + 10},${y + 4.5}`
                  }
                  fill={stroke}
                />
              </>
            )}

            {motionEnabled && isActive && (
              <circle
                r="3.8"
                fill={isDark ? '#E8FBFF' : '#243D78'}
                filter="url(#v2-seq-packet-glow)"
              >
                <animateMotion dur="1.15s" repeatCount="indefinite" path={motionPath} />
              </circle>
            )}

            <rect
              x={labelCenterX - labelW / 2}
              y={y - 25}
              width={labelW}
              height={19}
              rx={5}
              fill={labelBgFill}
              stroke={isActive ? arrowColor : labelBgStroke}
              strokeWidth={isActive ? '1.2' : '1'}
            />
            <text
              x={labelCenterX}
              y={y - 12.5}
              textAnchor="middle"
              fill={labelTextColor}
              className="text-[9.5px] font-medium"
            >
              {labelText}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// FSD Path: src/renderer/entities/adr/ui/AdrDecisionCards.tsx
function AdrDecisionCards({ adr }) {
  const { isDark } = useUIEnv();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${
            isDark
              ? 'bg-indigo-500/15 border-indigo-400/30 text-indigo-300'
              : 'bg-indigo-50 border-indigo-200 text-indigo-700'
          }`}
        >
          {adr.id}
        </span>
        <StatusPill status={adr.status} />
        <span className="text-[10.5px] text-slate-400 tabular-nums-strict">
          {adr.date} · {adr.filePath}
        </span>
      </div>
      <h4 className={`text-[14px] font-bold tracking-[-0.02em] ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
        {adr.title}
      </h4>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div
          className={`p-3.5 rounded-xl border ${
            isDark ? 'bg-[#0A0F17] border-white/[0.06]' : 'bg-white border-slate-200'
          }`}
        >
          <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1">
            Context
          </div>
          <p className={`text-[11.5px] leading-relaxed ${isDark ? 'text-[#D6EEF5]' : 'text-slate-700'}`}>
            {adr.context}
          </p>
        </div>

        <div
          className={`p-3.5 rounded-xl border ${
            isDark ? 'bg-[#2B8B84]/12 border-[#2B8B84]/35' : 'bg-[#BBE9F4]/25 border-[#2B8B84]/30'
          }`}
        >
          <div className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-1 ${isDark ? 'text-[#BBE9F4]' : 'text-[#243D78]'}`}>
            Decision
          </div>
          <p className={`text-[11.5px] leading-relaxed ${isDark ? 'text-[#F0F9FC]' : 'text-slate-800'}`}>
            {adr.decision}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div
          className={`p-3.5 rounded-xl border ${
            isDark ? 'bg-emerald-500/10 border-emerald-500/25' : 'bg-emerald-50/80 border-emerald-200'
          }`}
        >
          <div className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-1.5 ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
            Positive Outcomes
          </div>
          <ul className={`space-y-1.5 text-[11px] ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            {adr.consequences.positive.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div
          className={`p-3.5 rounded-xl border ${
            isDark ? 'bg-amber-500/10 border-amber-500/25' : 'bg-amber-50/80 border-amber-200'
          }`}
        >
          <div className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-1.5 ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>
            Trade-offs &amp; Mitigations
          </div>
          <ul className={`space-y-1.5 text-[11px] ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            {adr.consequences.tradeoffs.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// FSD Path: src/renderer/entities/adr/ui/AdrComponentLinks.tsx
function AdrComponentLinks({ declaredIds, knownComponents, hasAel = true, adrId = 'ADR-0011' }) {
  const { isDark, triggerToast } = useUIEnv();
  const validIds = declaredIds.filter((id) => knownComponents.some((c) => c.id === id));
  const unknownIds = declaredIds.filter((id) => !knownComponents.some((c) => c.id === id));

  if (!hasAel) {
    return (
      <div
        className={`p-4 rounded-xl border space-y-2.5 ${
          isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
        }`}
      >
        <div className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {adrId} · frontmatter components:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {declaredIds.map((id) => (
            <span
              key={id}
              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10.5px] font-mono ${
                isDark
                  ? 'bg-white/[0.03] border-white/[0.08] text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              {id}
            </span>
          ))}
        </div>
        <p className={`text-[10px] leading-relaxed ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
          AEL Spec が無い Workspace では <code>components:</code> を表示だけ行い、リンクも警告も出しません（ADR-0005）。
        </p>
      </div>
    );
  }

  return (
    <div
      className={`p-4 rounded-xl border space-y-3 ${
        isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
      }`}
    >
      <div className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
        {adrId} · Component Links (frontmatter components:)
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {validIds.map((id) => {
          const comp = knownComponents.find((c) => c.id === id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => triggerToast(`Jump to Component -> ${comp?.label}`)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-medium cursor-pointer ${
                isDark
                  ? 'bg-[#161E31] hover:bg-indigo-500/20 border-white/10 text-slate-300 hover:text-indigo-300'
                  : 'bg-slate-100 hover:bg-indigo-50 border-slate-200 text-slate-700 hover:text-indigo-700'
              }`}
            >
              <Network className="w-3 h-3" />
              {comp?.label}
            </button>
          );
        })}
        {unknownIds.map((id) => (
          <span
            key={id}
            title="AEL Spec に存在しない component id のためリンクしません"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${
              isDark
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            {id} (unknown id)
          </span>
        ))}
      </div>
      {unknownIds.length > 0 && (
        <NoticeBanner
          tone="warning"
          icon={AlertTriangle}
          title="存在しない component id が frontmatter の components: に書かれています"
        >
          {unknownIds.join(', ')} は AEL Spec に存在しません。リンクは作成せず、ADR の一覧と詳細に警告を表示します（ADR-0005）。
        </NoticeBanner>
      )}
    </div>
  );
}

// FSD Path: src/renderer/entities/issue/ui/IssueCard.tsx
function IssueCard({ issue, actionsSlot }) {
  const { isDark } = useUIEnv();
  return (
    <div
      className={`p-4 rounded-xl border space-y-3 ${
        isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <StatusPill status={issue.status} />
            <span className="text-[11px] font-bold tabular-nums-strict text-slate-400">
              Issue #{issue.number}
            </span>
            <span className="text-[11px] text-slate-400">@{issue.assignee}</span>
          </div>
          <h4 className={`text-[13.5px] font-bold leading-snug ${isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}`}>
            {issue.title}
          </h4>
        </div>
        {actionsSlot}
      </div>

      <p className={`text-[11.5px] leading-relaxed whitespace-pre-line break-words ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
        {issue.description}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {issue.labels.map((l) => (
          <span
            key={l}
            className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${
              isDark
                ? 'bg-[#161E31] border-white/10 text-slate-300'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 3. FEATURES LAYER: Interactive User Actions (`src/renderer/features/*`)
// ============================================================================

// FSD Path: src/renderer/features/pr-impact-overlay/ui/PrImpactDropdown.tsx
function PrImpactDropdown({ activePrId, onChangePr }) {
  const { isDark } = useUIEnv();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const activePr = V2_PRS.find((p) => p.id === activePrId) || null;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={menuRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`h-8 pl-2.5 pr-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-2 max-w-[236px] transition-colors cursor-pointer ${
          activePr
            ? isDark
              ? 'bg-[#191308] hover:bg-[#221A0B] border-amber-500/30 text-amber-200'
              : 'bg-amber-50/90 hover:bg-amber-50 border-amber-200/90 text-amber-900'
            : isDark
            ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.08] text-[#8FAAB8]'
            : 'bg-white/90 hover:bg-slate-50 border-slate-200/90 text-slate-600'
        }`}
      >
        <GitPullRequest
          className={`w-3.5 h-3.5 shrink-0 ${
            activePr ? (isDark ? 'text-amber-400' : 'text-amber-600') : 'text-slate-400'
          }`}
        />
        <span className="truncate">
          {activePr ? `PR #${activePr.number}: ${activePr.title}` : 'Impact: None'}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className={`absolute left-0 top-full mt-1.5 w-80 max-h-80 overflow-y-auto rounded-xl border shadow-2xl z-50 animate-pop-in ${
            isDark
              ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="p-1.5 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onChangePr(null);
                setOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] font-semibold cursor-pointer ${
                !activePrId
                  ? isDark
                    ? 'bg-[#2B8B84]/20 text-[#BBE9F4]'
                    : 'bg-[#BBE9F4]/35 text-[#243D78]'
                  : isDark
                  ? 'text-[#9AB6C4] hover:bg-white/[0.05]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>Impact: None (Baseline)</span>
              {!activePrId && <Check className="w-3.5 h-3.5 text-[#2B8B84]" />}
            </button>

            <div className={`my-1 h-px ${isDark ? 'bg-white/[0.06]' : 'bg-slate-100'}`} />

            {V2_PRS.map((pr) => {
              const selected = activePrId === pr.id;
              return (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => {
                    onChangePr(pr.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg text-left cursor-pointer ${
                    selected
                      ? isDark
                        ? 'bg-amber-500/15 text-amber-200'
                        : 'bg-amber-50 text-amber-900'
                      : isDark
                      ? 'text-[#D6EEF5] hover:bg-white/[0.05]'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold truncate tabular-nums-strict">
                      PR #{pr.number}: {pr.title}
                    </div>
                    <div className={`text-[9.5px] mt-0.5 truncate tabular-nums-strict ${isDark ? 'text-[#7D9CA8]' : 'text-slate-500'}`}>
                      {pr.branch} · <span className="text-emerald-500">+{pr.additions}</span>{' '}
                      <span className="text-rose-400">-{pr.deletions}</span>
                    </div>
                  </div>
                  {selected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// FSD Path: src/renderer/features/select-workspace/ui/WorkspacePickerInline.tsx
function WorkspacePickerInline() {
  const { isDark, stressMode, triggerToast } = useUIEnv();
  const [query, setQuery] = useState('');
  const [focusId, setFocusId] = useState(
    stressMode ? 'enterprise-observability-monorepo' : 'archadia'
  );

  useEffect(() => {
    setFocusId(stressMode ? 'enterprise-observability-monorepo' : 'archadia');
  }, [stressMode]);

  const filtered = WORKSPACES_DATA.filter(
    (w) =>
      !query.trim() ||
      w.name.toLowerCase().includes(query.toLowerCase()) ||
      w.branch.toLowerCase().includes(query.toLowerCase()) ||
      w.localPath.toLowerCase().includes(query.toLowerCase())
  );
  const focused = filtered.find((w) => w.id === focusId) || filtered[0] || WORKSPACES_DATA[0];

  return (
    <div
      className={`w-full rounded-2xl border overflow-hidden ${
        isDark ? 'bg-[#080C12] border-white/[0.10]' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <div className={`px-4 py-3 border-b ${isDark ? 'border-white/[0.06]' : 'border-slate-100'}`}>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter workspaces by name, branch, or local path..."
            className={`w-full h-8 pl-9 pr-3 rounded-xl border text-[11px] focus:outline-none ${
              isDark
                ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
                : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84]'
            }`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12">
        <div
          className={`md:col-span-7 p-3 space-y-2 border-b md:border-b-0 md:border-r ${
            isDark ? 'border-white/[0.06]' : 'border-slate-100'
          }`}
        >
          {filtered.map((ws) => {
            const isFocused = ws.id === focused.id;
            return (
              <div
                key={ws.id}
                onClick={() => setFocusId(ws.id)}
                className={`p-3 rounded-xl border transition-all cursor-pointer ${
                  isFocused
                    ? isDark
                      ? 'bg-[#0E1824] border-[#2B8B84]/80'
                      : 'bg-[#BBE9F4]/22 border-[#2B8B84]'
                    : isDark
                    ? 'bg-[#0B1018] border-white/[0.06] hover:border-white/[0.14]'
                    : 'bg-slate-50/70 border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <FolderGit2 className="w-4 h-4 text-[#2B8B84] shrink-0" />
                    <span className="text-[11.5px] font-bold truncate">
                      {ws.org}/{ws.name}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] max-w-[160px] shrink-0 ${
                      isDark
                        ? 'bg-[#05080D] border-white/[0.07] text-[#8FAAB8]'
                        : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    <GitBranch className="w-2.5 h-2.5 text-[#2B8B84] shrink-0" />
                    <span className="truncate">{ws.branch}</span>
                  </span>
                </div>
                <div className={`text-[10px] truncate ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
                  {ws.localPath}
                </div>
              </div>
            );
          })}
        </div>

        <div className={`md:col-span-5 p-3.5 flex flex-col justify-between gap-3 ${isDark ? 'bg-[#05080D]' : 'bg-slate-50/60'}`}>
          <WorkspaceDirectoryTree tree={focused.tree} />
          <button
            type="button"
            onClick={() => triggerToast(`Open Workspace -> ${focused.org}/${focused.name}`)}
            className="w-full py-2 px-3 rounded-xl text-[#F0F9FC] text-[11px] font-semibold cursor-pointer hover:brightness-110 truncate"
            style={{ background: 'linear-gradient(135deg, #2B8B84 0%, #243D78 100%)' }}
          >
            Open {focused.name} -&gt;
          </button>
        </div>
      </div>
    </div>
  );
}

// FSD Path: src/renderer/features/register-workspace/ui/RegisterRepoCard.tsx
function RegisterRepoCard() {
  const { isDark, triggerToast } = useUIEnv();
  const [path, setPath] = useState('~/dev/acme/payment-core');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!path.trim()) return;
        triggerToast(`Registered ${path.trim()} · @parcel/watcher active`);
      }}
      className={`w-full max-w-md rounded-2xl border p-4 space-y-3.5 ${
        isDark ? 'bg-[#080C12] border-white/[0.10]' : 'bg-white border-slate-200 shadow-xs'
      }`}
    >
      <div className="flex items-center justify-between">
        <h4 className="text-[12.5px] font-bold">Register Local Git Clone</h4>
        <Plus className="w-4 h-4 text-[#2B8B84]" />
      </div>
      <p className={`text-[11px] leading-relaxed ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
        Point Archadia to a cloned repository on disk. Native watcher will automatically index{' '}
        <span className="font-semibold text-[#2B8B84]">.ael/</span> and{' '}
        <span className="font-semibold text-[#2B8B84]">docs/adr/</span>.
      </p>
      <div className="flex gap-2">
        <input
          type="text"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          placeholder="~/dev/org/repository"
          className={`flex-1 h-9 px-3 rounded-xl border text-[11px] focus:outline-none ${
            isDark
              ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] focus:border-[#2B8B84]'
              : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-[#2B8B84]'
          }`}
        />
        <button
          type="submit"
          className="px-3.5 h-9 rounded-xl text-[#F0F9FC] text-[11px] font-semibold cursor-pointer hover:brightness-110 shrink-0"
          style={{ background: 'linear-gradient(135deg, #2B8B84 0%, #243D78 100%)' }}
        >
          Add Workspace
        </button>
      </div>
    </form>
  );
}

const CATALOG_ADR_DIRECTORY_CANDIDATES = [
  'docs/adr',
  'docs/adrs',
  'docs/decisions',
  'docs/architecture/decisions',
  'adr',
];

const CATALOG_AUTH_SCENARIOS = {
  pat: {
    label: 'PAT active',
    activeMethod: 'pat',
    pat: {
      registered: true,
      masked: 'github_pat_11A••••••••••••4f2a',
      addedAt: '2026-12-17',
      sessionOnly: false,
    },
    gh: {
      installed: true,
      loggedIn: true,
      path: '/opt/homebrew/bin/gh',
      account: 'k.tanaka',
      hostname: 'github.com',
    },
    keyringAvailable: true,
  },
  gh: {
    label: 'gh CLI active',
    activeMethod: 'gh-cli',
    pat: { registered: false },
    gh: {
      installed: true,
      loggedIn: true,
      path: '/opt/homebrew/bin/gh',
      account: 'k.tanaka',
      hostname: 'github.com',
    },
    keyringAvailable: true,
  },
  keyring: {
    label: 'Keyring unavailable',
    activeMethod: 'pat',
    pat: {
      registered: true,
      masked: 'github_pat_11A••••••••••••sess',
      addedAt: 'this session',
      sessionOnly: true,
    },
    gh: {
      installed: true,
      loggedIn: true,
      path: '/usr/bin/gh',
      account: 'k.tanaka',
      hostname: 'github.com',
    },
    keyringAvailable: false,
  },
  unauth: {
    label: 'Unauthenticated',
    activeMethod: 'none',
    pat: { registered: false },
    gh: {
      installed: true,
      loggedIn: false,
      path: '/usr/bin/gh',
      account: null,
      hostname: 'github.com',
    },
    keyringAvailable: true,
  },
  missing: {
    label: 'gh not found',
    activeMethod: 'none',
    pat: { registered: false },
    gh: {
      installed: false,
      loggedIn: false,
      path: null,
      account: null,
      hostname: 'github.com',
    },
    keyringAvailable: true,
  },
};

// FSD Path: src/renderer/features/github-auth/ui/GitHubAuthScreen.tsx
function GitHubAuthPanel() {
  const { isDark, triggerToast } = useUIEnv();
  const [scenario, setScenario] = useState('gh');
  const [patInput, setPatInput] = useState('');
  const [showPat, setShowPat] = useState(false);
  const preset = CATALOG_AUTH_SCENARIOS[scenario] || CATALOG_AUTH_SCENARIOS.gh;

  useEffect(() => {
    setPatInput('');
    setShowPat(false);
  }, [scenario]);

  const textMain = isDark ? 'text-[#F0F9FC]' : 'text-slate-900';
  const textSub = isDark ? 'text-[#8FAAB8]' : 'text-slate-500';
  const cardCls = isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90';
  const subCard = isDark
    ? 'bg-[#0B1018] border-white/[0.06]'
    : 'bg-slate-50/80 border-slate-200/80';

  const methodMeta =
    preset.activeMethod === 'pat'
      ? {
          label: 'Authenticated via PAT',
          sub: preset.pat.sessionOnly
            ? 'PAT is active for this session only (memory, not persisted).'
            : 'PAT is active and takes precedence over gh CLI.',
          icon: KeyRound,
          tone: isDark
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800',
        }
      : preset.activeMethod === 'gh-cli'
      ? {
          label: 'Authenticated via gh CLI',
          sub: 'gh CLI credentials are reused on demand and never copied or stored by Archadia.',
          icon: Terminal,
          tone: isDark
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800',
        }
      : {
          label: 'Unauthenticated',
          sub: 'No PAT registered and no usable gh CLI session. Issue / PR areas show auth guidance.',
          icon: AlertTriangle,
          tone: isDark
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
            : 'bg-amber-50 border-amber-200 text-amber-900',
        };
  const MethodIcon = methodMeta.icon;

  const ghState = !preset.gh.installed
    ? {
        pill: 'Not found',
        pillCls: isDark
          ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
          : 'bg-rose-50 border-rose-200 text-rose-700',
      }
    : !preset.gh.loggedIn
    ? {
        pill: 'Not logged in',
        pillCls: isDark
          ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
          : 'bg-amber-50 border-amber-200 text-amber-800',
      }
    : {
        pill: 'Detected & logged in',
        pillCls: isDark
          ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
          : 'bg-emerald-50 border-emerald-200 text-emerald-700',
      };

  const savePat = () => {
    if (!patInput.trim()) return;
    setScenario(scenario === 'keyring' ? 'keyring' : 'pat');
    setPatInput('');
    setShowPat(false);
    triggerToast(
      scenario === 'keyring'
        ? 'PAT saved to memory for this session only'
        : 'PAT encrypted and saved via safeStorage'
    );
  };

  const deletePat = () => {
    const next = preset.gh.installed && preset.gh.loggedIn ? 'gh' : 'unauth';
    setScenario(next);
    triggerToast(next === 'gh' ? 'PAT deleted · falling back to gh CLI' : 'PAT deleted · now unauthenticated');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-400 mr-1">
          Preview state
        </span>
        {Object.entries(CATALOG_AUTH_SCENARIOS).map(([key, value]) => (
          <button
            key={key}
            type="button"
            onClick={() => setScenario(key)}
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
              scenario === key
                ? 'bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] border-white/[0.12]'
                : isDark
                ? 'bg-[#0A0F17] border-white/[0.08] text-slate-300 hover:bg-white/[0.05]'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {value.label}
          </button>
        ))}
      </div>

      {!preset.keyringAvailable && (
        <NoticeBanner
          tone="warning"
          icon={AlertTriangle}
          title="OS キーリングが利用できません（safeStorage.isEncryptionAvailable() === false）"
        >
          Linux で Secret Service / KWallet がロックまたは不在のため、PAT はこのセッションの間だけメモリに保持されます。
          終了時に消去され、次回起動時は再登録が必要です。gh CLI の認証情報の流用はこの影響を受けません。
        </NoticeBanner>
      )}

      <div className={`rounded-2xl border p-4 ${cardCls}`}>
        <div className="flex items-start gap-3 min-w-0">
          <span className={`p-2.5 rounded-xl border shrink-0 ${methodMeta.tone}`}>
            <MethodIcon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className={`text-[13px] font-bold ${textMain}`}>{methodMeta.label}</h4>
              <span
                className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold ${
                  preset.activeMethod === 'none'
                    ? isDark
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                    : isDark
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                Priority: PAT -&gt; gh CLI -&gt; unauthenticated
              </span>
            </div>
            <p className={`text-[11px] mt-1 leading-relaxed ${textSub}`}>{methodMeta.sub}</p>
            {preset.activeMethod === 'pat' && (
              <div
                className={`mt-2 inline-flex flex-wrap items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[10.5px] font-mono ${
                  subCard
                } ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
              >
                <Lock className="w-3 h-3 text-[#2B8B84]" />
                <span>{preset.pat.masked}</span>
                <span className={`font-sans text-[9.5px] ${textSub}`}>
                  {preset.pat.sessionOnly
                    ? 'session memory only · not persisted'
                    : `encrypted via safeStorage · added ${preset.pat.addedAt}`}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`p-2 rounded-xl border ${
                  isDark
                    ? 'bg-white/[0.04] border-white/[0.08] text-[#BBE9F4]'
                    : 'bg-slate-100 border-slate-200 text-[#243D78]'
                }`}
              >
                <Terminal className="w-4 h-4" />
              </span>
              <div>
                <h4 className={`text-[12px] font-bold ${textMain}`}>gh CLI detection</h4>
                <p className={`text-[10px] ${textSub}`}>gh auth token --hostname github.com</p>
              </div>
            </div>
            <span className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold shrink-0 ${ghState.pillCls}`}>
              {ghState.pill}
            </span>
          </div>

          {preset.gh.installed ? (
            <div className={`rounded-xl border p-3 space-y-1.5 text-[10.5px] ${subCard}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Executable</span>
                <span className={`font-mono truncate ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {preset.gh.path}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Hostname</span>
                <span className={`font-mono ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {preset.gh.hostname}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Account</span>
                <span className={`font-mono ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {preset.gh.loggedIn ? `@${preset.gh.account}` : '— not logged in'}
                </span>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-xl border p-3 text-[10.5px] leading-relaxed ${
                isDark
                  ? 'bg-rose-500/[0.06] border-rose-400/20 text-rose-200'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              `gh` が見つかりませんでした。PATH と代表的なインストール先（例: /opt/homebrew/bin、/usr/bin）を検索しました。
              gh をインストールするか、PAT を登録してください。
            </div>
          )}
          {preset.gh.installed && !preset.gh.loggedIn && (
            <div
              className={`rounded-xl border p-3 text-[10.5px] leading-relaxed ${
                isDark
                  ? 'bg-amber-500/[0.06] border-amber-400/20 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              `gh` は検出されましたが github.com にログインしていません。ターミナルで <code>gh auth login</code> を実行するか、PAT を登録してください。
            </div>
          )}
          <p className={`text-[10px] leading-relaxed ${textSub}`}>
            {preset.activeMethod === 'gh-cli'
              ? '現在 gh CLI のトークンを使用中です。トークンは保存せず、必要なときだけ取得します。'
              : preset.gh.loggedIn
              ? 'PAT が優先されるため、gh CLI は待機状態です。トークンは保存されません。'
              : 'gh CLI が使えない場合は PAT を登録できます。'}
          </p>
        </div>

        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`p-2 rounded-xl border ${
                  isDark
                    ? 'bg-white/[0.04] border-white/[0.08] text-[#BBE9F4]'
                    : 'bg-slate-100 border-slate-200 text-[#243D78]'
                }`}
              >
                <KeyRound className="w-4 h-4" />
              </span>
              <div>
                <h4 className={`text-[12px] font-bold ${textMain}`}>Personal Access Token</h4>
                <p className={`text-[10px] ${textSub}`}>Fine-grained PAT recommended</p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold shrink-0 ${
                preset.pat.registered
                  ? preset.pat.sessionOnly
                    ? isDark
                      ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                    : isDark
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : isDark
                  ? 'bg-white/[0.04] border-white/[0.08] text-slate-400'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              {preset.pat.registered
                ? preset.pat.sessionOnly
                  ? 'Registered · session only'
                  : 'Registered · encrypted'
                : 'Not registered'}
            </span>
          </div>

          <div className={`rounded-xl border p-3 ${subCard}`}>
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
              Required fine-grained permissions
            </div>
            <ul className={`grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10px] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {['Metadata: Read-only', 'Contents: Read-only', 'Issues: Read-only', 'Pull requests: Read-only'].map((scope) => (
                <li key={scope} className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span>{scope}</span>
                </li>
              ))}
            </ul>
          </div>

          {preset.pat.registered ? (
            <div className="space-y-2">
              <div className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[10.5px] ${subCard}`}>
                <span className={`font-mono truncate ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {preset.pat.masked}
                </span>
                <span className={`inline-flex items-center gap-1 text-[9.5px] shrink-0 ${textSub}`}>
                  {preset.pat.sessionOnly ? (
                    <>
                      <AlertTriangle className="w-3 h-3 text-amber-500" />
                      Memory only
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3 h-3 text-emerald-500" />
                      safeStorage
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={deletePat}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-400/30 text-rose-300'
                    : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete PAT
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                savePat();
              }}
              className="space-y-2"
            >
              <label className={`block text-[10px] font-semibold ${textSub}`}>Register PAT</label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <input
                    type={showPat ? 'text' : 'password'}
                    value={patInput}
                    onChange={(e) => setPatInput(e.target.value)}
                    placeholder="github_pat_..."
                    autoComplete="off"
                    spellCheck="false"
                    className={`w-full h-9 pl-3 pr-9 rounded-xl border font-mono text-[11px] focus:outline-none ${
                      isDark
                        ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
                        : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPat((v) => !v)}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer ${
                      isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {showPat ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={!patInput.trim()}
                  className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  Save PAT
                </button>
              </div>
              <p className={`text-[10px] leading-relaxed ${textSub}`}>
                推奨は fine-grained PAT です。登録時に一度だけ Main プロセスへ送信し、保存後は平文をアプリ内に保持しません。
              </p>
            </form>
          )}

          <button
            type="button"
            onClick={() => triggerToast('Opening GitHub fine-grained PAT settings in browser...')}
            className={`inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer ${
              isDark ? 'text-[#BBE9F4] hover:text-white' : 'text-[#243D78] hover:text-[#2B8B84]'
            }`}
          >
            Create fine-grained PAT on GitHub
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div
        className={`rounded-2xl border px-4 py-3 text-[10px] leading-relaxed ${
          isDark
            ? 'bg-white/[0.02] border-white/[0.06] text-[#8FAAB8]'
            : 'bg-white border-slate-200 text-slate-500'
        }`}
      >
        <div className="font-semibold mb-1">Notes</div>
        <div>・ Archadia は読み取り専用の API しか呼びません（ADR-0002）。PAT は fine-grained の Read-only 権限を推奨します。</div>
        <div>・ v1 は github.com の 1 アカウントのみ対応します。GitHub Enterprise Server と複数アカウントの切り替えは範囲外です。</div>
      </div>
    </div>
  );
}

// FSD Path: src/renderer/features/configure-adr-directory/ui/AdrDirectorySettings.tsx
function AdrDirectorySettingsCard({ workspace = WORKSPACES_DATA[0] }) {
  const { isDark, triggerToast } = useUIEnv();
  const detectedDir =
    CATALOG_ADR_DIRECTORY_CANDIDATES.find((dir) =>
      (workspace.tree || []).some((entry) => entry.name === dir)
    ) ||
    workspace.adrDir ||
    'docs/adr';
  const [override, setOverride] = useState(null);
  const [input, setInput] = useState('');
  const effectiveDir = override || detectedDir;
  const textMain = isDark ? 'text-[#F0F9FC]' : 'text-slate-900';
  const textSub = isDark ? 'text-[#8FAAB8]' : 'text-slate-500';
  const cardCls = isDark ? 'bg-[#090D14] border-white/[0.07]' : 'bg-white border-slate-200/90';

  return (
    <div className="space-y-4 max-w-2xl">
      <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Effective directory
            </div>
            <div
              className={`mt-1 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border font-mono text-[11px] ${
                isDark
                  ? 'bg-[#05080D] border-white/[0.07] text-[#BBE9F4]'
                  : 'bg-slate-50 border-slate-200 text-[#243D78]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#2B8B84]" />
              {effectiveDir}/
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold ${
              override
                ? isDark
                  ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
                : isDark
                ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {override ? 'Custom override (local DB)' : 'Auto-detected'}
          </span>
        </div>

        <div>
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
            Auto-detection order (first existing directory wins)
          </div>
          <div className="space-y-1">
            {CATALOG_ADR_DIRECTORY_CANDIDATES.map((dir, idx) => {
              const detected = dir === detectedDir;
              const active = dir === effectiveDir;
              return (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setInput(dir)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left text-[10.5px] font-mono cursor-pointer ${
                    active
                      ? isDark
                        ? 'bg-[#0E1824] border-[#2B8B84]/60 text-[#BBE9F4]'
                        : 'bg-[#BBE9F4]/30 border-[#2B8B84]/50 text-[#243D78]'
                      : isDark
                      ? 'bg-[#0B1018] border-white/[0.05] text-slate-300 hover:border-white/[0.12]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">
                    {idx + 1}. {dir}/
                  </span>
                  <span className={`text-[9px] font-sans font-semibold shrink-0 ${textSub}`}>
                    {detected ? 'auto-detected' : active ? 'override' : 'fallback'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div>
          <label className={`block text-[10.5px] font-semibold ${textMain}`}>
            Override directory (relative to Workspace root)
          </label>
          <p className={`text-[10px] mt-0.5 ${textSub}`}>
            空にすると自動検出に戻ります。指定できるのは 1 ディレクトリのみです。設定はローカル DB に保存され、リポジトリには書き込みません。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`e.g. ${detectedDir}`}
            spellCheck="false"
            className={`flex-1 min-w-[220px] h-9 px-3 rounded-xl border font-mono text-[11px] focus:outline-none ${
              isDark
                ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
                : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84]'
            }`}
          />
          <button
            type="button"
            disabled={!input.trim()}
            onClick={() => {
              if (!input.trim()) return;
              setOverride(input.trim());
              triggerToast(`ADR directory override saved: ${input.trim()}/`);
            }}
            className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            Save override
          </button>
          <button
            type="button"
            onClick={() => {
              setOverride(null);
              setInput('');
              triggerToast(`ADR directory reset to auto-detected (${detectedDir}/)`);
            }}
            className={`h-9 px-3 rounded-xl border text-[10.5px] font-semibold cursor-pointer ${
              isDark
                ? 'bg-[#0A0F17] hover:bg-white/[0.05] border-white/[0.08] text-slate-300'
                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            Use auto
          </button>
        </div>
        <div
          className={`rounded-xl border px-3 py-2.5 text-[10px] leading-relaxed ${
            isDark
              ? 'bg-white/[0.02] border-white/[0.06] text-[#8FAAB8]'
              : 'bg-slate-50 border-slate-200 text-slate-500'
          }`}
        >
          対象はそのディレクトリ直下の <code>.md</code> のうち、ファイル名が <code>NNNN-</code> で始まるものだけです。
          例: <code>0012-orpc-messageport.md</code> -&gt; <code>ADR-0012</code>。
        </div>
      </div>
    </div>
  );
}

// FSD Path: src/renderer/features/workspace-states/ui/WorkspaceStatesGallery.tsx
function WorkspaceStatesGallery() {
  const { isDark, triggerToast } = useUIEnv();
  const textMain = isDark ? 'text-[#F0F9FC]' : 'text-slate-900';
  const textSub = isDark ? 'text-[#8FAAB8]' : 'text-slate-500';
  const sectionCls = isDark ? 'bg-[#070B10] border-white/[0.07]' : 'bg-white border-slate-200/90';
  const btnPrimary =
    'px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer hover:brightness-110';
  const btnGhost = isDark
    ? 'px-3 py-1.5 rounded-lg bg-[#0A0F17] hover:bg-white/[0.05] border border-white/[0.08] text-slate-300 text-[10.5px] font-semibold cursor-pointer'
    : 'px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-[10.5px] font-semibold cursor-pointer';

  const sections = [
    {
      key: 'missing-ael',
      label: '01 · `.ael/` が無い（空状態）',
      node: (
        <StatePanel
          tone="neutral"
          icon={Layers}
          eyebrow="Workspace · AEL"
          title=".ael/ が見つかりません"
          description="この Workspace には AEL Spec がありません。アーキテクチャ図と PR の影響判定は利用できませんが、Issue / PR と ADR の閲覧はそのまま使えます。"
          details={['Search: .ael/ (not found)', 'Diagram area shows onboarding guidance']}
          compact
          actions={
            <>
              <button
                type="button"
                onClick={() => triggerToast('Opening AEL introduction guide...')}
                className={btnPrimary}
              >
                AEL を導入する
              </button>
              <button
                type="button"
                onClick={() => triggerToast('Rescanning workspace...')}
                className={btnGhost}
              >
                再スキャン
              </button>
            </>
          }
        />
      ),
    },
    {
      key: 'unsupported-ael',
      label: '02 · AEL のバージョンがサポート外（エラー）',
      node: (
        <StatePanel
          tone="warning"
          icon={AlertTriangle}
          eyebrow="Workspace · AEL Version"
          title="サポート外の AEL バージョン"
          description="この Workspace の Spec は同梱 CLI より新しい AEL 構文を使っています。版が固定されているため、図を部分的に描かず Workspace 単位のエラーとして表示します。"
          details={['Bundled ael: 0.3.0 (pinned)', 'Workspace requires: ael > 0.3.x', 'Reference: .ael/ael.pins / kcl.mod']}
          compact
          actions={
            <>
              <button
                type="button"
                onClick={() => triggerToast('Opening Archadia releases...')}
                className={btnPrimary}
              >
                Archadia の更新を確認
              </button>
              <button
                type="button"
                onClick={() => triggerToast('Copied ael version details')}
                className={btnGhost}
              >
                詳細をコピー
              </button>
            </>
          }
        />
      ),
    },
    {
      key: 'validation-failed',
      label: '03 · AEL Spec の検証に失敗した（エラー）',
      node: (
        <StatePanel
          tone="error"
          icon={FileSearch}
          eyebrow="Workspace · AEL Validation"
          title="AEL Spec の検証に失敗しました"
          description="ael map --json / ael inspect --all --json の出力を Zod スキーマで検証できませんでした。部分的な図は描画しません。Spec を修正してから再読み込みしてください。"
          details={['$ ael map --json', 'exit code: 1', '.ael/system.k:42: unknown reference component(renderr_fsd)']}
          compact
          actions={
            <>
              <button
                type="button"
                onClick={() => triggerToast('Retrying ael map --json...')}
                className={btnPrimary}
              >
                再読み込み
              </button>
              <button
                type="button"
                onClick={() => triggerToast('Opening ael check output...')}
                className={btnGhost}
              >
                CLI 出力を見る
              </button>
            </>
          }
        />
      ),
    },
    {
      key: 'unauthenticated',
      label: '04 · 未認証（Issue / PR 領域の案内）',
      node: (
        <StatePanel
          tone="warning"
          icon={KeyRound}
          eyebrow="Issue / PR Area · GitHub Auth"
          title="GitHub に未認証です"
          description="Issue / PR を同期するには GitHub 認証が必要です。gh CLI の認証情報を流用するか、Fine-grained PAT を登録してください。公開リポジトリは未認証でも読めますが、1 時間 60 リクエストに制限されます。"
          details={['gh CLI: not logged in / not found', 'PAT: not registered', 'ADR & Architecture diagram: still available']}
          compact
          actions={
            <>
              <button
                type="button"
                onClick={() => triggerToast('Open GitHub Authentication screen')}
                className={btnPrimary}
              >
                GitHub 認証画面を開く
              </button>
              <button
                type="button"
                onClick={() => triggerToast('Checking gh auth token...')}
                className={btnGhost}
              >
                gh CLI を確認
              </button>
            </>
          }
        />
      ),
    },
    {
      key: 'offline',
      label: '05 · オフライン（キャッシュ表示 + バナー）',
      node: (
        <div className={`rounded-2xl border p-4 space-y-3 ${sectionCls}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Issue / PR Area · Offline
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-semibold ${
                isDark
                  ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <WifiOff className="w-3 h-3" />
              Cached
            </span>
          </div>
          <NoticeBanner
            tone="warning"
            icon={WifiOff}
            title="オフラインです — 最後に同期したキャッシュを表示しています"
            action={
              <button
                type="button"
                disabled
                className="px-2 py-1 rounded-lg border border-current/25 text-[9.5px] font-semibold opacity-60 cursor-not-allowed inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                Sync
              </button>
            }
          >
            最後の同期: 2026-12-18 12:42（5 分前）。接続が回復すると自動で再同期します。手動更新はオフライン中は無効です。
          </NoticeBanner>
          <div
            className={`rounded-xl border p-3 space-y-1.5 ${
              isDark ? 'bg-[#090D14] border-white/[0.06]' : 'bg-slate-50 border-slate-200/80'
            }`}
          >
            <div className="flex items-center gap-2 text-[10.5px] tabular-nums-strict">
              <span className={`font-bold ${textMain}`}>PR #152</span>
              <span className={`truncate ${textSub}`}>
                End-to-end streaming AST &amp; .ael/ incremental graph pipeline
              </span>
            </div>
            <div className={`text-[10px] ${textSub}`}>
              キャッシュ済みの Issue / PR はそのまま閲覧でき、ADR と図もローカルで動きます。
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'no-flow',
      label: '06 · Flow が無い（Data Flow モードの空状態）',
      node: (
        <StatePanel
          tone="neutral"
          icon={Network}
          eyebrow="Diagram · Data Flow Mode"
          title="Flow が定義されていません"
          description="この AEL Spec には Flow エンティティがありません。Architecture モードでは Component と uses の関係を表示できます。Flow を追加すると Data Flow モードで表示されます。"
          details={['ael inspect --all --json', 'flows: []']}
          compact
          actions={
            <button
              type="button"
              onClick={() => triggerToast('Switching to Architecture mode')}
              className={btnPrimary}
            >
              Architecture モードに切り替え
            </button>
          }
        />
      ),
    },
    {
      key: 'non-github-origin',
      label: '07 · GitHub 以外の origin（Issue / PR 無効）',
      node: (
        <StatePanel
          tone="warning"
          icon={Github}
          eyebrow="Workspace · Remote Origin"
          title="GitHub 以外の origin です"
          description="origin が github.com ではないため、Issue / PR の同期は無効です。ADR とアーキテクチャ図は引き続き利用できます。"
          details={[
            'origin: https://gitlab.example.com/acme/payment-core.git',
            'Issue / PR features: disabled',
            'Remote fetch: not attempted',
          ]}
          compact
          actions={
            <button
              type="button"
              onClick={() => triggerToast('Opening Workspace remote details...')}
              className={btnGhost}
            >
              origin を確認
            </button>
          }
        />
      ),
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {sections.map((section) => (
        <div key={section.key} className={`rounded-2xl border p-3 space-y-2 ${sectionCls}`}>
          <div className={`text-[10px] font-semibold ${textMain}`}>{section.label}</div>
          {section.node}
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// 4. WIDGETS LAYER: Self-Contained Composite Blocks (`src/renderer/widgets/*`)
// ============================================================================

// FSD Path: src/renderer/widgets/home-hero/ui/EmblemAsciiArt.tsx
// Exact v2 Folded-Ribbon 'A' Origami Emblem with diagonal glossy sheen & pointer spotlight
function EmblemAsciiArt() {
  const { isDark, motionEnabled } = useUIEnv();
  const [isPaused, setIsPaused] = useState(false);
  const [phase, setPhase] = useState(0.35);
  const pointerRef = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    if (!motionEnabled || isPaused) return;
    let rafId;
    let last = performance.now();
    const loop = (now) => {
      if (now - last >= 42) {
        const dt = (now - last) / 1000;
        last = now;
        setPhase((p) => (p + dt * 0.65) % 1);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [motionEnabled, isPaused]);

  const rows = useMemo(() => {
    const sweepProgress = phase < 0.78 ? phase / 0.78 : 1.0;
    const sweepCenter = -1.6 + sweepProgress * 3.2;
    const ptr = pointerRef.current;

    const lightAngle = phase * Math.PI * 2;
    const lx = Math.cos(lightAngle) * 0.65 + (ptr.active ? ptr.x * 0.5 : -0.35);
    const ly = Math.sin(lightAngle) * 0.45 + (ptr.active ? ptr.y * 0.5 : -0.55);

    const outRows = [];
    for (let r = 0; r < EMBLEM_ROWS; r++) {
      const rowCells = [];
      for (let c = 0; c < EMBLEM_COLS; c++) {
        const cell = EMBLEM_GRID_CELLS[r * EMBLEM_COLS + c];
        if (!cell) {
          rowCells.push(null);
          continue;
        }

        const bevelSign = cell.side >= 0 ? 1 : -1;
        const fnx = cell.normX * bevelSign;
        const fny = cell.normY * bevelSign;
        const bevelDot = Math.max(0, fnx * lx + fny * ly);
        const isRidge = Math.abs(cell.side) < 0.19;
        const baseShade = (cell.side < 0 ? 1.06 : 0.78) * cell.occlusion;

        const diagCoord = cell.nx * 0.76 + cell.ny * 0.58;
        const bandDist = Math.abs(diagCoord - sweepCenter);
        const bandSheen = motionEnabled
          ? Math.pow(Math.max(0, 1 - bandDist / 0.36), 2.4) * (0.55 + 0.45 * bevelDot)
          : 0;
        const ptrSheen = ptr.active
          ? Math.pow(
              Math.max(0, 1 - Math.hypot(cell.nx - ptr.x, cell.ny - ptr.y) / 0.65),
              2.2
            ) * 0.55
          : 0;

        const ridgeGlint = isRidge ? 0.16 + bandSheen * 0.35 : 0;
        const specular = Math.min(1, bandSheen + ptrSheen + ridgeGlint + bevelDot * 0.16);

        const lum = Math.min(1, Math.max(0.14, baseShade * 0.66 + specular * 0.55));
        const charIdx = Math.min(
          EMBLEM_ASCII_RAMP.length - 1,
          Math.max(1, Math.floor(lum * EMBLEM_ASCII_RAMP.length))
        );
        const ch =
          specular > 0.74 ? '█' : isRidge && specular > 0.42 ? '▓' : EMBLEM_ASCII_RAMP[charIdx];

        const contrastBoost = isDark ? 1.05 : 0.92;
        const sheenMix = Math.min(0.88, specular * (isDark ? 0.85 : 0.68));
        const rr = Math.min(
          255,
          Math.round(cell.rgb[0] * baseShade * contrastBoost * (1 - sheenMix) + 255 * sheenMix)
        );
        const gg = Math.min(
          255,
          Math.round(cell.rgb[1] * baseShade * contrastBoost * (1 - sheenMix) + 252 * sheenMix)
        );
        const bb = Math.min(
          255,
          Math.round(cell.rgb[2] * baseShade * contrastBoost * (1 - sheenMix) + 255 * sheenMix)
        );

        rowCells.push({
          ch,
          color: `rgb(${rr},${gg},${bb})`,
          glow: specular > 0.62,
        });
      }
      outRows.push(rowCells);
    }
    return outRows;
  }, [phase, isDark, motionEnabled]);

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
          y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
          active: true,
        };
      }}
      onMouseLeave={() => {
        pointerRef.current = { x: 0, y: 0, active: false };
      }}
      className={`relative rounded-2xl backdrop-blur-md border px-4 py-5 overflow-hidden select-none transition-colors duration-300 ${
        isDark
          ? 'bg-[#070B11]/82 border-white/[0.08] shadow-[inset_0_0_54px_rgba(43,139,132,0.14)]'
          : 'bg-white/75 border-slate-200/85 shadow-[inset_0_0_36px_rgba(36,61,120,0.06)]'
      }`}
    >
      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
        <span
          className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold tracking-wider ${
            isDark
              ? 'bg-[#080C12]/90 border-white/[0.08] text-[#BBE9F4]'
              : 'bg-white/90 border-slate-200/80 text-[#243D78]'
          }`}
        >
          EMBLEM :: ASCII
        </span>
        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          title={isPaused ? 'Resume sheen animation' : 'Pause sheen animation'}
          className={`p-1 rounded-full border transition-colors cursor-pointer ${
            isDark
              ? 'bg-[#080C12]/90 hover:bg-white/10 border-white/[0.08] text-[#9AB6C4]'
              : 'bg-white/90 hover:bg-slate-100 border-slate-200/80 text-slate-600'
          }`}
        >
          {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
        </button>
      </div>

      <pre className="text-[8.5px] sm:text-[10px] leading-[1.05] tracking-[0.04em] font-bold text-center mx-auto whitespace-pre overflow-hidden">
        {rows.map((rowCells, rIdx) => (
          <div key={rIdx}>
            {rowCells.map((cell, cIdx) =>
              cell ? (
                <span
                  key={cIdx}
                  style={{
                    color: cell.color,
                    textShadow:
                      cell.glow && isDark ? '0 0 8px rgba(255,255,255,0.65)' : undefined,
                  }}
                >
                  {cell.ch}
                </span>
              ) : (
                ' '
              )
            )}
          </div>
        ))}
      </pre>
    </div>
  );
}

// FSD Path: src/renderer/widgets/home-hero/ui/ArchadiaAsciiLogo.tsx
// Exact v2 Terminal ASCII Character Matrix Wordmark (`@`, `#`, `%`, `*`, `+`, `=`) with SVG Sheen
const ASCII_MATRIX_GLYPHS = {
  A: ['  ###  ', ' ## ## ', '##   ##', '#######', '##   ##', '##   ##', '##   ##'],
  R: ['###### ', '##   ##', '##   ##', '###### ', '##  ## ', '##   ##', '##   ##'],
  C: [' ##### ', '##   ##', '##     ', '##     ', '##     ', '##   ##', ' ##### '],
  H: ['##   ##', '##   ##', '##   ##', '#######', '##   ##', '##   ##', '##   ##'],
  D: ['#####  ', '##  ## ', '##   ##', '##   ##', '##   ##', '##  ## ', '#####  '],
  I: ['#####', '  ## ', '  ## ', '  ## ', '  ## ', '  ## ', '#####'],
};

function ArchadiaAsciiLogo() {
  const { isDark, motionEnabled } = useUIEnv();

  const asciiLayout = useMemo(() => {
    const word = 'ARCHADIA'.split('');
    const rows = Array.from({ length: 7 }, () => '');
    word.forEach((ch, idx) => {
      const g = ASCII_MATRIX_GLYPHS[ch];
      for (let r = 0; r < 7; r++) {
        rows[r] += (idx > 0 ? '  ' : '') + g[r];
      }
    });
    const rowChars = ['@', '#', '#', '%', '*', '+', '='];
    const cells = [];
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        if (rows[r][c] === '#') {
          const isTopEdge = r === 0 || rows[r - 1][c] !== '#';
          cells.push({
            r,
            c,
            ch: isTopEdge ? '@' : rowChars[r],
            tier: isTopEdge ? 3 : r < 3 ? 2 : 1,
          });
        }
      }
    }
    return {
      cells,
      cols: rows[0].length,
      rows: 7,
      cellW: 5.5,
      cellH: 6.8,
    };
  }, []);

  const totalW = asciiLayout.cols * asciiLayout.cellW;
  const totalH = asciiLayout.rows * asciiLayout.cellH;

  return (
    <div className="inline-flex flex-col items-center select-none">
      <svg
        role="img"
        aria-label="Archadia"
        viewBox={`0 0 ${totalW + 12} ${totalH + 10}`}
        className="w-[340px] sm:w-[475px] md:w-[545px] max-w-full h-auto block overflow-visible"
      >
        <defs>
          <linearGradient
            id="cat-ascii-matrix-grad"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2={totalW}
            y2={totalH}
          >
            {isDark ? (
              <>
                <stop offset="0%" stopColor="#FF9A47" />
                <stop offset="30%" stopColor="#F0F9FC" />
                <stop offset="68%" stopColor="#7CE7FF" />
                <stop offset="100%" stopColor="#2B8B84" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#D95F18" />
                <stop offset="30%" stopColor="#0F172A" />
                <stop offset="72%" stopColor="#243D78" />
                <stop offset="100%" stopColor="#2B8B84" />
              </>
            )}
          </linearGradient>

          <linearGradient
            id="cat-ascii-matrix-sheen"
            gradientUnits="userSpaceOnUse"
            x1="-120"
            y1="0"
            x2="-20"
            y2="24"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity={isDark ? '0.95' : '0.82'} />
            <stop offset="100%" stopColor="#7CE7FF" stopOpacity="0" />
            {motionEnabled && (
              <>
                <animate
                  attributeName="x1"
                  values={`-120; ${totalW + 60}; ${totalW + 60}`}
                  keyTimes="0; 0.62; 1"
                  dur="4.2s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="x2"
                  values={`-20; ${totalW + 160}; ${totalW + 160}`}
                  keyTimes="0; 0.62; 1"
                  dur="4.2s"
                  repeatCount="indefinite"
                />
              </>
            )}
          </linearGradient>
        </defs>

        <g transform="translate(6, 9)">
          <g transform="translate(0.75, 0.95)" opacity={isDark ? 0.45 : 0.14}>
            {asciiLayout.cells.map((cell, idx) => (
              <text
                key={`dp-${idx}`}
                x={cell.c * asciiLayout.cellW + asciiLayout.cellW / 2}
                y={cell.r * asciiLayout.cellH}
                textAnchor="middle"
                fill={isDark ? '#020408' : '#243D78'}
                className="text-[7.2px] font-bold"
              >
                {cell.ch}
              </text>
            ))}
          </g>

          {asciiLayout.cells.map((cell, idx) => (
            <text
              key={idx}
              x={cell.c * asciiLayout.cellW + asciiLayout.cellW / 2}
              y={cell.r * asciiLayout.cellH}
              textAnchor="middle"
              fill="url(#cat-ascii-matrix-grad)"
              fillOpacity={cell.tier === 3 ? 1 : cell.tier === 2 ? 0.9 : 0.78}
              className="text-[7.2px] font-bold"
            >
              {cell.ch}
            </text>
          ))}

          {motionEnabled &&
            asciiLayout.cells.map((cell, idx) => (
              <text
                key={`sh-${idx}`}
                x={cell.c * asciiLayout.cellW + asciiLayout.cellW / 2}
                y={cell.r * asciiLayout.cellH}
                textAnchor="middle"
                fill="url(#cat-ascii-matrix-sheen)"
                className="text-[7.2px] font-bold"
              >
                {cell.ch}
              </text>
            ))}
        </g>
      </svg>
    </div>
  );
}

// FSD Path: src/renderer/widgets/home-hero/ui/FloatingHomeTopBar.tsx
function FloatingHomeTopBar() {
  const { isDark, toggleTheme, triggerToast } = useUIEnv();
  const [verOpen, setVerOpen] = useState(false);

  return (
    <div
      className={`inline-flex items-center p-1 rounded-full backdrop-blur-xl transition-all duration-300 ${
        isDark
          ? 'bg-[#080C12]/82 ring-1 ring-white/[0.08] shadow-[0_8px_28px_rgba(0,0,0,0.55)]'
          : 'bg-white/78 ring-1 ring-slate-900/[0.07] shadow-[0_4px_20px_rgba(15,23,42,0.06)]'
      }`}
    >
      <button
        type="button"
        onClick={toggleTheme}
        className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${
          isDark ? 'hover:bg-white/[0.07] text-[#E2F3F8]' : 'hover:bg-slate-900/[0.05] text-slate-700'
        }`}
      >
        {isDark ? <Moon className="w-3.5 h-3.5 text-[#BBE9F4]" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
        <span>{isDark ? 'Dark' : 'Light'}</span>
      </button>

      <span className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-900/[0.08]'}`} />

      <div className="relative">
        <button
          type="button"
          onClick={() => setVerOpen((v) => !v)}
          className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer tabular-nums-strict ${
            verOpen
              ? isDark
                ? 'bg-[#2B8B84]/25 text-[#BBE9F4]'
                : 'bg-[#BBE9F4]/50 text-[#243D78]'
              : isDark
              ? 'hover:bg-white/[0.07] text-[#E2F3F8]'
              : 'hover:bg-slate-900/[0.05] text-slate-700'
          }`}
        >
          <Tag className="w-3.5 h-3.5 text-[#2B8B84]" />
          <span>v1.0.0</span>
        </button>

        {verOpen && (
          <div
            className={`absolute right-0 mt-2.5 w-72 rounded-2xl border p-4 shadow-2xl animate-pop-in z-50 ${
              isDark ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold">Archadia Desktop</span>
              <StatusPill status="Up to date" />
            </div>
            <div className={`text-[10.5px] space-y-1 mb-3 tabular-nums-strict ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
              <div>Version: v1.0.0 (unsigned preview)</div>
              <div>Runtime: Electron 34 · Node 22</div>
              <div>Channel: GitHub Releases</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setVerOpen(false);
                triggerToast('Checked GitHub Releases · v1.0.0 is latest');
              }}
              className={`w-full py-1.5 rounded-xl border text-[10.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                isDark
                  ? 'bg-[#0E1620] hover:bg-[#142030] border-white/[0.08] text-[#BBE9F4]'
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <RefreshCw className="w-3 h-3" />
              Check for Updates
            </button>
          </div>
        )}
      </div>

      <span className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-900/[0.08]'}`} />

      <button
        type="button"
        onClick={() => triggerToast('Opening github.com/acme/archadia...')}
        className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${
          isDark ? 'hover:bg-white/[0.07] text-[#E2F3F8]' : 'hover:bg-slate-900/[0.05] text-slate-700'
        }`}
      >
        <Github className="w-3.5 h-3.5" />
        <span>github</span>
        <ArrowUpRight className="w-3 h-3 opacity-60" />
      </button>
    </div>
  );
}

// FSD Path: src/renderer/widgets/workspace-header/ui/WorkspaceHeader.tsx
// Includes v2 `max-w-[280px]` truncation protection for long monorepo branch names
function WorkspaceHeaderPreview({ showMacTraffic = true }) {
  const { isDark, motionEnabled, toggleTheme, stressMode, triggerToast } = useUIEnv();
  const [viewMode, setViewMode] = useState('spatial');
  const [prId, setPrId] = useState('PR-149');
  const ws = stressMode ? WORKSPACES_DATA[1] : WORKSPACES_DATA[0];

  return (
    <div
      className={`h-12 rounded-xl backdrop-blur-xl border px-3.5 flex items-center justify-between gap-2.5 transition-colors ${
        isDark
          ? 'bg-[#05080D]/95 border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.65)]'
          : 'bg-white/90 border-slate-200/85 shadow-2xs'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {showMacTraffic && (
          <div className="flex items-center gap-1.5 mr-1 shrink-0" title="macOS Window Traffic Lights Safe Area (-webkit-app-region: drag)">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
          </div>
        )}

        <button
          type="button"
          onClick={() => triggerToast('Return to Home Screen')}
          className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
            isDark
              ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.07] text-[#C8E4EE]'
              : 'bg-white/90 hover:bg-slate-50 border-slate-200/90 text-slate-700'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Home</span>
        </button>

        {/* v2 max-w-[280px] prevents long monorepo branches from pushing center pill off-axis */}
        <div
          title={`${ws.name} / ${ws.branch}`}
          className={`h-8 px-3 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-2 min-w-0 max-w-[280px] ${
            isDark
              ? 'bg-[#0A0F17] border-white/[0.07] text-[#F0F9FC]'
              : 'bg-white/90 border-slate-200/90 text-slate-900'
          }`}
        >
          <FolderGit2 className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-[#BBE9F4]' : 'text-[#2B8B84]'}`} />
          <span className="truncate">{ws.name}</span>
          <span className={isDark ? 'text-slate-600' : 'text-slate-300'}>/</span>
          <span className={`truncate font-medium ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
            {ws.branch}
          </span>
        </div>

        <span
          className={`hidden xl:inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-[10px] font-semibold shrink-0 ${
            isDark
              ? 'bg-[#2B8B84]/15 border-[#2B8B84]/25 text-[#BBE9F4]'
              : 'bg-emerald-50/90 border-emerald-200/80 text-emerald-700'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {motionEnabled && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#BBE9F4] opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2B8B84]" />
          </span>
          Watcher
        </span>
      </div>

      <div className="hidden md:block">
        <SlidingPillSwitch
          value={viewMode}
          onChange={setViewMode}
          options={[
            { value: 'spatial', label: 'Spatial Canvas', icon: Compass },
            { value: 'ide', label: 'Split-Pane IDE', icon: Columns2 },
          ]}
        />
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <div className="hidden lg:block">
          <PrImpactDropdown activePrId={prId} onChangePr={setPrId} />
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className={`relative h-8 w-[62px] p-1 rounded-lg border flex items-center justify-between cursor-pointer ${
            isDark ? 'bg-[#080C12] border-white/[0.07]' : 'bg-slate-100 border-slate-200/90'
          }`}
        >
          <span
            className={`absolute top-1 bottom-1 left-1 w-[26px] rounded-md transition-all duration-300 ${
              isDark
                ? 'translate-x-[26px] bg-[#121E2C] border border-white/[0.10]'
                : 'translate-x-0 bg-white border border-slate-200/80'
            }`}
          />
          <span className="relative z-10 w-[26px] flex items-center justify-center">
            <Sun className={`w-3.5 h-3.5 ${!isDark ? 'text-amber-500' : 'text-[#5B7785]'}`} />
          </span>
          <span className="relative z-10 w-[26px] flex items-center justify-center">
            <Moon className={`w-3.5 h-3.5 ${isDark ? 'text-[#BBE9F4]' : 'text-slate-400'}`} />
          </span>
        </button>
      </div>
    </div>
  );
}

// FSD Path: src/renderer/widgets/architecture-canvas/ui/MiniArchitectureCanvas.tsx
// Live interactive 4-node subset including v2 `Keychain / Auth Vault` + Orthogonal SVG Edges
const MINI_INITIAL_NODES = [
  { ...V2_COMPONENTS[0], x: 24, y: 112 },  // Renderer / FSD
  { ...V2_COMPONENTS[1], x: 356, y: 112 }, // oRPC Bridge
  { ...V2_COMPONENTS[3], x: 690, y: 34 },  // Keychain / Auth Vault (`shield`)
  { ...V2_COMPONENTS[6], x: 1024, y: 112 }, // GitHub Sync
];

const MINI_EDGES = [
  { id: 'me-1', from: 'renderer-fsd', to: 'orpc-bridge', label: 'oRPC::call', protocol: 'MessagePort', impactPr: 'PR-152' },
  { id: 'me-2', from: 'orpc-bridge', to: 'keychain-vault', label: 'authStatus()', protocol: 'Zod::Auth', impactPr: 'PR-149' },
  { id: 'me-3', from: 'keychain-vault', to: 'github-sync', label: 'withToken()', protocol: 'Keychain', impactPr: 'PR-149' },
];

function MiniArchitectureCanvasWidget() {
  const { isDark, motionEnabled } = useUIEnv();
  const [nodes, setNodes] = useState(MINI_INITIAL_NODES);
  const [selectedId, setSelectedId] = useState('keychain-vault');
  const [diagramMode, setDiagramMode] = useState('dataflow');
  const [prOverlayId, setPrOverlayId] = useState('PR-149');
  const [cam, setCam] = useState({ x: 18, y: 26, zoom: 0.72 });
  const dragRef = useRef(null);

  const activePr = V2_PRS.find((p) => p.id === prOverlayId) || null;

  const startDragNode = (e, node) => {
    e.stopPropagation();
    dragRef.current = {
      id: node.id,
      sx: e.clientX,
      sy: e.clientY,
      ox: node.x,
      oy: node.y,
      moved: false,
    };
    const onMove = (me) => {
      if (!dragRef.current) return;
      const dx = (me.clientX - dragRef.current.sx) / cam.zoom;
      const dy = (me.clientY - dragRef.current.sy) / cam.zoom;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragRef.current.moved = true;
      if (dragRef.current.moved) {
        const id = dragRef.current.id;
        const nx = Math.round(dragRef.current.ox + dx);
        const ny = Math.round(dragRef.current.oy + dy);
        setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, x: nx, y: ny } : n)));
      }
    };
    const onUp = () => {
      const wasMoved = dragRef.current?.moved;
      const id = dragRef.current?.id;
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!wasMoved && id) setSelectedId(id);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="relative">
      {/* Top-Left Diagram Mode Switch + PR Impact Filter */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2">
        <SlidingPillSwitch
          variant="brand"
          value={diagramMode}
          onChange={setDiagramMode}
          options={[
            { value: 'architecture', label: 'Architecture' },
            { value: 'dataflow', label: 'Data Flow' },
          ]}
          widthClass="w-[224px]"
        />
        <PrImpactDropdown activePrId={prOverlayId} onChangePr={setPrOverlayId} />
      </div>

      <InfiniteCanvas
        camera={cam}
        onChangeCamera={setCam}
        isPrImpactActive={Boolean(activePr)}
        heightClass="h-[340px]"
      >
        <div className="relative" style={{ width: 1320, height: 320 }}>
          <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
            <defs>
              <filter id="mini-orb-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation={isDark ? '3.0' : '2.0'} result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <marker id="mini-arr-flow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2B8B84" />
              </marker>
              <marker id="mini-arr-impact" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#F59E0B' : '#D97706'} />
              </marker>
              <marker id="mini-arr-slate" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#2A425E' : '#94A3B8'} />
              </marker>
            </defs>

            {MINI_EDGES.map((edge, idx) => {
              const src = nodes.find((n) => n.id === edge.from);
              const dst = nodes.find((n) => n.id === edge.to);
              if (!src || !dst) return null;
              const x1 = src.x + 250;
              const y1 = src.y + 62;
              const x2 = dst.x;
              const y2 = dst.y + 62;
              const { pathD, labelX, labelY } = buildOrthogonalPath(x1, y1, x2, y2, 0.5, 'mid', 8);

              const isImpact = activePr && edge.impactPr === activePr.id;
              const isFlow = diagramMode === 'dataflow';
              const stroke = isImpact
                ? isDark
                  ? '#F59E0B'
                  : '#D97706'
                : isFlow
                ? '#2B8B84'
                : isDark
                ? '#2A425E'
                : '#94A3B8';
              const showPkt = motionEnabled && (isFlow || isImpact);
              const text = isFlow ? edge.label : edge.protocol;
              const pillW = Math.max(84, text.length * 7.4 + 24);

              return (
                <g key={edge.id}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isImpact ? 2.75 : isFlow ? 2.2 : 1.75}
                    strokeDasharray={isFlow || isImpact ? '6 5' : undefined}
                    className={showPkt ? 'animate-flow-dash' : ''}
                    markerEnd={
                      isImpact
                        ? 'url(#mini-arr-impact)'
                        : isFlow
                        ? 'url(#mini-arr-flow)'
                        : 'url(#mini-arr-slate)'
                    }
                  />
                  <circle cx={x1} cy={y1} r="3.5" fill={stroke} />
                  {showPkt && (
                    <circle
                      r={isImpact ? 4.5 : 3.8}
                      fill={isImpact ? '#FBBF24' : isDark ? '#BBE9F4' : '#2B8B84'}
                      filter="url(#mini-orb-glow)"
                    >
                      <animateMotion
                        dur={`${2.1 + idx * 0.4}s`}
                        repeatCount="indefinite"
                        path={pathD}
                      />
                    </circle>
                  )}
                  <g transform={`translate(${labelX}, ${labelY})`}>
                    <rect
                      x={-pillW / 2}
                      y="-12"
                      width={pillW}
                      height="24"
                      rx="12"
                      fill={isDark ? '#070A0F' : '#FFFFFF'}
                      stroke={stroke}
                      strokeWidth="1.25"
                    />
                    <text
                      textAnchor="middle"
                      y="3.5"
                      fill={
                        isImpact
                          ? isDark
                            ? '#FBBF24'
                            : '#B45309'
                          : isFlow
                          ? isDark
                            ? '#BBE9F4'
                            : '#2B8B84'
                          : isDark
                          ? '#A8C4D0'
                          : '#334155'
                      }
                      className="text-[10.5px] font-semibold"
                    >
                      {text}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          {nodes.map((node) => {
            const impact = activePr?.impactedNodes?.[node.id];
            const vState = impact
              ? 'pr-impact'
              : selectedId === node.id
              ? 'selected'
              : 'default';
            return (
              <div key={node.id} style={{ left: node.x, top: node.y }} className="absolute">
                <ArchNodeCard
                  node={node}
                  visualState={vState}
                  prDiff={impact || { additions: 0, deletions: 0 }}
                  draggable
                  onPointerDown={(e) => startDragNode(e, node)}
                />
              </div>
            );
          })}
        </div>
      </InfiniteCanvas>

      {/* Bottom-Left Viewport Controls */}
      <div
        className={`absolute bottom-3 left-3 z-20 inline-flex items-center gap-0.5 p-1 rounded-xl backdrop-blur-xl border shadow-sm tabular-nums-strict ${
          isDark
            ? 'bg-[#080C12]/90 border-white/[0.08] text-[#E8F6FA]'
            : 'bg-white/90 border-slate-200 text-slate-700'
        }`}
      >
        <button
          type="button"
          onClick={() => setCam((c) => ({ ...c, zoom: Math.max(0.4, Number((c.zoom - 0.1).toFixed(2))) }))}
          className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="px-2 text-[10.5px] font-semibold">{Math.round(cam.zoom * 100)}%</span>
        <button
          type="button"
          onClick={() => setCam((c) => ({ ...c, zoom: Math.min(1.6, Number((c.zoom + 0.1).toFixed(2))) }))}
          className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <div className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />
        <button
          type="button"
          onClick={() => setCam({ x: 18, y: 26, zoom: 0.72 })}
          className={`px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
            isDark ? 'hover:bg-white/10 text-[#BBE9F4]' : 'hover:bg-slate-100 text-[#2B8B84]'
          }`}
        >
          Fit View
        </button>
        <button
          type="button"
          onClick={() => {
            setNodes(MINI_INITIAL_NODES);
            setCam({ x: 18, y: 26, zoom: 0.72 });
          }}
          className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
          title="Reset Node Positions"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

// FSD Path: src/renderer/widgets/{node-inspector,ide-explorer}/index.ts
function InspectorAndIdeExplorerPreview() {
  const { isDark, stressMode, triggerToast } = useUIEnv();
  const vaultNode = V2_COMPONENTS[3]; // Keychain / Auth Vault
  const [selectedTreeId, setSelectedTreeId] = useState('keychain-vault');
  const [splitPreset, setSplitPreset] = useState('50/50');
  const ws = stressMode ? WORKSPACES_DATA[1] : WORKSPACES_DATA[0];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left: Spatial Right Inspector (`Keychain / Auth Vault`) */}
      <div
        className={`xl:col-span-5 rounded-2xl border flex flex-col overflow-hidden ${
          isDark
            ? 'bg-[#080C12]/95 border-white/[0.08] shadow-xl'
            : 'bg-white border-slate-200/90 shadow-md'
        }`}
      >
        <div
          className={`p-3.5 border-b flex items-center justify-between gap-2 ${
            isDark ? 'border-white/[0.06] bg-[#0B1018]' : 'border-slate-200/70 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`p-2 rounded-xl bg-gradient-to-br ${vaultNode.iconGradient} text-white`}>
              <CompIcon type={vaultNode.icon} className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h4 className="text-[12px] font-bold truncate">{vaultNode.label}</h4>
              <p className="text-[10px] text-slate-400">{vaultNode.layer}</p>
            </div>
          </div>
          <span className="text-[9.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
            +196 -28
          </span>
        </div>

        <div className="p-3.5 space-y-3.5 text-[10.5px] flex-1">
          <div>
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
              .ael/ Boundary &amp; Invariants
            </div>
            <div
              className={`px-2.5 py-1.5 rounded-lg border truncate mb-2 ${
                isDark ? 'bg-[#05080D] border-white/[0.06] text-indigo-300' : 'bg-slate-50 border-slate-200 text-indigo-700'
              }`}
            >
              {vaultNode.pathGlob}
            </div>
            <ul className="space-y-1">
              {vaultNode.aelInvariants.slice(0, 3).map((inv, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span className="truncate">{inv}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-amber-500 mb-1.5">
              PR #149 Touched Files
            </div>
            <div className="space-y-1 tabular-nums-strict">
              <div
                className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between ${
                  isDark ? 'bg-amber-500/[0.08] border-amber-500/[0.16]' : 'bg-amber-50/80 border-amber-200'
                }`}
              >
                <span className="truncate">safe-storage-encrypted-vault.ts</span>
                <span className={`font-semibold shrink-0 ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>+88 -12</span>
              </div>
              <div
                className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between ${
                  isDark ? 'bg-amber-500/[0.08] border-amber-500/[0.16]' : 'bg-amber-50/80 border-amber-200'
                }`}
              >
                <span className="truncate">linux-kwallet-secret-service-guard.ts</span>
                <span className={`font-semibold shrink-0 ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>+14 -2</span>
              </div>
            </div>
          </div>
        </div>

        <div className={`p-3 border-t ${isDark ? 'border-white/[0.06] bg-[#0B1018]' : 'border-slate-100 bg-slate-50/60'}`}>
          <button
            type="button"
            onClick={() => triggerToast('Open Keychain / Auth Vault in Split-Pane IDE')}
            className="w-full py-2 rounded-xl bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[11px] font-semibold cursor-pointer hover:brightness-110"
          >
            Open in Split-Pane IDE -&gt;
          </button>
        </div>
      </div>

      {/* Right: Split-Pane IDE Workspace Explorer (8 v2 Nodes) + Split Ratio Divider Bar */}
      <div
        className={`xl:col-span-7 rounded-2xl border overflow-hidden flex flex-col ${
          isDark ? 'bg-[#06090E] border-white/[0.08]' : 'bg-white border-slate-200/90 shadow-sm'
        }`}
      >
        <div
          className={`h-10 px-3.5 border-b flex items-center justify-between gap-2 ${
            isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200/70 bg-slate-50/70'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 shrink-0">
            Workspace Explorer (8 Nodes)
          </span>
          <span
            title={ws.branch}
            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded truncate max-w-[160px] ${
              isDark ? 'bg-white/5 text-slate-300' : 'bg-slate-200/70 text-slate-600'
            }`}
          >
            {ws.branch}
          </span>
        </div>

        <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] flex-1">
          {V2_COMPONENTS.map((comp) => {
            const active = selectedTreeId === comp.id;
            const impacted = ['keychain-vault', 'github-sync', 'orpc-bridge'].includes(comp.id);
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => setSelectedTreeId(comp.id)}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                  active
                    ? isDark
                      ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30'
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-200/80 font-semibold'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/5 border border-transparent'
                    : 'text-slate-700 hover:bg-slate-100/80 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <CompIcon
                    type={comp.icon}
                    className={`w-3.5 h-3.5 shrink-0 ${
                      impacted ? 'text-amber-500' : active ? 'text-indigo-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{comp.label}</span>
                </span>
                {impacted && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Split-Pane Resizer Bar with 0/100, 30/70, 50/50, 70/30 presets */}
        <div
          className={`h-9 px-3.5 border-t flex items-center justify-between text-[10px] ${
            isDark ? 'bg-[#080C12] border-white/[0.06]' : 'bg-slate-100/90 border-slate-200/90'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold uppercase tracking-[0.08em] text-slate-400">
            <span>Detail Viewer</span>
            <span className="text-indigo-400">:: component</span>
            {splitPreset === '0/100' && (
              <button
                type="button"
                onClick={() => setSplitPreset('50/50')}
                className={`ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[9.5px] normal-case cursor-pointer ${
                  isDark ? 'bg-[#2B8B84]/20 border-[#BBE9F4]/25 text-[#BBE9F4]' : 'bg-white border-slate-200 text-[#243D78]'
                }`}
              >
                <Network className="w-3 h-3 text-[#2B8B84]" />
                Show Graph
              </button>
            )}
          </div>

          <GripHorizontal className="w-4 h-4 text-slate-400 hidden sm:block" />

          <div className="flex items-center gap-1 tabular-nums-strict">
            {['0/100', '30/70', '50/50', '70/30'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSplitPreset(preset)}
                className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                  splitPreset === preset
                    ? isDark
                      ? 'bg-indigo-500/25 text-indigo-300'
                      : 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// CATALOG SECTION CARD WRAPPER (`CatalogSectionCard`)
// ============================================================================

const LAYER_RULES = {
  foundations: {
    badge: '0. Foundations',
    darkCls: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    lightCls: 'bg-purple-50 text-purple-700 border-purple-200',
    rule: 'CSS変数 / Tailwind トークン定義（全レイヤーから参照可）',
  },
  shared: {
    badge: '1. shared',
    darkCls: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    lightCls: 'bg-sky-50 text-sky-700 border-sky-200',
    rule: 'shared → 外部パッケージのみ import 可（ドメイン知識ゼロ）',
  },
  entities: {
    badge: '2. entities',
    darkCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    lightCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rule: 'entities → shared のみ import 可（※他 entity の直接 import 禁止・Slotで結合）',
  },
  features: {
    badge: '3. features',
    darkCls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    lightCls: 'bg-amber-50 text-amber-800 border-amber-200',
    rule: 'features → entities, shared のみ import 可',
  },
  widgets: {
    badge: '4. widgets',
    darkCls: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    lightCls: 'bg-rose-50 text-rose-700 border-rose-200',
    rule: 'widgets → features, entities, shared を統合する自己完結ブロック',
  },
};

function CatalogSectionCard({
  layer,
  sliceName,
  title,
  fsdPath,
  description,
  controls,
  apiCode,
  auroraStage = false,
  children,
}) {
  const { isDark, triggerToast } = useUIEnv();
  const [tab, setTab] = useState('preview');
  const meta = LAYER_RULES[layer] || LAYER_RULES.shared;

  return (
    <section
      className={`rounded-2xl border overflow-hidden transition-colors duration-300 ${
        isDark
          ? 'bg-[#070B10] border-white/[0.08] shadow-[0_12px_32px_rgba(0,0,0,0.5)]'
          : 'bg-white border-slate-200/90 shadow-[0_4px_20px_rgba(15,23,42,0.04)]'
      }`}
    >
      <div
        className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
          isDark ? 'bg-[#0A0F17] border-white/[0.06]' : 'bg-slate-50/80 border-slate-200/80'
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2 py-0.5 rounded-md border text-[9.5px] font-bold tracking-wider uppercase ${
                isDark ? meta.darkCls : meta.lightCls
              }`}
            >
              {meta.badge}
            </span>
            {sliceName && (
              <span
                className={`px-2 py-0.5 rounded-md border text-[9.5px] font-semibold ${
                  isDark ? 'bg-white/5 border-white/10 text-[#BBE9F4]' : 'bg-slate-100 border-slate-200 text-[#243D78]'
                }`}
              >
                {sliceName}
              </span>
            )}
            <h3 className={`text-[13.5px] font-bold tracking-[-0.02em] ${isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}`}>
              {title}
            </h3>
          </div>

          <div className="flex items-center gap-2 flex-wrap text-[10px]">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(fsdPath);
                triggerToast(`Copied path: ${fsdPath}`);
              }}
              className={`inline-flex items-center gap-1 font-medium cursor-pointer hover:underline ${
                isDark ? 'text-[#BBE9F4]/85' : 'text-[#2B8B84]'
              }`}
              title="クリックしてファイルパスをコピー"
            >
              <Copy className="w-2.5 h-2.5" />
              {fsdPath}
            </button>
            <span className="opacity-30">|</span>
            <span className={isDark ? 'text-[#7D9CA8]' : 'text-slate-500'}>{meta.rule}</span>
          </div>
        </div>

        {apiCode && (
          <div
            className={`inline-flex p-0.5 rounded-lg border text-[10px] shrink-0 ${
              isDark ? 'bg-[#05080D] border-white/[0.07]' : 'bg-slate-200/60 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setTab('preview')}
              className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                tab === 'preview'
                  ? isDark
                    ? 'bg-[#142334] text-[#BBE9F4]'
                    : 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => setTab('api')}
              className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 cursor-pointer ${
                tab === 'api'
                  ? isDark
                    ? 'bg-[#142334] text-[#BBE9F4]'
                    : 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-400'
              }`}
            >
              <Code2 className="w-3 h-3" />
              Public API / Props
            </button>
          </div>
        )}
      </div>

      {(description || controls) && (
        <div
          className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-3 text-[11px] ${
            isDark ? 'border-white/[0.05] bg-[#080C12]' : 'border-slate-100 bg-white'
          }`}
        >
          {description && (
            <p className={`leading-relaxed max-w-3xl ${isDark ? 'text-[#9AB6C4]' : 'text-slate-600'}`}>
              {description}
            </p>
          )}
          {controls && <div className="flex flex-wrap items-center gap-2 shrink-0">{controls}</div>}
        </div>
      )}

      {tab === 'preview' ? (
        <div
          className={`relative p-5 sm:p-6 overflow-x-auto transition-colors duration-300 ${
            isDark ? 'bg-[#030508]' : 'bg-[#F5F9FB]'
          }`}
          style={{
            backgroundImage: isDark
              ? 'radial-gradient(circle, rgba(187,233,244,0.12) 1px, transparent 1px)'
              : 'radial-gradient(circle, rgba(36,61,120,0.14) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {auroraStage && <AmbientMeshBackdrop />}
          <div className="relative z-10">{children}</div>
        </div>
      ) : (
        <div className={`p-4 overflow-x-auto text-[11px] leading-relaxed ${isDark ? 'bg-[#04060A] text-[#D6EEF5]' : 'bg-slate-900 text-slate-100'}`}>
          <pre className="whitespace-pre">{apiCode}</pre>
        </div>
      )}
    </section>
  );
}

// ============================================================================
// MAIN DESIGN CATALOG SHELL
// ============================================================================

const SIDEBAR_LAYERS = [
  { id: 'all', label: 'All Layers (全表示)', icon: BookOpen, count: 22 },
  { id: 'foundations', label: '0. Foundations', icon: Palette, count: 1 },
  { id: 'shared', label: '1. shared (UI / Lib)', icon: Box, count: 3 },
  { id: 'entities', label: '2. entities (5 Domains)', icon: Layers, count: 8 },
  { id: 'features', label: '3. features (Actions)', icon: Sliders, count: 6 },
  { id: 'widgets', label: '4. widgets (Composites)', icon: Terminal, count: 4 },
];

export default function App() {
  const [theme, setTheme] = useState('light');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [stressMode, setStressMode] = useState(false);
  const [activeLayer, setActiveLayer] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  // Story-local interactive states
  const [backdropImpact, setBackdropImpact] = useState(false);
  const [demoCam, setDemoCam] = useState({ x: 30, y: 24, zoom: 1 });
  const [nodeState, setNodeState] = useState('pr-impact');
  const [nodeCompact, setNodeCompact] = useState(false);
  const [activeAdrId, setActiveAdrId] = useState('ADR-0015');
  const [featurePrId, setFeaturePrId] = useState('PR-152');
  const [workbenchMode, setWorkbenchMode] = useState('spatial');
  const [diagramMode, setDiagramMode] = useState('dataflow');
  const [showMacTraffic, setShowMacTraffic] = useState(true);

  const isDark = theme === 'dark';

  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const toggleTheme = () => setTheme((p) => (p === 'light' ? 'dark' : 'light'));
  const toggleMotion = () => setMotionEnabled((m) => !m);
  const toggleStressMode = () => {
    setStressMode((prev) => {
      const next = !prev;
      triggerToast(
        next
          ? 'Stress-Test Mode ON :: 長文ブランチ・50k Monorepo・7ラベル検証データ'
          : 'Stress-Test Mode OFF :: 標準データセット'
      );
      return next;
    });
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        toggleTheme();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showStory = (layerId, keywords) => {
    if (activeLayer !== 'all' && activeLayer !== layerId) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return keywords.toLowerCase().includes(q);
  };

  const envValue = useMemo(
    () => ({
      theme,
      isDark,
      toggleTheme,
      motionEnabled,
      toggleMotion,
      stressMode,
      toggleStressMode,
      triggerToast,
    }),
    [theme, isDark, motionEnabled, stressMode]
  );

  const activeWorkspace = stressMode ? WORKSPACES_DATA[1] : WORKSPACES_DATA[0];
  const activePrSample = stressMode ? V2_PRS[0] : V2_PRS[1]; // PR-152 (long) vs PR-149 (Keychain)
  const activeIssueSample = stressMode ? V2_ISSUES[0] : V2_ISSUES[1]; // ISS-219 (7 labels + long path) vs ISS-204

  return (
    <UIEnvContext.Provider value={envValue}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap');

        .jb-v2-catalog,
        .jb-v2-catalog button,
        .jb-v2-catalog input,
        .jb-v2-catalog pre,
        .jb-v2-catalog svg text {
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
          font-variant-ligatures: contextual common-ligatures;
          font-feature-settings: "liga" 1, "calt" 1;
        }
        .tabular-nums-strict {
          font-variant-numeric: tabular-nums;
        }
        @keyframes flowDash {
          to { stroke-dashoffset: -22; }
        }
        .animate-flow-dash {
          animation: flowDash 1s linear infinite;
        }
        @keyframes auroraFloat {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(24px, 14px) scale(1.06); }
        }
        @keyframes auroraFloatReverse {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(-22px, -14px) scale(1.06); }
        }
        .animate-aurora-slow {
          animation: auroraFloat 14s ease-in-out infinite;
        }
        .animate-aurora-reverse {
          animation: auroraFloatReverse 16s ease-in-out infinite;
        }
        @keyframes impactHalo {
          0% { transform: scale(0.98); opacity: 0.72; }
          65% { transform: scale(1.06); opacity: 0.16; }
          100% { transform: scale(1.1); opacity: 0; }
        }
        .animate-impact-halo {
          animation: impactHalo 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        @keyframes popIn {
          from { opacity: 0; transform: translateY(6px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-pop-in {
          animation: popIn 0.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .spring-lift {
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                      border-color 0.2s ease,
                      background-color 0.3s ease;
        }
        .spring-lift:hover {
          transform: translateY(-2px);
        }
      `}</style>

      <div
        className={`jb-v2-catalog h-screen w-screen flex flex-col overflow-hidden antialiased transition-colors duration-300 ${
          isDark ? 'bg-[#030508] text-[#F0F9FC]' : 'bg-[#F5F9FB] text-[#0F172A]'
        }`}
      >
        {/* ================================================================
            CATALOG TOP CONTROL BAR (Theme + Motion + Stress-Test Mode!)
           ================================================================ */}
        <header
          className={`h-13 shrink-0 px-4 border-b backdrop-blur-xl flex items-center justify-between gap-3 z-30 transition-colors ${
            isDark ? 'bg-[#05080D]/95 border-white/[0.07]' : 'bg-white/90 border-slate-200/90'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-[12px] shadow-xs shrink-0"
              style={{
                background: 'linear-gradient(135deg, #FF7426 0%, #2B8B84 55%, #243D78 100%)',
              }}
            >
              A
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[12.5px] font-bold tracking-[-0.02em] truncate">
                  Archadia v2 :: FSD デザインカタログ
                </span>
                <span
                  className={`hidden lg:inline-flex px-2 py-0.5 rounded-full text-[9.5px] font-semibold border ${
                    isDark
                      ? 'bg-[#2B8B84]/15 border-[#2B8B84]/35 text-[#BBE9F4]'
                      : 'bg-[#BBE9F4]/35 border-[#2B8B84]/30 text-[#243D78]'
                  }`}
                >
                  Electron 34 · 8 Nodes · Steiger Ready
                </span>
              </div>
            </div>
          </div>

          {/* Search Input */}
          <div className="flex-1 max-w-sm mx-2 hidden sm:block">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="スライス・コンポーネント検索 (例: Emblem, Keychain, Slot...)"
                className={`w-full h-8 pl-8 pr-7 rounded-lg border text-[10.5px] focus:outline-none ${
                  isDark
                    ? 'bg-[#0A0F17] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
                    : 'bg-slate-100/80 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84] focus:bg-white'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Global Simulation Toggles */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleStressMode}
              title="長文ブランチ名・深いファイルパス・複数ラベルでのレイアウト崩れ耐性を一括検証"
              className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                stressMode
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500 border-amber-300/50 text-white shadow-sm'
                  : isDark
                  ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.08] text-[#8FAAB8]'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Stress-Test (長文検証): {stressMode ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={toggleMotion}
              className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                motionEnabled
                  ? isDark
                    ? 'bg-[#2B8B84]/15 border-[#2B8B84]/25 text-[#BBE9F4]'
                    : 'bg-[#BBE9F4]/35 border-[#2B8B84]/35 text-[#243D78]'
                  : isDark
                  ? 'bg-[#0D1722] border-white/[0.06] text-[#5B7785]'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{motionEnabled ? 'Motion' : 'Static'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title="Toggle Light / Obsidian Dark (⌘⇧L)"
              className={`relative h-8 w-[62px] p-1 rounded-lg border flex items-center justify-between cursor-pointer ${
                isDark ? 'bg-[#080C12] border-white/[0.08]' : 'bg-slate-100 border-slate-200/90'
              }`}
            >
              <span
                className={`absolute top-1 bottom-1 left-1 w-[26px] rounded-md transition-all duration-300 ${
                  isDark
                    ? 'translate-x-[26px] bg-[#121E2C] border border-white/[0.10]'
                    : 'translate-x-0 bg-white border border-slate-200/80'
                }`}
              />
              <span className="relative z-10 w-[26px] flex items-center justify-center">
                <Sun className={`w-3.5 h-3.5 ${!isDark ? 'text-amber-500' : 'text-[#5B7785]'}`} />
              </span>
              <span className="relative z-10 w-[26px] flex items-center justify-center">
                <Moon className={`w-3.5 h-3.5 ${isDark ? 'text-[#BBE9F4]' : 'text-slate-400'}`} />
              </span>
            </button>
          </div>
        </header>

        {/* ================================================================
            MAIN WORKBENCH: LEFT FSD SIDEBAR + RIGHT COMPONENT GALLERY
           ================================================================ */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <aside
            className={`w-64 shrink-0 border-r hidden md:flex flex-col justify-between overflow-y-auto p-3 transition-colors ${
              isDark ? 'bg-[#06090E] border-white/[0.06]' : 'bg-white/85 border-slate-200/80'
            }`}
          >
            <div className="space-y-4">
              <div>
                <div className="px-2 pb-2 text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-400">
                  FSD Layers (src/renderer)
                </div>
                <nav className="space-y-1">
                  {SIDEBAR_LAYERS.map((sec) => {
                    const Icon = sec.icon;
                    const active = activeLayer === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setActiveLayer(sec.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                          active
                            ? isDark
                              ? 'bg-gradient-to-r from-[#2B8B84]/25 to-[#243D78]/25 text-[#BBE9F4] border border-[#2B8B84]/40'
                              : 'bg-[#BBE9F4]/30 text-[#243D78] border border-[#2B8B84]/35'
                            : isDark
                            ? 'text-[#8FAAB8] hover:bg-white/[0.04] hover:text-[#F0F9FC] border border-transparent'
                            : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#2B8B84]' : 'opacity-70'}`} />
                          <span className="truncate">{sec.label}</span>
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[9.5px] tabular-nums-strict ${
                            active
                              ? isDark
                                ? 'bg-[#2B8B84]/30 text-[#BBE9F4]'
                                : 'bg-white text-[#243D78]'
                              : isDark
                              ? 'bg-white/5 text-slate-400'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {sec.count}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div
                className={`p-3 rounded-xl border space-y-2 text-[10px] ${
                  isDark ? 'bg-[#090E16] border-white/[0.06]' : 'bg-slate-50 border-slate-200/80'
                }`}
              >
                <div className="font-bold uppercase tracking-wider text-[#2B8B84] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  v2 Architecture Notes
                </div>
                <ul className={`leading-relaxed space-y-1.5 ${isDark ? 'text-[#8FAAB8]' : 'text-slate-600'}`}>
                  <li>• <strong>Emblem &amp; Wordmark</strong>: 折り紙リボン3層構造 + 文字マトリクスSVGへ刷新</li>
                  <li>• <strong>Keychain / Auth Vault</strong>: 8個目のノード（<code className="font-bold">shield</code>）を追加</li>
                  <li>• <strong>Monorepo耐性</strong>: ヘッダーの <code className="font-bold">Stress-Test</code> ボタンで50k規模リポジトリの長文折返し・省略を検証可能</li>
                </ul>
              </div>
            </div>

            <div className={`pt-3 border-t text-[10px] flex items-center justify-between ${isDark ? 'border-white/[0.06] text-[#5B7785]' : 'border-slate-200/70 text-slate-400'}`}>
              <span>Shortcut: ⌘⇧L</span>
              <span>FSD + Steiger</span>
            </div>
          </aside>

          {/* Main Scrollable Catalog Gallery */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {/* Mobile Layer Filter Pills */}
            <div className="flex md:hidden gap-1.5 overflow-x-auto pb-1">
              {SIDEBAR_LAYERS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveLayer(sec.id)}
                  className={`px-3 py-1.5 rounded-lg text-[10.5px] font-semibold shrink-0 border cursor-pointer ${
                    activeLayer === sec.id
                      ? 'bg-[#243D78] text-white border-[#2B8B84]'
                      : isDark
                      ? 'bg-[#0A0F17] text-slate-300 border-white/10'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>

            {/* ==============================================================
                0. FOUNDATIONS
               ============================================================== */}
            {showStory('foundations', 'tokens colors aurora slate obsidian emblem orange cobalt typography jetbrains mono') && (
              <CatalogSectionCard
                layer="foundations"
                sliceName="app/styles"
                title="v2 Design Tokens (Aurora Slate, Obsidian Dark & Emblem Accents)"
                fsdPath="src/renderer/app/styles/tokens.css"
                description="v2で追加された折り紙エンブレムの暖色アクセント（#FF7426 / #FF9A47）とコバルト/シアン系リボン色、Light/Obsidianサーフェス、JetBrains Mono合字タイポグラフィ。"
                apiCode={`/* src/renderer/app/styles/tokens.css */
:root {
  --arch-teal:   #2B8B84;
  --arch-navy:   #243D78;
  --arch-ice:    #BBE9F4;
  --emblem-warm: #FF7426;
  --bg-canvas:   #F5F9FB;
}
.dark {
  --bg-canvas:   #030508;
  --bg-surface:  #080C12;
}`}
              >
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                      { name: 'Aurora Teal', hex: '#2B8B84', cls: 'bg-[#2B8B84] text-white' },
                      { name: 'Deep Navy', hex: '#243D78', cls: 'bg-[#243D78] text-white' },
                      { name: 'Emblem Orange', hex: '#FF7426', cls: 'bg-gradient-to-br from-[#FF7426] to-[#FF9A47] text-white' },
                      { name: 'Ribbon Cyan', hex: '#7CE7FF', cls: 'bg-[#7CE7FF] text-slate-900' },
                      { name: 'Obsidian Canvas', hex: '#030508', cls: 'bg-[#030508] text-[#F0F9FC] border border-white/15' },
                      { name: 'PR Impact Halo', hex: 'Amber -> Rose', cls: 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white' },
                    ].map((t) => (
                      <div
                        key={t.name}
                        className={`p-2.5 rounded-xl border space-y-2 ${
                          isDark ? 'bg-[#080C12] border-white/[0.07]' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className={`h-11 rounded-lg p-2 flex items-end text-[9.5px] font-bold ${t.cls}`}>
                          {t.hex}
                        </div>
                        <div className="text-[10.5px] font-semibold truncate">{t.name}</div>
                      </div>
                    ))}
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                      isDark ? 'bg-[#080C12] border-white/[0.07]' : 'bg-white border-slate-200'
                    }`}
                  >
                    <span className="text-[13px] font-bold">
                      JetBrains Mono :: oRPC::call() -&gt; Zod.parse() =&gt; +864 -192
                    </span>
                    <span className="text-[10.5px] text-slate-400 tabular-nums-strict">
                      font-variant-numeric: tabular-nums
                    </span>
                  </div>
                </div>
              </CatalogSectionCard>
            )}

            {/* ==============================================================
                1. SHARED LAYER (`shared/ui` & `shared/lib`)
               ============================================================== */}
            {showStory('shared', 'statuspill compicon shield 8 icons open draft accepted proposed') && (
              <CatalogSectionCard
                layer="shared"
                sliceName="shared/ui"
                title="StatusPill & CompIcon (All 8 v2 Node Icons incl. `shield`)"
                fsdPath="src/renderer/shared/ui/{status-pill,comp-icon}/index.ts"
                description="ADR-0014用の `Proposed` を含むステータスピルと、v2で追加された `shield`（Keychain / Auth Vault）を含む全8種類のアーキテクチャアイコン。"
                apiCode={`export type ArchIconType =
  | 'layout' | 'cable' | 'server' | 'shield'
  | 'cpu' | 'database' | 'radio' | 'parser';

export interface StatusPillProps {
  status: 'Open' | 'Draft' | 'Accepted' | 'Proposed' | 'Up to date';
}`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div
                    className={`lg:col-span-4 p-4 rounded-xl border space-y-2.5 ${
                      isDark ? 'bg-[#080C12] border-white/[0.07]' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      StatusPill
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['Open', 'Draft', 'Accepted', 'Proposed', 'Up to date'].map((s) => (
                        <StatusPill key={s} status={s} />
                      ))}
                    </div>
                  </div>

                  <div
                    className={`lg:col-span-8 p-4 rounded-xl border space-y-2.5 ${
                      isDark ? 'bg-[#080C12] border-white/[0.07]' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      8 Architecture Node Icons (incl. v2 `shield`)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {V2_COMPONENTS.map((c) => (
                        <div key={c.id} className="flex items-center gap-2 min-w-0">
                          <span className={`p-2 rounded-xl bg-gradient-to-br ${c.iconGradient} text-white shrink-0`}>
                            <CompIcon type={c.icon} className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-[10.5px] font-bold truncate">{c.icon}</div>
                            <div className="text-[9.5px] text-slate-400 truncate">{c.type}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CatalogSectionCard>
            )}

            {showStory('shared', 'ambientmeshbackdrop infinitecanvas pan zoom trackpad') && (
              <CatalogSectionCard
                layer="shared"
                sliceName="shared/ui"
                title="InfiniteCanvas & AmbientMeshBackdrop"
                fsdPath="src/renderer/shared/ui/infinite-canvas/InfiniteCanvas.tsx"
                description="トラックパッド2本指パン、カーソル中心のホイールズーム、背景ドラッグパンを提供するドメイン非依存のフリーフォーム無限キャンバス。"
                controls={
                  <button
                    type="button"
                    onClick={() => setBackdropImpact((b) => !b)}
                    className={`px-2.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                      backdropImpact
                        ? 'bg-amber-500 text-white border-amber-400'
                        : isDark
                        ? 'bg-[#0A0F17] border-white/10 text-slate-300'
                        : 'bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    isPrImpactActive: {String(backdropImpact)}
                  </button>
                }
                apiCode={`// Pure math helpers in src/renderer/shared/lib/:
// - orthogonal-path.ts: buildOrthogonalPath(x1, y1, x2, y2, channelRatio, labelSegment, radius)
// - emblem-ascii.ts:    precomputeEmblemGrid() -> 64x29 3-layer origami ribbon distance field`}
              >
                <InfiniteCanvas
                  camera={demoCam}
                  onChangeCamera={setDemoCam}
                  isPrImpactActive={backdropImpact}
                  heightClass="h-48"
                >
                  <div className="p-6 flex items-center gap-4">
                    <div
                      className={`px-4 py-3 rounded-xl border text-[11px] font-semibold shadow-md ${
                        isDark ? 'bg-[#080C12]/95 border-[#2B8B84] text-[#BBE9F4]' : 'bg-white border-[#2B8B84] text-[#243D78]'
                      }`}
                    >
                      背景ドラッグでパン / ホイールでカーソル中心ズーム ({Math.round(demoCam.zoom * 100)}%)
                    </div>
                  </div>
                </InfiniteCanvas>
              </CatalogSectionCard>
            )}

            {showStory('shared', 'noticbanner statepanel state banner empty error keyring warning notice') && (
              <CatalogSectionCard
                layer="shared"
                sliceName="shared/ui"
                title="NoticeBanner & StatePanel (Empty / Error State Primitives)"
                fsdPath="src/renderer/shared/ui/{notice-banner,state-panel}/index.ts"
                description="非ブロッキングなバナー（キーリング不可・オフライン・警告）と、Workspace / 図 / Issue・PR 領域の空状態・エラー状態に使う共通パネル。"
                apiCode={`export interface NoticeBannerProps {
  tone?: 'info' | 'warning' | 'error' | 'neutral';
  icon?: React.ComponentType<{ className?: string }>;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}

export interface StatePanelProps {
  tone?: 'info' | 'warning' | 'error' | 'neutral';
  eyebrow?: string;
  title: string;
  description: string;
  details?: string | string[];
  actions?: React.ReactNode;
  compact?: boolean;
}`}
              >
                <div className="space-y-4">
                  <NoticeBanner
                    tone="warning"
                    icon={AlertTriangle}
                    title="OS キーリングが利用できません（safeStorage.isEncryptionAvailable() === false）"
                  >
                    PAT はこのセッションの間だけメモリに保持されます。gh CLI の認証情報の流用はこの影響を受けません。
                  </NoticeBanner>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <StatePanel
                      tone="neutral"
                      icon={Info}
                      eyebrow="StatePanel · neutral"
                      title="空状態 / 案内の例"
                      description="アイコン、見出し、説明、詳細、アクションを共通のレイアウトで表示します。"
                      details={['details: string | string[]']}
                      compact
                    />
                    <StatePanel
                      tone="error"
                      icon={AlertTriangle}
                      eyebrow="StatePanel · error"
                      title="エラー状態の例"
                      description="Workspace 単位のエラーでは部分的な図を描画せず、再読み込みなどのアクションを置きます。"
                      details={['exit code: 1']}
                      compact
                    />
                  </div>
                </div>
              </CatalogSectionCard>
            )}

            {/* ==============================================================
                2. ENTITIES LAYER (5 Core Business Domains)
               ============================================================== */}
            {showStory('entities', 'workspace recentworkspacestrip workspacedirectorytree monorepo stress') && (
              <CatalogSectionCard
                layer="entities"
                sliceName="entities/workspace"
                title="RecentWorkspaceStrip & WorkspaceDirectoryTree"
                fsdPath="src/renderer/entities/workspace/index.ts"
                description="ワークスペースのサマリーバーとディレクトリツリー。右上の『Stress-Test』をONにすると、長いリポジトリ名（enterprise-observability-monorepo）と深いパスでの省略挙動を確認できます。"
                controls={
                  <button
                    type="button"
                    onClick={toggleStressMode}
                    className="px-2.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer border-[#2B8B84]/40 text-[#2B8B84]"
                  >
                    データ切替: {activeWorkspace.name}
                  </button>
                }
                apiCode={`// src/renderer/entities/workspace/index.ts
export type { Workspace, DirectoryNode } from './model/types';
export { RecentWorkspaceStrip } from './ui/RecentWorkspaceStrip';
export { WorkspaceDirectoryTree } from './ui/WorkspaceDirectoryTree';`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-7">
                    <RecentWorkspaceStrip
                      workspace={activeWorkspace}
                      onOpen={() => triggerToast(`Opened ${activeWorkspace.org}/${activeWorkspace.name}`)}
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <WorkspaceDirectoryTree tree={activeWorkspace.tree} />
                  </div>
                </div>
              </CatalogSectionCard>
            )}

            {showStory('entities', 'arch-node archnodecard keychain auth vault shield pr impact halo') && (
              <CatalogSectionCard
                layer="entities"
                sliceName="entities/arch-node"
                title="ArchNodeCard (incl. v2 `Keychain / Auth Vault`)"
                fsdPath="src/renderer/entities/arch-node/ui/ArchNodeCard.tsx"
                description="v2で新設されたセキュリティ境界ノード『Keychain / Auth Vault』を含むアーキテクチャノードカード。PR #149選択時は +196 -28 バッジとアンバー発光ハローが点灯します。"
                auroraStage
                controls={
                  <div className="flex flex-wrap items-center gap-1.5">
                    {['default', 'selected', 'scope', 'pr-impact'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setNodeState(st)}
                        className={`px-2.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                          nodeState === st
                            ? st === 'pr-impact'
                              ? 'bg-amber-500 text-white border-amber-400'
                              : 'bg-[#2B8B84] text-white border-[#2B8B84]'
                            : isDark
                            ? 'bg-[#0A0F17] border-white/10 text-slate-300'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setNodeCompact((c) => !c)}
                      className="px-2.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer border-slate-400/30"
                    >
                      compact: {String(nodeCompact)}
                    </button>
                  </div>
                }
                apiCode={`export interface ArchNodeCardProps {
  node: ArchComponentNode;
  visualState?: 'default' | 'selected' | 'scope' | 'pr-impact';
  prDiff?: { additions: number; deletions: number };
  compact?: boolean;
}`}
              >
                <div className="flex flex-wrap items-center gap-6 py-2">
                  <ArchNodeCard
                    node={V2_COMPONENTS[3]} // Keychain / Auth Vault
                    visualState={nodeState}
                    prDiff={{ additions: 196, deletions: 28 }}
                    compact={nodeCompact}
                  />
                  <ArchNodeCard
                    node={V2_COMPONENTS[0]} // Renderer / FSD
                    visualState={nodeState === 'pr-impact' ? 'selected' : nodeState}
                    prDiff={{ additions: 148, deletions: 41 }}
                    compact={nodeCompact}
                  />
                </div>
              </CatalogSectionCard>
            )}

            {showStory('entities', 'pull-request prlistitem changedfilerow slot pattern targetnodeslot pr-152') && (
              <CatalogSectionCard
                layer="entities"
                sliceName="entities/pull-request"
                title="PrListItem & ChangedFileRow (FSD Slot Pattern + Deep Path Truncation)"
                fsdPath="src/renderer/entities/pull-request/ui/{PrListItem,ChangedFileRow}.tsx"
                description="SteigerのCross-Entityルールを守るため、変更ファイル行の遷移先ノードボタンは `targetNodeSlot` Propsで上位Widgetから注入します。Stress-Test ONでPR #152の長文タイトル・複数段落サマリー・深いASTファイルパスに切り替わります。"
                apiCode={`// FSD Best Practice: Avoid importing '@/entities/arch-node' inside '@/entities/pull-request'!
export interface ChangedFileRowProps {
  path: string;
  adds: string;
  dels: string;
  targetNodeSlot?: React.ReactNode; // Injected by widgets/ide-detail-viewer
}`}
              >
                <div className="space-y-3">
                  <PrListItem
                    pr={activePrSample}
                    actionsSlot={
                      <button
                        type="button"
                        onClick={() => triggerToast(`PR #${activePrSample.number} impact overlay active`)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[11px] font-semibold cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5 text-[#BBE9F4]" />
                        Highlight on Map -&gt;
                      </button>
                    }
                  />
                  <div
                    className={`rounded-xl border divide-y overflow-hidden ${
                      isDark ? 'bg-[#090D14] border-white/[0.07] divide-white/[0.05]' : 'bg-white border-slate-200 divide-slate-100'
                    }`}
                  >
                    {activePrSample.changedFiles.map((f) => {
                      const comp = V2_COMPONENTS.find((c) => c.id === f.componentId);
                      return (
                        <ChangedFileRow
                          key={f.path}
                          path={f.path}
                          adds={f.adds}
                          dels={f.dels}
                          targetNodeSlot={
                            <button
                              type="button"
                              onClick={() => triggerToast(`Select Node -> ${comp?.label}`)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                                isDark
                                  ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                                  : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                              }`}
                            >
                              {comp?.label}
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              </CatalogSectionCard>
            )}

            {showStory('entities', 'unmapped file unmappedfilesgroup pr detail inspector owns glob') && (
              <CatalogSectionCard
                layer="entities"
                sliceName="entities/pull-request"
                title="Unmapped File Group (PR Detail & Inspector)"
                fsdPath="src/renderer/entities/pull-request/ui/UnmappedFilesGroup.tsx"
                description="PR の変更ファイルのうち、どの Component の owns グロブにも一致しないファイルを『Unmapped』グループとして PR 詳細と Inspector に表示します（ADR-0006）。"
                apiCode={`export interface UnmappedFilesGroupProps {
  files: Array<{ path: string; adds: string; dels: string }>;
  variant?: 'detail' | 'inspector';
}`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-8">
                    <UnmappedFilesGroup
                      files={V2_PRS[0].unmappedFiles || []}
                      variant="detail"
                    />
                  </div>
                  <div
                    className={`lg:col-span-4 p-3.5 rounded-xl border ${
                      isDark ? 'bg-[#080C12] border-white/[0.07]' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-2">
                      Inspector · Unmapped
                    </div>
                    <UnmappedFilesGroup
                      files={V2_PRS[0].unmappedFiles || []}
                      variant="inspector"
                    />
                  </div>
                </div>
              </CatalogSectionCard>
            )}

            {showStory('entities', 'pr adr link route routes body reference component link impact pr->adr') && (
              <CatalogSectionCard
                layer="entities"
                sliceName="entities/pull-request"
                title="PrAdrLinkRoutes (PR → ADR Link Route Display)"
                fsdPath="src/renderer/entities/pull-request/ui/PrAdrLinkRoutes.tsx"
                description="PR → ADR のリンクが、Impacted Component 経由か PR 本文での参照かを区別して表示します。両方に当てはまる場合は両方のバッジを出します（ADR-0006）。"
                apiCode={`export interface PrAdrLink {
  adrId: string;
  title: string;
  routes: Array<
    | { via: 'component'; components: string[] }
    | { via: 'body'; reference: string }
  >;
}`}
              >
                <PrAdrLinkRoutes
                  links={V2_PR_ADR_LINKS}
                  onOpen={(adrId) => triggerToast(`Open ${adrId}`)}
                />
              </CatalogSectionCard>
            )}

            {showStory('entities', 'adr sequencediagramsvg adr-0015 adr-0014 mermaid 7 steps') && (
              <CatalogSectionCard
                layer="entities"
                sliceName="entities/adr"
                title="AdrDecisionCards & SequenceDiagramSVG (7-Step ADR-0015 / Proposed ADR-0014)"
                fsdPath="src/renderer/entities/adr/ui/{AdrDecisionCards,SequenceDiagramSVG}.tsx"
                description="v2のUnicode文字幅計算（visualWidth）に対応したシーケンス図。7ステップのインクリメンタルASTパイプライン（ADR-0015）とKeychain認証（ADR-0014 / Proposed）を切り替えて確認できます。"
                controls={
                  <div className="flex items-center gap-1.5">
                    {['ADR-0015', 'ADR-0014'].map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveAdrId(id)}
                        className={`px-2.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                          activeAdrId === id
                            ? 'bg-[#2B8B84] text-white border-[#2B8B84]'
                            : isDark
                            ? 'bg-[#0A0F17] border-white/10 text-slate-300'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        {id} ({V2_ADRS[id].sequenceSteps.length} steps)
                      </button>
                    ))}
                  </div>
                }
              >
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                  <div className="xl:col-span-6">
                    <AdrDecisionCards adr={V2_ADRS[activeAdrId]} />
                  </div>
                  <div
                    className={`xl:col-span-6 p-4 rounded-xl border ${
                      isDark ? 'bg-[#080C12] border-white/[0.07]' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Sequence Diagram (Mermaid AST · ホバーでステップフォーカス)
                    </div>
                    <SequenceDiagramSVG
                      actors={V2_ADRS[activeAdrId].sequenceActors}
                      steps={V2_ADRS[activeAdrId].sequenceSteps}
                    />
                  </div>
                </div>
              </CatalogSectionCard>
            )}

            {showStory('entities', 'adr component links unknown id warning frontmatter components adr-0011') && (
              <CatalogSectionCard
                layer="entities"
                sliceName="entities/adr"
                title="AdrComponentLinks & Unknown Component Id Warning"
                fsdPath="src/renderer/entities/adr/ui/AdrComponentLinks.tsx"
                description="frontmatter の components: から Component Link を表示し、AEL Spec に存在しない component id はリンクを作らず警告を出します。AEL Spec が無い Workspace では表示だけ行いリンクしません（ADR-0005）。"
                apiCode={`export interface AdrComponentLinksProps {
  declaredIds: string[];       // ADR frontmatter components:
  knownComponents: ArchComponentNode[];
  hasAel?: boolean;            // false -> plain text only, no links or warnings
}`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                  <div className="space-y-2">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      With AEL Spec · includes unknown id
                    </div>
                    <AdrComponentLinks
                      adrId="ADR-0011"
                      declaredIds={['github-sync', 'utility-process', 'ael-adr-parser', 'event_bus']}
                      knownComponents={V2_COMPONENTS}
                      hasAel
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Without AEL Spec · display only
                    </div>
                    <AdrComponentLinks
                      adrId="ADR-0011"
                      declaredIds={['github-sync', 'utility-process']}
                      knownComponents={V2_COMPONENTS}
                      hasAel={false}
                    />
                  </div>
                </div>
              </CatalogSectionCard>
            )}

            {showStory('entities', 'issue issuecard iss-219 labels wrapping break-words') && (
              <CatalogSectionCard
                layer="entities"
                sliceName="entities/issue"
                title="IssueCard (Multi-Label Wrapping & Long Unbroken Path Resilience)"
                fsdPath="src/renderer/entities/issue/ui/IssueCard.tsx"
                description="Stress-Test ON時は7個のラベル折り返しと `break-words` による長大なWorkerファイルパスの横スクロール防止（ISS-219 / ISS-211対策）を検証できます。"
              >
                <IssueCard
                  issue={activeIssueSample}
                  actionsSlot={
                    <button
                      type="button"
                      onClick={() => triggerToast(`Open Issue #${activeIssueSample.number} on GitHub`)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10.5px] font-semibold cursor-pointer shrink-0 ${
                        isDark ? 'bg-[#161E31] border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      GitHub
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </button>
                  }
                />
              </CatalogSectionCard>
            )}

            {/* ==============================================================
                3. FEATURES LAYER
               ============================================================== */}
            {showStory('features', 'pr-impact-overlay switch-workbench-mode primpactdropdown slidingpillswitch') && (
              <CatalogSectionCard
                layer="features"
                sliceName="features/pr-impact-overlay · switch-workbench-mode"
                title="PrImpactDropdown & Workbench / Diagram Mode Switchers"
                fsdPath="src/renderer/features/{pr-impact-overlay,switch-workbench-mode}/index.ts"
                description="v2の `Impact: None (Baseline)` や長文PR #152 / Keychain PR #149を選択するオーバーレイスイッチャーと、Spatial ⇄ Split-Pane IDE / Architecture ⇄ Data Flow 切替フィーチャー。"
                apiCode={`// Zustand Store in src/renderer/features/pr-impact-overlay/model/store.ts
interface PrImpactOverlayStore {
  activePrOverlayId: string | null;
  setActivePrOverlayId: (prId: string | null) => void;
}`}
              >
                <div className="flex flex-wrap items-center gap-4">
                  <PrImpactDropdown activePrId={featurePrId} onChangePr={setFeaturePrId} />
                  <SlidingPillSwitch
                    value={workbenchMode}
                    onChange={setWorkbenchMode}
                    options={[
                      { value: 'spatial', label: 'Spatial Canvas', icon: Compass },
                      { value: 'ide', label: 'Split-Pane IDE', icon: Columns2 },
                    ]}
                  />
                  <SlidingPillSwitch
                    variant="brand"
                    value={diagramMode}
                    onChange={setDiagramMode}
                    options={[
                      { value: 'architecture', label: 'Architecture' },
                      { value: 'dataflow', label: 'Data Flow' },
                    ]}
                    widthClass="w-[236px]"
                  />
                </div>
              </CatalogSectionCard>
            )}

            {showStory('features', 'select-workspace workspacepicker filter directory preview') && (
              <CatalogSectionCard
                layer="features"
                sliceName="features/select-workspace"
                title="WorkspacePicker (Filter + Directory Tree Split Modal Content)"
                fsdPath="src/renderer/features/select-workspace/ui/WorkspacePickerModal.tsx"
                description="⌘O で起動するワークスペース選択フィーチャー。v2で強化された長文ブランチバッジ（max-w-[160px] truncate）とディレクトリプレビューの2カラム構成。"
              >
                <WorkspacePickerInline />
              </CatalogSectionCard>
            )}

            {showStory('features', 'register-workspace local git clone parcel watcher') && (
              <CatalogSectionCard
                layer="features"
                sliceName="features/register-workspace"
                title="RegisterRepoCard (Local Git Clone Registration)"
                fsdPath="src/renderer/features/register-workspace/ui/RegisterRepoModal.tsx"
                description="ローカルクローンをSQLiteに登録し、UtilityProcess内の @parcel/watcher 監視を開始するフォーム。"
              >
                <RegisterRepoCard />
              </CatalogSectionCard>
            )}

            {showStory('features', 'github auth authentication pat gh cli keyring banner safeStorage login') && (
              <CatalogSectionCard
                layer="features"
                sliceName="features/github-auth"
                title="GitHub Authentication Screen (gh CLI & PAT, Keyring Unavailable Banner)"
                fsdPath="src/renderer/features/github-auth/ui/GitHubAuthScreen.tsx"
                description="状態の表示（PAT / gh CLI / 未認証）、PAT の登録・削除、gh CLI の検出結果（検出済み・未ログイン・未検出）、キーリングが使えないときの非ブロッキングバナーを一画面にまとめます（ADR-0004）。上部の Preview state で各状態を切り替えられます。"
                apiCode={`type AuthScenario = 'pat' | 'gh' | 'keyring' | 'unauth' | 'missing';

interface AuthStatus {
  activeMethod: 'pat' | 'gh-cli' | 'none';
  pat: { registered: boolean; masked?: string; sessionOnly?: boolean };
  gh: { installed: boolean; loggedIn: boolean; path?: string; account?: string };
  keyringAvailable: boolean;
}`}
              >
                <GitHubAuthPanel />
              </CatalogSectionCard>
            )}

            {showStory('features', 'adr directory settings override docs/adr detection order local db') && (
              <CatalogSectionCard
                layer="features"
                sliceName="features/configure-adr-directory"
                title="ADR Directory Override Setting"
                fsdPath="src/renderer/features/configure-adr-directory/ui/AdrDirectorySettings.tsx"
                description="ADR ディレクトリの自動検出順（docs/adr → docs/adrs → docs/decisions → docs/architecture/decisions → adr）と、Workspace ごとの上書き設定。設定はローカル DB に保存し、リポジトリには書き込みません（ADR-0002 / ADR-0005）。"
                apiCode={`interface AdrDirectorySetting {
  workspaceId: string;
  detectedDir: string;        // first existing candidate
  overrideDir: string | null; // stored in local SQLite
  effectiveDir: string;       // overrideDir ?? detectedDir
}`}
              >
                <AdrDirectorySettingsCard workspace={WORKSPACES_DATA[0]} />
              </CatalogSectionCard>
            )}

            {showStory('features', 'empty error states missing ael unsupported validation offline unauthenticated flow origin') && (
              <CatalogSectionCard
                layer="features"
                sliceName="features/workspace-states"
                title="Empty & Error States (.ael/ Missing, Unsupported AEL, Validation Failure, Unauthenticated, Offline, No Flow, Non-GitHub Origin)"
                fsdPath="src/renderer/features/workspace-states/ui/WorkspaceStatesGallery.tsx"
                description="Workspace の AEL エラー状態（.ael/ が無い・バージョンがサポート外・検証失敗）、Issue/PR 領域の未認証・オフライン・GitHub 以外の origin、Data Flow モードの Flow が無いときの空状態をすべて表示します。"
                apiCode={`type WorkspaceAelState =
  | { kind: 'ok' }
  | { kind: 'missing' }
  | { kind: 'unsupported-version'; required: string; bundled: string }
  | { kind: 'validation-failed'; exitCode: number; message: string };

type PrAreaState =
  | { kind: 'ok' }
  | { kind: 'unauthenticated' }
  | { kind: 'offline'; lastSyncedAt: string }
  | { kind: 'non-github-origin'; origin: string };`}
              >
                <WorkspaceStatesGallery />
              </CatalogSectionCard>
            )}

            {/* ==============================================================
                4. WIDGETS LAYER
               ============================================================== */}
            {showStory('widgets', 'home-hero emblemasciiart folded ribbon origami archadiaasciilogo matrix sheen') && (
              <CatalogSectionCard
                layer="widgets"
                sliceName="widgets/home-hero"
                title="v2 Home Hero :: Folded-Ribbon 'A' Emblem ASCII + Terminal Matrix Wordmark"
                fsdPath="src/renderer/widgets/home-hero/index.ts"
                description="v2最大のビジュアル刷新ポイント: 3層折り紙リボンの距離場・オクルージョン陰影・斜めグロススイープ＆マウススポットライトを描画する `EmblemAsciiArt` と、`@ # % * + =` 文字マトリクス上に光沢アニメーションを走らせる `ArchadiaAsciiLogo`。"
                auroraStage
                apiCode={`// src/renderer/widgets/home-hero/index.ts
export { EmblemAsciiArt } from './ui/EmblemAsciiArt';       // 64x29 3-layer folded 'A' ribbon
export { ArchadiaAsciiLogo } from './ui/ArchadiaAsciiLogo'; // @ # % * + = glyph matrix + SVG sheen
export { FloatingHomeTopBar } from './ui/FloatingHomeTopBar';`}
              >
                <div className="max-w-2xl mx-auto space-y-5">
                  <div className="flex justify-end">
                    <FloatingHomeTopBar />
                  </div>
                  <EmblemAsciiArt />
                  <div className="flex justify-center py-1">
                    <ArchadiaAsciiLogo />
                  </div>
                </div>
              </CatalogSectionCard>
            )}

            {showStory('widgets', 'workspace-header cockpit topbar electron drag max-w-280') && (
              <CatalogSectionCard
                layer="widgets"
                sliceName="widgets/workspace-header"
                title="WorkspaceHeader (Electron macOS Safe Area & Long-Branch Guard)"
                fsdPath="src/renderer/widgets/workspace-header/ui/WorkspaceHeader.tsx"
                description="v2でワークスペース/ブランチ表示ピルに `max-w-[280px] truncate` が適用され、Stress-Test ON時の超長文ブランチ名でも中央のモード切替ピルが押し出されません。"
                controls={
                  <button
                    type="button"
                    onClick={() => setShowMacTraffic((s) => !s)}
                    className="px-2.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer border-[#2B8B84]/40 text-[#2B8B84]"
                  >
                    macOS Traffic Lights: {showMacTraffic ? 'ON' : 'OFF'}
                  </button>
                }
              >
                <WorkspaceHeaderPreview showMacTraffic={showMacTraffic} />
              </CatalogSectionCard>
            )}

            {showStory('widgets', 'architecture-canvas spatial draggable nodes orthogonal edges keychain') && (
              <CatalogSectionCard
                layer="widgets"
                sliceName="widgets/architecture-canvas"
                title="ArchitectureCanvas (Interactive Draggable Graph + Keychain Auth Flow)"
                fsdPath="src/renderer/widgets/architecture-canvas/ui/ArchitectureCanvas.tsx"
                description="`InfiniteCanvas`（shared）+ `ArchNodeCard`（entities）+ `PrImpactDropdown`（features）を統合した空間キャンバスWidget。各ノードカードをドラッグして動かすと直交SVGエッジと発光シグナルパケットがリアルタイム追従します！"
              >
                <MiniArchitectureCanvasWidget />
              </CatalogSectionCard>
            )}

            {showStory('widgets', 'node-inspector ide-explorer split ratio 0/100 30/70 50/50 70/30') && (
              <CatalogSectionCard
                layer="widgets"
                sliceName="widgets/node-inspector · widgets/ide-explorer"
                title="NodeInspector (`Keychain / Auth Vault`) & Split-Pane IDE Explorer"
                fsdPath="src/renderer/widgets/{node-inspector,ide-explorer}/index.ts"
                description="Spatialモード右側のインスペクタ（Keychainの.ael/不変条件とPR #149変更ファイルを表示）と、Split-Pane IDE左側の8ノードツリー＋分割比率プリセットバー（0/100〜70/30）。"
              >
                <InspectorAndIdeExplorerPreview />
              </CatalogSectionCard>
            )}
          </main>
        </div>

        {/* Global Toast Notification */}
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl border text-[11px] shadow-2xl flex items-center gap-2 animate-pop-in ${
              isDark
                ? 'bg-[#0A0F17] border-[#BBE9F4]/25 text-[#F0F9FC]'
                : 'bg-[#080C12] border-[#BBE9F4]/20 text-[#F0F9FC]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#BBE9F4] shrink-0" />
            <span>{toast}</span>
          </div>
        )}
      </div>
    </UIEnvContext.Provider>
  );
}