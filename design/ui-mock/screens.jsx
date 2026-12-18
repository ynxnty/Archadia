import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  ChevronUp,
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
  Gem,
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
  Maximize2,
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
  Terminal,
  Save,
} from 'lucide-react';

// ============================================================================
// Realistic Workspace, Architecture, PR, ADR & Issue Data (incl. Stress-Test Data)
// ============================================================================

const INITIAL_WORKSPACES = [
  {
    id: 'archadia',
    org: 'acme',
    name: 'archadia',
    branch: 'main',
    localPath: '~/dev/acme/archadia',
    lastOpened: '2m ago',
    openPrs: 6,
    adrsCount: 7,
    aelStatus: 'valid',
    aelViolations: 0,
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
          { name: '0011-utility-process-watcher.md', type: 'file', kind: 'adr' },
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
    aelStatus: 'valid',
    aelViolations: 0,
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
    aelStatus: 'valid',
    aelViolations: 0,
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
      {
        name: 'docs/adr',
        type: 'dir',
        badge: '9 ADRs',
        children: [
          { name: '0009-double-entry-immutability.md', type: 'file', kind: 'adr' },
          { name: '0008-transactional-outbox.md', type: 'file', kind: 'adr' },
        ],
      },
    ],
  },
];

const INITIAL_COMPONENTS = [
  {
    id: 'renderer-fsd',
    label: 'Renderer / FSD',
    type: 'FRONTEND',
    layer: 'Presentation',
    icon: 'layout',
    iconGradient: 'from-[#2B8B84] to-[#243D78]',
    pathGlob: 'src/renderer/{pages,widgets,features,entities,shared}/**',
    tech: 'React · TanStack · Zustand',
    x: 50,
    y: 270,
    description:
      'Sandboxed Feature-Sliced Design frontend rendering the freeform Spatial Canvas, Split-Pane IDE workbench, virtualized entity lists, and TanStack Query caches.',
    aelInvariants: [
      'forbid import from src/main/** and src/worker/**',
      'enforce strict FSD unidirectional slice imports (Steiger)',
      'require oRPC client for all cross-process calls',
      'keep pure UI state in Zustand; never duplicate IPC query caches',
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
    x: 455,
    y: 270,
    description:
      'Zero-port typed RPC router over Electron MessagePort enforcing Zod runtime validation, structured error envelopes, and streaming invalidation signals.',
    aelInvariants: [
      'validate all procedure inputs and outputs with Zod schemas',
      'forbid binding local TCP/HTTP ports on host machine',
      'strip sensitive OS paths from renderer-facing error payloads',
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
    x: 865,
    y: 80,
    description:
      'Manages native BrowserWindow lifecycle, content-security policies, MessagePort brokering, and GitHub Releases version check notifications.',
    aelInvariants: [
      'enforce sandbox: true & contextIsolation: true on all WebContents',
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
    x: 865,
    y: 270,
    description:
      'Encrypts fine-grained Personal Access Tokens with Electron safeStorage (macOS Keychain, Linux Secret Service / KWallet, Windows DPAPI) and reuses local gh CLI credentials on demand without storing them.',
    aelInvariants: [
      'never persist plaintext tokens in SQLite or JSON config files',
      'never expose raw PAT strings across MessagePort to Renderer',
      'reuse gh CLI tokens on demand via gh auth token; never copy or store them',
      'enforce read-only GitHub scopes (Metadata, Contents, Issues, Pull requests: Read-only)',
      'fall back to an in-memory PAT session when OS keyring is unavailable',
      'zero telemetry or external transmission of repository metadata',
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
    x: 865,
    y: 460,
    description:
      'Dedicated Node.js UtilityProcess isolating Git diff traversal, filesystem indexing, and parser worker pools so the UI stays locked at 60fps even on 50k-file monorepos.',
    aelInvariants: [
      'execute exclusively inside Electron UtilityProcess isolate',
      'zero synchronous fs.* calls on Main thread',
      'cap memory footprint with streaming line-by-line diff readers',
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
    x: 1300,
    y: 80,
    description:
      'Local-first relational database caching workspaces, Pull Requests, Issues, ADR full-text indexes, and component path mappings with bundled SQL migrations.',
    aelInvariants: [
      'auto-run bundled Drizzle migrate() on boot (<15ms)',
      'enable WAL journal mode for concurrent read/write throughput',
      'all queries strictly typed via Drizzle schema definitions',
    ],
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
    x: 1300,
    y: 270,
    description:
      'Combines conditional ETag GitHub REST synchronization with native @parcel/watcher filesystem observation for .ael/, docs/adr/, and .git/HEAD branch switches.',
    aelInvariants: [
      'coalesce rapid FS bursts over a 150ms debounce window',
      'respect GitHub secondary rate-limits with ETag 304 caching',
    ],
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
    x: 1300,
    y: 460,
    description:
      'Deterministically parses .ael/ boundary specifications, Archify-compatible JSON graphs, and ADR Markdown Mermaid blocks to map PR diffs to architecture nodes.',
    aelInvariants: [
      '100% deterministic static parsing (zero LLM inference calls)',
      'sub-15ms picomatch glob-to-node resolution across 1,000+ changed files',
    ],
    relatedAdrs: ['ADR-0015', 'ADR-0009', 'ADR-0011'],
  },
];

const EDGES = [
  {
    id: 'e-ui-rpc',
    from: 'renderer-fsd',
    to: 'orpc-bridge',
    label: 'oRPC::call',
    protocol: 'MessagePort',
    srcPortOffset: 0,
    dstPortOffset: 0,
    channelRatio: 0.5,
    labelSegment: 'mid',
  },
  {
    id: 'e-rpc-main',
    from: 'orpc-bridge',
    to: 'main-process',
    label: 'route()',
    protocol: 'IPC',
    srcPortOffset: -22,
    dstPortOffset: 0,
    channelRatio: 0.34,
    labelSegment: 'end',
  },
  {
    id: 'e-rpc-vault',
    from: 'orpc-bridge',
    to: 'keychain-vault',
    label: 'authStatus()',
    protocol: 'Zod::Auth',
    srcPortOffset: 0,
    dstPortOffset: 0,
    channelRatio: 0.5,
    labelSegment: 'mid',
  },
  {
    id: 'e-rpc-util',
    from: 'orpc-bridge',
    to: 'utility-process',
    label: 'dispatch()',
    protocol: 'Port',
    srcPortOffset: 22,
    dstPortOffset: 0,
    channelRatio: 0.34,
    labelSegment: 'end',
  },
  {
    id: 'e-main-db',
    from: 'main-process',
    to: 'sqlite-drizzle',
    label: 'db.select()',
    protocol: 'Drizzle',
    srcPortOffset: -14,
    dstPortOffset: 0,
    channelRatio: 0.36,
    labelSegment: 'end',
  },
  {
    id: 'e-vault-gh',
    from: 'keychain-vault',
    to: 'github-sync',
    label: 'withToken()',
    protocol: 'Keychain',
    srcPortOffset: 0,
    dstPortOffset: 0,
    channelRatio: 0.5,
    labelSegment: 'mid',
  },
  {
    id: 'e-util-gh',
    from: 'utility-process',
    to: 'github-sync',
    label: 'fs::batch',
    protocol: 'Watcher',
    srcPortOffset: -20,
    dstPortOffset: 24,
    channelRatio: 0.28,
    labelSegment: 'end',
  },
  {
    id: 'e-util-parser',
    from: 'utility-process',
    to: 'ael-adr-parser',
    label: 'parseAel()',
    protocol: 'AST',
    srcPortOffset: 16,
    dstPortOffset: 0,
    channelRatio: 0.36,
    labelSegment: 'end',
  },
];

const PULL_REQUESTS = [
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
2. Streams batch invalidation diffs over a dedicated MessagePort directly into SQLite WAL transactions before notifying TanStack Query on the Renderer.
3. Adds deterministic fallback resolution when multiple overlapping glob patterns match a deeply nested FSD slice path.`,
    impactedNodes: {
      'renderer-fsd': { additions: 148, deletions: 41, filesCount: 3 },
      'orpc-bridge': { additions: 112, deletions: 24, filesCount: 2 },
      'utility-process': { additions: 214, deletions: 52, filesCount: 3 },
      'ael-adr-parser': { additions: 268, deletions: 49, filesCount: 4 },
      'sqlite-drizzle': { additions: 122, deletions: 26, filesCount: 2 },
    },
    impactedEdges: ['e-ui-rpc', 'e-rpc-util', 'e-util-parser', 'e-main-db'],
    changedFiles: [
      { path: 'src/worker/parser/ast/visitors/incremental-boundary-glob-resolver.ts', componentId: 'ael-adr-parser', adds: '+118', dels: '-19' },
      { path: 'src/worker/parser/ast/visitors/mermaid-sequence-block-extractor.ts', componentId: 'ael-adr-parser', adds: '+74', dels: '-14' },
      { path: 'src/worker/parser/archify-compat/normalize-orthogonal-ports.ts', componentId: 'ael-adr-parser', adds: '+46', dels: '-11' },
      { path: 'src/worker/parser/ast/visitors/__tests__/monorepo-50k-fixture.test.ts', componentId: 'ael-adr-parser', adds: '+30', dels: '-5' },
      { path: 'src/worker/runtime/pool/zero-copy-transferable-batch-queue.ts', componentId: 'utility-process', adds: '+112', dels: '-28' },
      { path: 'src/worker/runtime/git/tree-sha-subtree-cache.ts', componentId: 'utility-process', adds: '+68', dels: '-16' },
      { path: 'src/worker/runtime/lifecycle/graceful-workspace-switch.ts', componentId: 'utility-process', adds: '+34', dels: '-8' },
      { path: 'src/main/rpc/procedures/architecture-graph-stream.router.ts', componentId: 'orpc-bridge', adds: '+78', dels: '-15' },
      { path: 'src/main/rpc/schemas/incremental-graph-delta.schema.ts', componentId: 'orpc-bridge', adds: '+34', dels: '-9' },
      { path: 'src/main/db/migrations/0007_add_subtree_sha_and_adr_fts5_index.sql', componentId: 'sqlite-drizzle', adds: '+64', dels: '-0' },
      { path: 'src/main/db/repositories/upsert-graph-snapshot-wal.ts', componentId: 'sqlite-drizzle', adds: '+58', dels: '-26' },
      { path: 'src/renderer/widgets/spatial-canvas/model/useIncrementalGraphSync.ts', componentId: 'renderer-fsd', adds: '+72', dels: '-18' },
      { path: 'src/renderer/features/pr-impact-overlay/ui/ImpactedEdgeParticles.tsx', componentId: 'renderer-fsd', adds: '+44', dels: '-15' },
      { path: 'src/renderer/entities/architecture-node/model/selector.ts', componentId: 'renderer-fsd', adds: '+32', dels: '-8' },
    ],
    unmappedFiles: [
      { path: 'docs/runbook/incremental-indexing-troubleshooting.md', adds: '+18', dels: '-2' },
      { path: 'scripts/benchmarks/parse-ael-50k.sh', adds: '+42', dels: '-0' },
    ],
    relatedAdrs: ['ADR-0015', 'ADR-0012', 'ADR-0009', 'ADR-0008'],
    relatedAdrLinks: [
      {
        adrId: 'ADR-0015',
        routes: [
          {
            via: 'component',
            components: ['renderer-fsd', 'orpc-bridge', 'utility-process', 'ael-adr-parser', 'sqlite-drizzle'],
          },
        ],
      },
      {
        adrId: 'ADR-0012',
        routes: [
          { via: 'component', components: ['renderer-fsd', 'orpc-bridge', 'sqlite-drizzle'] },
          { via: 'body', reference: 'ADR-0012' },
        ],
      },
      {
        adrId: 'ADR-0009',
        routes: [{ via: 'component', components: ['renderer-fsd', 'utility-process', 'ael-adr-parser'] }],
      },
      {
        adrId: 'ADR-0008',
        routes: [{ via: 'body', reference: 'docs/adr/0008-read-only-github-api.md' }],
      },
    ],
    relatedIssues: ['ISS-219', 'ISS-198'],
    githubUrl: 'https://github.com/acme/archadia/pull/152',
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
- Fine-grained Personal Access Token registration with read-only scope guidance (Metadata, Contents, Issues, Pull requests).
- Automatic detection and on-demand reuse of local gh CLI credentials via \`gh auth token --hostname github.com\` without storing the token.
- Non-blocking banner and in-memory PAT fallback when safeStorage / OS keyring is unavailable (Linux Secret Service / KWallet).

Priority is PAT -> gh CLI -> unauthenticated. OAuth Device Flow is intentionally out of scope for v1.`,
    impactedNodes: {
      'keychain-vault': { additions: 196, deletions: 28, filesCount: 4 },
      'github-sync': { additions: 94, deletions: 22, filesCount: 2 },
      'main-process': { additions: 34, deletions: 8, filesCount: 1 },
      'orpc-bridge': { additions: 24, deletions: 6, filesCount: 1 },
    },
    impactedEdges: ['e-rpc-vault', 'e-vault-gh', 'e-rpc-main'],
    changedFiles: [
      { path: 'src/main/security/keychain/safe-storage-encrypted-vault.ts', componentId: 'keychain-vault', adds: '+88', dels: '-12' },
      { path: 'src/main/security/pat/pat-input-validator.ts', componentId: 'keychain-vault', adds: '+62', dels: '-8' },
      { path: 'src/main/security/gh-cli/detect-local-hosts-yml.ts', componentId: 'keychain-vault', adds: '+32', dels: '-6' },
      { path: 'src/main/security/keychain/linux-kwallet-secret-service-guard.ts', componentId: 'keychain-vault', adds: '+14', dels: '-2' },
      { path: 'src/main/github/client/etag-conditional-rest-fetcher.ts', componentId: 'github-sync', adds: '+64', dels: '-15' },
      { path: 'src/main/github/client/rate-limit-circuit-breaker.ts', componentId: 'github-sync', adds: '+30', dels: '-7' },
      { path: 'src/main/app/security/csp-and-navigation-guard.ts', componentId: 'main-process', adds: '+34', dels: '-8' },
      { path: 'src/main/rpc/schemas/auth-session-status.schema.ts', componentId: 'orpc-bridge', adds: '+24', dels: '-6' },
    ],
    relatedAdrs: ['ADR-0014', 'ADR-0013'],
    relatedIssues: ['ISS-215'],
    githubUrl: 'https://github.com/acme/archadia/pull/149',
  },
  {
    id: 'PR-147',
    number: 147,
    title: 'Conditional ETag caching & SQLite FTS5 full-text search index for offline PR/ADR browsing',
    status: 'Draft',
    author: 'r.takahashi',
    branch: 'feat/sqlite-fts5-etag-offline-cache',
    updatedAt: '1h ago',
    additions: 276,
    deletions: 53,
    summary:
      'Adds HTTP If-None-Match ETag persistence to GitHub Sync so polling unmodified PR/Issue lists consumes zero GitHub API quota, and indexes ADR Markdown bodies into SQLite FTS5 for instant Cmd+K search offline.',
    impactedNodes: {
      'sqlite-drizzle': { additions: 158, deletions: 29, filesCount: 3 },
      'github-sync': { additions: 86, deletions: 18, filesCount: 2 },
      'renderer-fsd': { additions: 32, deletions: 6, filesCount: 1 },
    },
    impactedEdges: ['e-main-db', 'e-util-gh'],
    changedFiles: [
      { path: 'src/main/db/schema/github-etag-cache.table.ts', componentId: 'sqlite-drizzle', adds: '+56', dels: '-8' },
      { path: 'src/main/db/queries/search-adrs-and-prs-fts5.ts', componentId: 'sqlite-drizzle', adds: '+72', dels: '-15' },
      { path: 'src/main/db/migrations/0006_fts5_virtual_tables.sql', componentId: 'sqlite-drizzle', adds: '+30', dels: '-6' },
      { path: 'src/main/github/sync/background-reconciler.ts', componentId: 'github-sync', adds: '+86', dels: '-18' },
      { path: 'src/renderer/features/command-palette/ui/CommandPaletteModal.tsx', componentId: 'renderer-fsd', adds: '+32', dels: '-6' },
    ],
    relatedAdrs: ['ADR-0013', 'ADR-0004'],
    relatedIssues: ['ISS-211'],
    githubUrl: 'https://github.com/acme/archadia/pull/147',
  },
  {
    id: 'PR-145',
    number: 145,
    title: 'Watcher Debounce',
    status: 'Open',
    author: 'm.chen',
    branch: 'perf/watcher-debounce',
    updatedAt: '2h ago',
    additions: 96,
    deletions: 21,
    summary:
      'Batches rapid @parcel/watcher filesystem bursts during git checkout or rebase into a 150ms debounce window before dispatching incremental parse jobs to UtilityProcess.',
    impactedNodes: {
      'github-sync': { additions: 54, deletions: 13, filesCount: 2 },
      'utility-process': { additions: 24, deletions: 5, filesCount: 1 },
      'ael-adr-parser': { additions: 18, deletions: 3, filesCount: 1 },
    },
    impactedEdges: ['e-util-gh', 'e-util-parser'],
    changedFiles: [
      { path: 'src/main/watcher/debounce-queue.ts', componentId: 'github-sync', adds: '+38', dels: '-8' },
      { path: 'src/main/watcher/parcel-adapter.ts', componentId: 'github-sync', adds: '+16', dels: '-5' },
      { path: 'src/worker/runtime/batch-runner.ts', componentId: 'utility-process', adds: '+24', dels: '-5' },
      { path: 'src/worker/parser/incremental.ts', componentId: 'ael-adr-parser', adds: '+18', dels: '-3' },
    ],
    relatedAdrs: ['ADR-0011'],
    relatedIssues: ['ISS-198'],
    githubUrl: 'https://github.com/acme/archadia/pull/145',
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
      'Replaces manual ipcMain/preload channels with typed oRPC procedures over Electron MessagePort and enforces Zod runtime validation across Renderer -> Main -> SQLite boundaries.',
    impactedNodes: {
      'renderer-fsd': { additions: 34, deletions: 12, filesCount: 2 },
      'orpc-bridge': { additions: 84, deletions: 19, filesCount: 3 },
      'sqlite-drizzle': { additions: 24, deletions: 4, filesCount: 1 },
    },
    impactedEdges: ['e-ui-rpc', 'e-rpc-main', 'e-main-db'],
    changedFiles: [
      { path: 'src/main/rpc/router.ts', componentId: 'orpc-bridge', adds: '+48', dels: '-11' },
      { path: 'src/main/rpc/schemas.ts', componentId: 'orpc-bridge', adds: '+26', dels: '-4' },
      { path: 'src/main/rpc/message-port.ts', componentId: 'orpc-bridge', adds: '+10', dels: '-4' },
      { path: 'src/renderer/shared/api/orpc.ts', componentId: 'renderer-fsd', adds: '+22', dels: '-8' },
      { path: 'src/renderer/features/pr-impact/useImpact.ts', componentId: 'renderer-fsd', adds: '+12', dels: '-4' },
      { path: 'src/main/db/queries/workspace.ts', componentId: 'sqlite-drizzle', adds: '+24', dels: '-4' },
    ],
    relatedAdrs: ['ADR-0012', 'ADR-0004'],
    relatedIssues: ['ISS-204'],
    githubUrl: 'https://github.com/acme/archadia/pull/142',
  },
  {
    id: 'PR-138',
    number: 138,
    title: 'Deterministic .ael/ Glob Matcher',
    status: 'Draft',
    author: 's.patel',
    branch: 'feat/ael-glob-matcher',
    updatedAt: '1d ago',
    additions: 118,
    deletions: 15,
    summary:
      'Resolves GitHub PR diff paths against .ael/ component boundary globs inside AEL / ADR Parser with sub-15ms execution and zero LLM calls.',
    impactedNodes: {
      'ael-adr-parser': { additions: 92, deletions: 11, filesCount: 2 },
      'utility-process': { additions: 26, deletions: 4, filesCount: 1 },
    },
    impactedEdges: ['e-util-parser'],
    changedFiles: [
      { path: 'src/worker/parser/impact-matcher.ts', componentId: 'ael-adr-parser', adds: '+68', dels: '-8' },
      { path: 'src/worker/parser/impact-matcher.test.ts', componentId: 'ael-adr-parser', adds: '+24', dels: '-3' },
      { path: 'src/worker/runtime/index-store.ts', componentId: 'utility-process', adds: '+26', dels: '-4' },
    ],
    relatedAdrs: ['ADR-0009'],
    relatedIssues: ['ISS-191'],
    githubUrl: 'https://github.com/acme/archadia/pull/138',
  },
];

const ADRS = [
  {
    id: 'ADR-0015',
    title:
      'Streaming Incremental AST & .ael/ Subtree Indexing Pipeline for 50k+ File Monorepos',
    status: 'Accepted',
    date: '2026-12-14',
    filePath: 'docs/adr/0015-zero-copy-ast-worker-pool.md',
    context: `When registering enterprise monorepos containing 50,000+ TypeScript/Rust source files and dozens of nested packages, full-repository .ael/ glob evaluation and Markdown Mermaid extraction took ~1,900ms on cold start and spiked UtilityProcess RSS memory above 620MB.

Furthermore, frequent git rebase or branch-switching operations emitted hundreds of redundant file-change notifications that queued overlapping full-graph rebuilds, delaying PR impact overlay updates on the Spatial Canvas.`,
    decision: `Introduce a git-tree-SHA keyed incremental indexing pipeline inside UtilityProcess paired with structured binary delta batches over MessagePort:
1. Partition .ael/ boundary evaluation by top-level workspace package and cache resolved node mappings keyed by git tree object hashes.
2. Parse ADR Markdown frontmatter and Mermaid sequence blocks lazily on modified files only, persisting normalized AST JSON into SQLite WAL tables.
3. Emit compact graph delta frames to TanStack Query so unchanged nodes retain referential identity and zero unnecessary React Flow / SVG re-renders occur.`,
    consequences: {
      positive: [
        'Reduces warm branch-switch re-indexing time on 50k-file monorepos from ~1,900ms down to 28ms p95.',
        'Cuts peak UtilityProcess heap usage by 68% via streaming diff readers and subtree hash short-circuiting.',
        'Preserves 60fps canvas pan/zoom responsiveness even while background indexing is actively running.',
        'Maintains 100% deterministic output parity with clean CI runs of `ael check`.',
        'Allows Split-Pane IDE detail views to stay mounted without scroll-position resets on minor file saves.',
      ],
      tradeoffs: [
        'Adds cache-invalidation bookkeeping when .ael/ root macro definitions themselves are edited.',
        'Requires SQLite migration 0007 to store per-directory git tree SHA digests alongside workspace snapshots.',
        'Slightly increases unit test fixture complexity to cover shallow-cloned repositories without full git history.',
        'Binary MessagePort batch frames require Zod schema envelope validation at debug checkpoints.',
      ],
    },
    impactedComponents: [
      'renderer-fsd',
      'orpc-bridge',
      'utility-process',
      'ael-adr-parser',
      'sqlite-drizzle',
    ],
    relatedPrs: ['PR-152', 'PR-145'],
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
  },
  {
    id: 'ADR-0014',
    title:
      'GitHub Auth via gh CLI Credential Reuse & Encrypted Fine-Grained PATs (No OAuth Device Flow)',
    status: 'Proposed',
    date: '2026-12-10',
    filePath: 'docs/adr/0014-github-auth-gh-cli-and-pat.md',
    context:
      'Storing plaintext GitHub tokens in local SQLite or JSON config files creates unacceptable credential leakage risks, while forcing manual PAT creation adds onboarding friction for users who already authenticate via `gh auth login`. OAuth Device Flow would require an OAuth App registration, a coarse `repo` scope, and a large set of polling and expiry states.',
    decision:
      'Use two read-only GitHub auth methods in v1: reuse local `gh` CLI credentials on demand via `gh auth token --hostname github.com` without storing them, and encrypt fine-grained PATs with Electron safeStorage (macOS Keychain, Linux Secret Service / KWallet, Windows DPAPI). Priority is PAT -> gh CLI -> unauthenticated. When the OS keyring is unavailable, keep the PAT in memory for the session only and show a non-blocking banner. OAuth Device Flow is out of scope.',
    consequences: {
      positive: [
        'Zero plaintext secrets ever touch SQLite tables, logs, or Renderer heap memory.',
        'Instant zero-config onboarding when a valid `gh` CLI session is detected on macOS or Arch Linux.',
        'Fine-grained read-only PATs limit permissions to Metadata, Contents, Issues, and Pull requests reads.',
        'Reusing gh CLI tokens means logout or rotation in gh is reflected immediately in Archadia.',
      ],
      tradeoffs: [
        'Headless Linux environments without an unlocked keyring daemon hold PATs in memory for the session only and show a non-blocking banner.',
        'Users without gh CLI must create and paste a fine-grained PAT manually.',
        'Only github.com and a single account are supported in v1.',
      ],
    },
    impactedComponents: ['keychain-vault', 'main-process', 'orpc-bridge', 'github-sync'],
    relatedPrs: ['PR-149'],
    sequenceActors: ['Renderer / FSD', 'Keychain / Auth Vault', 'GitHub Sync'],
    sequenceSteps: [
      { from: 0, to: 1, label: '1. orpc.auth.status()' },
      { from: 1, to: 1, label: '2. Decrypt PAT or run gh auth token' },
      { from: 1, to: 2, label: '3. Inject Authorization header (read-only)' },
      { from: 2, to: 0, label: '4. Synced PRs (token never exposed)' },
    ],
  },
  {
    id: 'ADR-0013',
    title: 'Offline-First GitHub ETag Conditional Sync & SQLite FTS5 Search Indexing',
    status: 'Accepted',
    date: '2026-12-03',
    filePath: 'docs/adr/0013-offline-etag-fts5-cache.md',
    context:
      'Polling GitHub REST endpoints across multiple registered workspaces can exhaust the 5,000 req/hr primary rate limit, and developers frequently inspect architecture decisions and recent PR diffs while offline or on high-latency connections.',
    decision:
      'Persist per-endpoint HTTP ETag headers in SQLite so unchanged PR/Issue lists return 304 Not Modified (zero rate-limit cost), and maintain a virtual FTS5 full-text table over ADR Markdown bodies and PR summaries for instant local Cmd+K search.',
    consequences: {
      positive: [
        'Full read-only cockpit functionality (graph, PR diffs, ADR diagrams, Cmd+K search) works 100% offline.',
        'Reduces steady-state GitHub REST rate-limit consumption by ~92% across 5 active workspaces.',
      ],
      tradeoffs: [
        'Requires bundling SQLite with FTS5 enabled in electron-builder native rebuilds across all 3 OS targets.',
      ],
    },
    impactedComponents: ['sqlite-drizzle', 'github-sync', 'renderer-fsd'],
    relatedPrs: ['PR-147', 'PR-149'],
    sequenceActors: ['GitHub Sync', 'SQLite + Drizzle', 'Renderer / FSD'],
    sequenceSteps: [
      { from: 0, to: 1, label: '1. Read cached ETag for /pulls' },
      { from: 0, to: 0, label: '2. GET /pulls (If-None-Match)' },
      { from: 0, to: 1, label: '3. Upsert changed PRs + FTS5 index' },
      { from: 1, to: 2, label: '4. Serve instant local query (<4ms)' },
    ],
  },
  {
    id: 'ADR-0012',
    title: 'In-Memory oRPC over Electron MessagePort',
    status: 'Accepted',
    date: '2026-11-28',
    filePath: 'docs/adr/0012-orpc-ipc.md',
    context:
      'Binding a local HTTP port introduces port conflicts and local network exposure, while hand-written ipcMain/preload bridges slow down iteration.',
    decision:
      'Adopt oRPC with its official Electron MessagePort adapter and strict Zod validation. Connect procedures directly to TanStack Query hooks on Renderer.',
    consequences: {
      positive: [
        'Zero open local TCP ports; eliminates port collisions and local auth overhead.',
        'End-to-end TypeScript inference from Drizzle ORM queries to React hooks.',
        'Procedures remain portable to Hono or MCP servers if needed later.',
      ],
      tradeoffs: [
        'Requires strict Zod schema discipline at every IPC boundary.',
        'MessagePort serialization forbids passing non-cloneable class instances.',
      ],
    },
    impactedComponents: ['renderer-fsd', 'orpc-bridge', 'main-process', 'sqlite-drizzle'],
    relatedPrs: ['PR-142', 'PR-152'],
    sequenceActors: ['Renderer / FSD', 'oRPC Bridge', 'SQLite + Drizzle'],
    sequenceSteps: [
      { from: 0, to: 1, label: '1. orpc.pr.list({ ws })' },
      { from: 1, to: 1, label: '2. Zod.parse(input) -> OK' },
      { from: 1, to: 2, label: '3. db.select().from(prs)' },
      { from: 2, to: 0, label: '4. Typed rows => Query Cache' },
    ],
  },
  {
    id: 'ADR-0011',
    title: 'UtilityProcess Isolation & @parcel/watcher Debounce',
    status: 'Accepted',
    date: '2026-11-16',
    filePath: 'docs/adr/0011-utility-process-watcher.md',
    context:
      'Running AST parsing and filesystem indexing inside Electron Main blocked window resize and canvas pan/zoom frames on large monorepos.',
    decision:
      'Isolate all .ael/ parsing and ADR indexing inside an Electron UtilityProcess fed by a 150ms debounced @parcel/watcher event stream.',
    consequences: {
      positive: [
        'Keeps Main & Renderer UI threads locked at 60fps during bulk git checkout.',
        'Coalesces rapid IDE/Git file bursts into a single incremental parse pass.',
        'Crash in parser worker can be restarted cleanly without dropping the window.',
      ],
      tradeoffs: [
        'Adds ~150ms debounce latency before canvas reflects saved .ael/ edits.',
        'Requires explicit MessagePort lifecycle cleanup on workspace switch.',
      ],
    },
    impactedComponents: ['github-sync', 'utility-process', 'ael-adr-parser', 'event_bus'],
    relatedPrs: ['PR-145'],
    sequenceActors: ['GitHub Sync', 'UtilityProcess', 'AEL / ADR Parser'],
    sequenceSteps: [
      { from: 0, to: 0, label: '1. Coalesce FS bursts (150ms)' },
      { from: 0, to: 1, label: '2. postMessage(changedPaths[])' },
      { from: 1, to: 2, label: '3. parseIncremental(.ael/)' },
    ],
  },
  {
    id: 'ADR-0009',
    title: 'Deterministic .ael/ Path-to-Node Impact Matching',
    status: 'Accepted',
    date: '2026-11-02',
    filePath: 'docs/adr/0009-deterministic-impact.md',
    context:
      'Using LLMs to infer which architecture components a Pull Request affects introduces latency, token costs, and non-deterministic hallucinations.',
    decision:
      'Resolve PR changed file paths deterministically against component boundary globs declared in .ael/ specifications inside UtilityProcess.',
    consequences: {
      positive: [
        'Sub-15ms deterministic matching with zero LLM API cost or rate limits.',
        '100% reproducible PR-to-node impact graphs across CI and local machines.',
      ],
      tradeoffs: [
        'Relies on keeping .ael/ component path globs up to date (enforced by ael check).',
      ],
    },
    impactedComponents: ['ael-adr-parser', 'utility-process', 'renderer-fsd'],
    relatedPrs: ['PR-138', 'PR-152'],
    sequenceActors: ['GitHub Sync', 'AEL / ADR Parser', 'Renderer / FSD'],
    sequenceSteps: [
      { from: 0, to: 1, label: '1. PR #138 changedFiles[]' },
      { from: 1, to: 1, label: '2. matchGlobs(.ael/spec)' },
      { from: 1, to: 2, label: '3. Highlight impacted nodes' },
    ],
  },
  {
    id: 'ADR-0008',
    title: 'Read-Only GitHub API Discipline for All Remote Fetches',
    status: 'Accepted',
    date: '2026-10-24',
    filePath: 'docs/adr/0008-read-only-github-api.md',
    context:
      'Archadia authenticates with either fine-grained PATs or existing gh CLI tokens, and gh CLI tokens may carry write permissions. The viewer must never mutate remote PRs, issues, or branches.',
    decision:
      'Only call read-only GitHub REST and GraphQL queries across the app, fail closed on write endpoints, and delegate write actions such as commenting or merging to browser deep links.',
    consequences: {
      positive: [
        'Archadia can safely reuse existing gh CLI sessions without narrowing their scopes.',
        'No accidental comments, labels, or merges can originate from the desktop app.',
      ],
      tradeoffs: [
        'Commenting, reviewing, and merging require switching to the browser via deep links.',
      ],
    },
    impactedComponents: ['github-sync'],
    relatedPrs: ['PR-152'],
    sequenceActors: ['Renderer / FSD', 'GitHub Sync', 'GitHub API'],
    sequenceSteps: [
      { from: 0, to: 1, label: '1. orpc.pr.list({ ws })' },
      { from: 1, to: 2, label: '2. GET /repos/.../pulls (read-only)' },
      { from: 2, to: 0, label: '3. Cache + render (no writes)' },
    ],
  },
  {
    id: 'ADR-0004',
    title: 'SQLite + Drizzle ORM with Bundled SQL Migrations',
    status: 'Accepted',
    date: '2026-10-18',
    filePath: 'docs/adr/0004-sqlite-drizzle.md',
    context:
      'Storing workspace caches in flat JSON files risks corruption on concurrent writes and lacks relational querying for cross-linked PRs and ADRs.',
    decision:
      'Use local SQLite with Drizzle ORM and run bundled SQL migrations automatically via migrate() on application boot.',
    consequences: {
      positive: [
        'ACID transactions prevent cache corruption across concurrent sync jobs.',
        'Zero external CLI dependency at runtime; migrations run in <15ms on boot.',
      ],
      tradeoffs: [
        'Requires native SQLite rebuild verification in 3OS GitHub Actions matrix.',
      ],
    },
    impactedComponents: ['main-process', 'sqlite-drizzle'],
    relatedPrs: ['PR-142', 'PR-147'],
    sequenceActors: ['Main Process', 'Drizzle ORM', 'SQLite File'],
    sequenceSteps: [
      { from: 0, to: 1, label: '1. app.whenReady() -> migrate()' },
      { from: 1, to: 2, label: '2. Apply 0004_pr_impacts.sql' },
      { from: 2, to: 0, label: '3. Ready (11ms)' },
    ],
  },
];

const ISSUES = [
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
    linkedAdr: 'ADR-0015',
    linkedPr: 'PR-152',
    impactedComponents: ['utility-process', 'ael-adr-parser', 'sqlite-drizzle'],
    description: `Reproduction steps on Arch Linux (Wayland) & macOS Sequoia:
1. Register a large multi-package monorepo (~54,200 files, 18 workspace packages, 130 ADRs).
2. Run \`git checkout feat/major-refactor\` touching 420 files across 9 packages.
3. Observe UtilityProcess heap climbing to ~630MB while full-tree picomatch evaluation re-runs from scratch.

Expected behavior:
Unchanged git subtrees should short-circuit via tree SHA digests in <30ms, streaming only modified node/edge deltas over MessagePort.`,
    githubUrl: 'https://github.com/acme/archadia/issues/219',
  },
  {
    id: 'ISS-215',
    number: 215,
    title:
      'Gracefully handle locked Secret Service / KWallet keyring on headless Arch Linux when reading safeStorage tokens',
    status: 'Open',
    labels: ['security', 'linux', 'arch-linux', 'keychain', 'pat', 'ux'],
    assignee: 'a.sato',
    linkedAdr: 'ADR-0014',
    linkedPr: 'PR-149',
    impactedComponents: ['keychain-vault', 'main-process'],
    description:
      'When launching Archadia under minimal tiling window managers (Hyprland / Sway) where gnome-keyring-daemon or KWallet is not yet unlocked, Electron safeStorage.isEncryptionAvailable() returns false. Surface a non-blocking banner explaining that PATs are held in memory for this session only, while gh CLI credential reuse remains unaffected.',
    githubUrl: 'https://github.com/acme/archadia/issues/215',
  },
  {
    id: 'ISS-211',
    number: 211,
    title:
      'Long unbroken file paths in Split-Pane Detail Viewer should wrap or truncate cleanly without horizontal scrollbars',
    status: 'Open',
    labels: ['ui-polish', 'split-pane-ide', 'responsive', 'typography', 'fts5'],
    assignee: 'r.takahashi',
    linkedAdr: 'ADR-0013',
    linkedPr: 'PR-147',
    impactedComponents: ['renderer-fsd', 'sqlite-drizzle'],
    description:
      'Verify layout resilience when rendering deeply nested paths such as packages/telemetry-collector/src/renderer/features/distributed-trace-flamegraph/model/adapters/otlp-arrow- batch-decoder.worker.ts alongside FTS5 search snippets.',
    githubUrl: 'https://github.com/acme/archadia/issues/211',
  },
  {
    id: 'ISS-204',
    number: 204,
    title: 'Validate all IPC payloads at boundary with Zod',
    status: 'Open',
    labels: ['security', 'ipc', 'v1.0'],
    assignee: 'k.tanaka',
    linkedAdr: 'ADR-0012',
    linkedPr: 'PR-142',
    impactedComponents: ['orpc-bridge', 'renderer-fsd'],
    description:
      'Ensure every oRPC procedure enforces strict Zod input and output validation so malformed Renderer payloads are rejected with typed error codes.',
    githubUrl: 'https://github.com/acme/archadia/issues/204',
  },
  {
    id: 'ISS-198',
    number: 198,
    title: 'Prevent UI stutter during bulk git checkout',
    status: 'Open',
    labels: ['performance', 'watcher'],
    assignee: 'm.chen',
    linkedAdr: 'ADR-0011',
    linkedPr: 'PR-145',
    impactedComponents: ['github-sync', 'utility-process'],
    description:
      'Debounce native @parcel/watcher events over a 150ms window so switching branches in large repositories triggers a single incremental re-index.',
    githubUrl: 'https://github.com/acme/archadia/issues/198',
  },
  {
    id: 'ISS-191',
    number: 191,
    title: 'Highlight impacted SVG edges when selecting PR',
    status: 'Open',
    labels: ['canvas', 'ux'],
    assignee: 's.patel',
    linkedAdr: 'ADR-0009',
    linkedPr: 'PR-138',
    impactedComponents: ['renderer-fsd', 'ael-adr-parser'],
    description:
      'Animate glowing particles and amber/rose gradients along architecture edges connected to nodes modified by the active PR.',
    githubUrl: 'https://github.com/acme/archadia/issues/191',
  },
  {
    id: 'ISS-187',
    number: 187,
    title: 'Bundle SQLite Drizzle migrations for 3OS builds',
    status: 'Open',
    labels: ['db', 'ci-cd'],
    assignee: 'k.tanaka',
    linkedAdr: 'ADR-0004',
    linkedPr: null,
    impactedComponents: ['sqlite-drizzle', 'main-process'],
    description:
      'Verify electron-builder includes drizzle/migrations/*.sql in extraResources across macOS, Arch Linux AppImage, and Windows NSIS.',
    githubUrl: 'https://github.com/acme/archadia/issues/187',
  },
];

// ============================================================================
// App Icon Folded-Ribbon 'A' Emblem ASCII Art with Glossy Sheen Animation
// ============================================================================

const EMBLEM_COLS = 64;
const EMBLEM_ROWS = 29;

// Layered 3D-beveled ribbon segments faithfully matching the folded 'A' app icon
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

      // Track hits per layer so higher layers cast subtle occlusion shadows onto lower layers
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
            const side = (dx * normX + dy * normY) / ribbon.width; // -1..1 across ribbon bevel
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

        // Measure proximity to this upper layer for lower-layer fold shadow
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

function DiamondAsciiArt({ isDark, motionEnabled, isPaused, onTogglePause }) {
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
    // Diagonal glossy sweep position (-1.65 -> +1.85) with brief pause at cycle end
    const sweepProgress = phase < 0.78 ? phase / 0.78 : 1.0;
    const sweepCenter = -1.6 + sweepProgress * 3.2;
    const ptr = pointerRef.current;

    // Rotating secondary light direction so opposite origami bevels catch glint sequentially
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

        // 3D Origami Bevel Lighting: split ribbon along its center crease (side = 0)
        const bevelSign = cell.side >= 0 ? 1 : -1;
        const fnx = cell.normX * bevelSign;
        const fny = cell.normY * bevelSign;
        const bevelDot = Math.max(0, fnx * lx + fny * ly);
        const isRidge = Math.abs(cell.side) < 0.19;
        const baseShade = (cell.side < 0 ? 1.06 : 0.78) * cell.occlusion;

        // Primary sweeping glossy sheen band + pointer spotlight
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
        const ch = specular > 0.74 ? '█' : isRidge && specular > 0.42 ? '▓' : EMBLEM_ASCII_RAMP[charIdx];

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
          onClick={onTogglePause}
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

// ============================================================================
// Terminal ASCII Character Matrix Wordmark (Fixed-Cell Glyph Raster, Zero Drift)
// ============================================================================

const ASCII_MATRIX_GLYPHS = {
  A: [
    '  ###  ',
    ' ## ## ',
    '##   ##',
    '#######',
    '##   ##',
    '##   ##',
    '##   ##',
  ],
  R: [
    '###### ',
    '##   ##',
    '##   ##',
    '###### ',
    '##  ## ',
    '##   ##',
    '##   ##',
  ],
  C: [
    ' ##### ',
    '##   ##',
    '##     ',
    '##     ',
    '##     ',
    '##   ##',
    ' ##### ',
  ],
  H: [
    '##   ##',
    '##   ##',
    '##   ##',
    '#######',
    '##   ##',
    '##   ##',
    '##   ##',
  ],
  D: [
    '#####  ',
    '##  ## ',
    '##   ##',
    '##   ##',
    '##   ##',
    '##  ## ',
    '#####  ',
  ],
  I: [
    '#####',
    '  ## ',
    '  ## ',
    '  ## ',
    '  ## ',
    '  ## ',
    '#####',
  ],
};

function ArchadiaAsciiLogo({ isDark, motionEnabled = true }) {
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
            id="ascii-matrix-grad"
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
            id="ascii-matrix-sheen"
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
          {/* Subtle depth shadow offset */}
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

          {/* Base ASCII Character Matrix */}
          {asciiLayout.cells.map((cell, idx) => (
            <text
              key={idx}
              x={cell.c * asciiLayout.cellW + asciiLayout.cellW / 2}
              y={cell.r * asciiLayout.cellH}
              textAnchor="middle"
              fill="url(#ascii-matrix-grad)"
              fillOpacity={cell.tier === 3 ? 1 : cell.tier === 2 ? 0.9 : 0.78}
              className="text-[7.2px] font-bold"
            >
              {cell.ch}
            </text>
          ))}

          {/* Animated Glossy Sheen Overlay */}
          {motionEnabled &&
            asciiLayout.cells.map((cell, idx) => (
              <text
                key={`sh-${idx}`}
                x={cell.c * asciiLayout.cellW + asciiLayout.cellW / 2}
                y={cell.r * asciiLayout.cellH}
                textAnchor="middle"
                fill="url(#ascii-matrix-sheen)"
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

// ============================================================================
// Reusable Workspace Cockpit UI Primitives (Theme-Aware)
// ============================================================================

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

function StatusPill({ status, isDark }) {
  const styles = isDark
    ? {
        Open: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        Draft: 'bg-slate-800 text-slate-300 border-slate-700',
        Accepted: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        Proposed: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      }
    : {
        Open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Draft: 'bg-slate-100 text-slate-600 border-slate-200',
        Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Proposed: 'bg-amber-50 text-amber-800 border-amber-200',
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

function AmbientMeshBackdrop({ isPrImpactActive, motionEnabled, isDark }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      {isDark ? (
        <>
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background: isPrImpactActive
                ? 'radial-gradient(ellipse 80% 52% at 15% 108%, rgba(245,158,11,0.18) 0%, rgba(249,115,22,0.08) 40%, rgba(3,5,8,0) 72%), radial-gradient(ellipse 72% 54% at 90% 98%, rgba(36,61,120,0.40) 0%, rgba(3,5,8,0) 70%)'
                : 'radial-gradient(ellipse 80% 52% at 12% 108%, rgba(187,233,244,0.18) 0%, rgba(43,139,132,0.24) 36%, rgba(3,5,8,0) 72%), radial-gradient(ellipse 72% 56% at 92% 98%, rgba(36,61,120,0.44) 0%, rgba(3,5,8,0) 70%)',
            }}
          />
          <div
            className={`absolute -bottom-32 left-16 w-[500px] h-[380px] rounded-full blur-3xl transition-colors duration-700 ${
              motionEnabled ? 'animate-aurora-slow' : ''
            }`}
            style={{
              background: isPrImpactActive
                ? 'radial-gradient(circle, rgba(245,158,11,0.15), rgba(244,63,94,0.06), transparent 70%)'
                : 'radial-gradient(circle, rgba(43,139,132,0.26), rgba(187,233,244,0.10), transparent 70%)',
            }}
          />
          <div
            className={`absolute -bottom-32 -right-12 w-[500px] h-[420px] rounded-full blur-3xl transition-colors duration-700 ${
              motionEnabled ? 'animate-aurora-reverse' : ''
            }`}
            style={{
              background:
                'radial-gradient(circle, rgba(36,61,120,0.38), rgba(43,139,132,0.09), transparent 70%)',
            }}
          />
        </>
      ) : (
        <>
          <div
            className={`absolute -top-28 -left-24 w-[480px] h-[480px] rounded-full blur-3xl transition-colors duration-700 ${
              motionEnabled ? 'animate-aurora-slow' : ''
            } ${
              isPrImpactActive
                ? 'bg-gradient-to-br from-amber-300/35 via-orange-200/25 to-rose-200/20'
                : 'bg-gradient-to-br from-[#BBE9F4]/55 via-[#2B8B84]/20 to-[#243D78]/15'
            }`}
          />
          <div
            className={`absolute -bottom-32 -right-20 w-[520px] h-[520px] rounded-full blur-3xl transition-colors duration-700 ${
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

function SequenceDiagramSVG({ actors, steps, isDark, motionEnabled = true }) {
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
        <filter id="seq-packet-glow" x="-60%" y="-60%" width="220%" height="220%">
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
              style={{ transition: 'stroke 0.25s ease, stroke-opacity 0.25s ease' }}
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
              style={{ transition: 'stroke 0.25s ease, stroke-width 0.25s ease' }}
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

            {/* Luminous signal packet traveling along the active sequence step */}
            {motionEnabled && isActive && (
              <circle
                key={`pkt-${idx}-${activeStepIdx}`}
                r="3.8"
                fill={isDark ? '#E8FBFF' : '#243D78'}
                filter="url(#seq-packet-glow)"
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

// ============================================================================
// Orthogonal (Right-Angle / Manhattan) Edge Routing Helper
// ============================================================================

const NODE_WIDTH = 250;
const NODE_HEIGHT = 124;
const CANVAS_WIDTH = 1620;
const CANVAS_HEIGHT = 680;

function buildOrthogonalPath(
  x1,
  y1,
  x2,
  y2,
  channelRatio = 0.5,
  labelSegment = 'end',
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
  const labelY = labelSegment === 'start' ? y1 : y2;

  return { pathD, labelX, labelY };
}

// ============================================================================
// Shared Interactive Architecture & Data Flow Graph (Orthogonal + Draggable)
// ============================================================================

function ArchitectureGraph({
  components,
  diagramMode,
  activePrOverlay,
  highlightedNodeIds,
  highlightedEdgeIds,
  selectedNodeId,
  onSelectNode,
  onMoveNode,
  zoom = 1,
  compact = false,
  motionEnabled = true,
  isDark = false,
  draggable = false,
}) {
  const dragRef = useRef(null);

  const handlePointerDown = (e, node) => {
    if (!draggable) return;
    e.stopPropagation();
    dragRef.current = {
      id: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
      moved: false,
    };

    const handlePointerMove = (moveEvent) => {
      if (!dragRef.current) return;
      const dx = (moveEvent.clientX - dragRef.current.startX) / zoom;
      const dy = (moveEvent.clientY - dragRef.current.startY) / zoom;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        dragRef.current.moved = true;
      }
      if (dragRef.current.moved && onMoveNode) {
        const nextX = Math.round(dragRef.current.origX + dx);
        const nextY = Math.round(dragRef.current.origY + dy);
        onMoveNode(dragRef.current.id, nextX, nextY);
      }
    };

    const handlePointerUp = () => {
      const wasMoved = dragRef.current?.moved;
      dragRef.current = null;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      if (!wasMoved) {
        onSelectNode(node.id);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const computedEdges = useMemo(() => {
    return EDGES.map((edge, idx) => {
      const src = components.find((c) => c.id === edge.from);
      const dst = components.find((c) => c.id === edge.to);
      if (!src || !dst) return null;

      const x1 = src.x + NODE_WIDTH;
      const y1 = src.y + NODE_HEIGHT / 2 + (edge.srcPortOffset || 0);
      const x2 = dst.x;
      const y2 = dst.y + NODE_HEIGHT / 2 + (edge.dstPortOffset || 0);

      const { pathD, labelX, labelY } = buildOrthogonalPath(
        x1,
        y1,
        x2,
        y2,
        edge.channelRatio ?? 0.5,
        edge.labelSegment ?? 'end',
        8
      );

      const isPrImpact = activePrOverlay?.impactedEdges.includes(edge.id);
      const isExplicit = highlightedEdgeIds.includes(edge.id);
      const isDataFlow = diagramMode === 'dataflow';

      const strokeColor = isPrImpact
        ? isDark
          ? '#F59E0B'
          : '#D97706'
        : isDataFlow
        ? isDark
          ? '#2B8B84'
          : '#2B8B84'
        : isExplicit
        ? isDark
          ? '#BBE9F4'
          : '#243D78'
        : isDark
        ? '#2A425E'
        : '#94A3B8';

      const markerId = isPrImpact
        ? 'url(#jb-arr-impact)'
        : isDataFlow
        ? 'url(#jb-arr-flow)'
        : isExplicit
        ? 'url(#jb-arr-indigo)'
        : 'url(#jb-arr-slate)';

      const textLabel = isDataFlow ? edge.label : edge.protocol;
      const pillWidth = Math.max(82, textLabel.length * 7.4 + 24);

      return {
        edge,
        idx,
        x1,
        y1,
        x2,
        y2,
        pathD,
        labelX,
        labelY,
        isPrImpact,
        isExplicit,
        isDataFlow,
        strokeColor,
        markerId,
        textLabel,
        pillWidth,
      };
    }).filter(Boolean);
  }, [components, activePrOverlay, highlightedEdgeIds, diagramMode, isDark]);

  return (
    <div
      className="relative shrink-0 z-10"
      style={{
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
      }}
    >
      <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
        <defs>
          <filter id="jb-orb-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={isDark ? '3.0' : '2.0'} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <marker
            id="jb-arr-slate"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#2A425E' : '#94A3B8'} />
          </marker>
          <marker
            id="jb-arr-indigo"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#BBE9F4' : '#243D78'} />
          </marker>
          <marker
            id="jb-arr-flow"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#2B8B84' : '#2B8B84'} />
          </marker>
          <marker
            id="jb-arr-impact"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={isDark ? '#F59E0B' : '#D97706'} />
          </marker>
        </defs>

        <g>
          {computedEdges.map((item) => {
            const showPackets = motionEnabled && (item.isDataFlow || item.isPrImpact);
            return (
              <g key={item.edge.id}>
                <path
                  d={item.pathD}
                  fill="none"
                  stroke={item.strokeColor}
                  strokeWidth={
                    item.isPrImpact ? 2.75 : item.isDataFlow || item.isExplicit ? 2.2 : 1.75
                  }
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeDasharray={item.isDataFlow || item.isPrImpact ? '6 5' : undefined}
                  className={showPackets ? 'animate-flow-dash' : ''}
                  markerEnd={item.markerId}
                />
                <circle cx={item.x1} cy={item.y1} r="3.5" fill={item.strokeColor} />
                {showPackets && (
                  <circle
                    r={item.isPrImpact ? 4.5 : 3.8}
                    fill={item.isPrImpact ? '#FBBF24' : isDark ? '#BBE9F4' : '#2B8B84'}
                    filter="url(#jb-orb-glow)"
                  >
                    <animateMotion
                      dur={`${2.2 + (item.idx % 3) * 0.45}s`}
                      repeatCount="indefinite"
                      path={item.pathD}
                    />
                  </circle>
                )}
              </g>
            );
          })}
        </g>

        <g>
          {computedEdges.map((item) => (
            <g key={`lbl-${item.edge.id}`} transform={`translate(${item.labelX}, ${item.labelY})`}>
              <rect
                x={-item.pillWidth / 2}
                y="-12"
                width={item.pillWidth}
                height="24"
                rx="12"
                fill={isDark ? '#070A0F' : '#FFFFFF'}
                stroke={
                  item.isPrImpact
                    ? isDark
                      ? '#F59E0B'
                      : '#D97706'
                    : item.isDataFlow
                    ? isDark
                      ? '#2B8B84'
                      : '#2B8B84'
                    : isDark
                    ? '#2D4A7A'
                    : '#CBD5E1'
                }
                strokeWidth="1.25"
              />
              <text
                textAnchor="middle"
                y="3.5"
                fill={
                  item.isPrImpact
                    ? isDark
                      ? '#FBBF24'
                      : '#B45309'
                    : item.isDataFlow
                    ? isDark
                      ? '#BBE9F4'
                      : '#2B8B84'
                    : isDark
                    ? '#A8C4D0'
                    : '#334155'
                }
                className="text-[10.5px] font-semibold"
              >
                {item.textLabel}
              </text>
            </g>
          ))}
        </g>
      </svg>

      {components.map((node) => {
        const isSelected = selectedNodeId === node.id;
        const prImpact = activePrOverlay?.impactedNodes[node.id];
        const isScope = highlightedNodeIds.includes(node.id);

        const cardStyle = isDark
          ? prImpact
            ? 'bg-[#120E0B]/95 border-2 border-amber-400/85 shadow-[0_12px_32px_rgba(245,158,11,0.2)] ring-4 ring-amber-500/12'
            : isSelected
            ? 'bg-[#09121B]/96 border border-[#BBE9F4]/65 shadow-[0_12px_34px_rgba(43,139,132,0.3)] ring-4 ring-[#2B8B84]/20'
            : isScope
            ? 'bg-[#0A111A]/95 border border-[#2B8B84]/70 shadow-lg'
            : 'bg-[#080C12]/94 border border-white/[0.07] shadow-[0_10px_28px_rgba(0,0,0,0.65)] hover:border-[#2B8B84]/60'
          : prImpact
          ? 'bg-white/95 border-2 border-amber-400 shadow-[0_12px_28px_rgba(245,158,11,0.22)] ring-4 ring-amber-500/10'
          : isSelected
          ? 'bg-white/95 border-2 border-[#2B8B84] shadow-[0_12px_28px_rgba(43,139,132,0.2)] ring-4 ring-[#2B8B84]/15'
          : isScope
          ? 'bg-white/95 border-2 border-[#243D78]/40 shadow-md'
          : 'bg-white/95 border border-slate-200/90 shadow-[0_4px_14px_rgba(15,23,42,0.05)] hover:border-[#2B8B84]/60';

        return (
          <div
            key={node.id}
            style={{ left: node.x, top: node.y, width: NODE_WIDTH, height: NODE_HEIGHT }}
            className="absolute"
          >
            {prImpact && motionEnabled && (
              <span className="pointer-events-none absolute -inset-1 rounded-[18px] bg-gradient-to-r from-amber-400/40 via-orange-400/30 to-rose-400/40 animate-impact-halo" />
            )}

            <button
              onPointerDown={(e) => handlePointerDown(e, node)}
              onClick={() => {
                if (!draggable) onSelectNode(node.id);
              }}
              className={`relative w-full h-full flex flex-col justify-between text-left p-4 rounded-2xl backdrop-blur-md spring-lift transition-colors duration-300 ${
                draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
              } ${cardStyle}`}
            >
              <div className="absolute -top-2.5 right-3 flex items-center gap-1">
                {prImpact ? (
                  <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-[9.5px] font-semibold shadow-sm tabular-nums-strict">
                    +{prImpact.additions} -{prImpact.deletions}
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
                    prImpact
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
      })}
    </div>
  );
}

// ============================================================================
// Freeform Infinite Canvas Viewport (Excalidraw / Freeform-style Pan & Zoom)
// ============================================================================

function InfiniteCanvas({
  camera,
  onChangeCamera,
  isDark,
  motionEnabled,
  isPrImpactActive,
  viewportRef,
  children,
}) {
  const [isPanning, setIsPanning] = useState(false);
  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  // Non-passive wheel listener for smooth cursor-centered zoom & trackpad 2-finger pan
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const handleWheel = (e) => {
      e.preventDefault();
      const cam = cameraRef.current;
      const rect = el.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;

      // Trackpad 2-finger pan (horizontal delta present without Ctrl/Meta)
      const isTrackpadPan = !e.ctrlKey && !e.metaKey && Math.abs(e.deltaX) > 0;
      if (isTrackpadPan) {
        onChangeCamera({
          ...cam,
          x: cam.x - e.deltaX,
          y: cam.y - e.deltaY,
        });
        return;
      }

      // Smooth cursor-centered zoom (pinch-to-zoom or mouse wheel)
      const intensity = e.ctrlKey || e.metaKey ? 0.01 : 0.0018;
      const factor = Math.exp(-e.deltaY * intensity);
      const nextZoom = Math.min(2.2, Math.max(0.25, cam.zoom * factor));
      const ratio = nextZoom / cam.zoom;

      onChangeCamera({
        x: pointerX - (pointerX - cam.x) * ratio,
        y: pointerY - (pointerY - cam.y) * ratio,
        zoom: nextZoom,
      });
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [viewportRef, onChangeCamera]);

  // Background drag-to-pan (works with mouse left/middle drag & touch)
  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.button !== 1) return;
    // Let node cards handle their own drag unless middle mouse button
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

  // Dynamic infinite dot-grid that scales and pans with the camera
  const gridStep = Math.max(10, 22 * camera.zoom);
  const gridStyle = {
    backgroundImage: isDark
      ? 'radial-gradient(circle, rgba(187,233,244,0.13) 1px, transparent 1px)'
      : 'radial-gradient(circle, rgba(36,61,120,0.18) 1px, transparent 1px)',
    backgroundSize: `${gridStep}px ${gridStep}px`,
    backgroundPosition: `${camera.x}px ${camera.y}px`,
  };

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      className={`relative w-full h-full overflow-hidden touch-none select-none transition-colors duration-300 ${
        isPanning ? 'cursor-grabbing' : 'cursor-grab'
      } ${isDark ? 'bg-[#030508]' : 'bg-[#F5F9FB]'}`}
      style={gridStyle}
    >
      <AmbientMeshBackdrop
        isPrImpactActive={isPrImpactActive}
        motionEnabled={motionEnabled}
        isDark={isDark}
      />

      {/* Freeform Camera Transform Layer */}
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

// ============================================================================
// Design Mock Additions (Issue #8): Auth, ADR Directory, Empty/Error States,
// Unmapped Files, PR -> ADR Link Routes & Unknown Component Warnings
// ============================================================================

const ADR_DIRECTORY_CANDIDATES = [
  'docs/adr',
  'docs/adrs',
  'docs/decisions',
  'docs/architecture/decisions',
  'adr',
];

const AUTH_SCENARIOS = {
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

function getAuthChipMeta(scenario) {
  const preset = AUTH_SCENARIOS[scenario] || AUTH_SCENARIOS.gh;
  if (preset.activeMethod === 'pat') {
    return {
      label: preset.pat.sessionOnly ? 'PAT · session' : 'PAT',
      tone: 'ok',
      preset,
    };
  }
  if (preset.activeMethod === 'gh-cli') {
    return { label: 'gh CLI', tone: 'ok', preset };
  }
  return { label: 'Unauthenticated', tone: 'warn', preset };
}

function splitAdrComponents(adr, components) {
  const ids = adr?.impactedComponents || [];
  const valid = ids.filter((id) => components.some((c) => c.id === id));
  const unknown = ids.filter((id) => !components.some((c) => c.id === id));
  return { valid, unknown };
}

function resolvePrAdrLinks(pr, adrs, components) {
  const isValidComponent = (id) => components.some((c) => c.id === id);
  if (pr.relatedAdrLinks) {
    return pr.relatedAdrLinks.map((entry) => {
      const adr = adrs.find((a) => a.id === entry.adrId);
      return {
        ...entry,
        title: adr?.title || entry.title || '',
        routes: entry.routes.map((route) => ({
          ...route,
          components: (route.components || []).filter(isValidComponent),
        })),
      };
    });
  }
  return (pr.relatedAdrs || []).map((adrId) => {
    const adr = adrs.find((a) => a.id === adrId);
    const overlap = (adr?.impactedComponents || []).filter(
      (id) => isValidComponent(id) && Boolean(pr.impactedNodes?.[id])
    );
    return {
      adrId,
      title: adr?.title || '',
      routes: overlap.length
        ? [{ via: 'component', components: overlap }]
        : [{ via: 'body', reference: adrId }],
    };
  });
}

function NoticeBanner({ tone = 'info', icon: Icon = Info, title, children, action, isDark }) {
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
      className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] leading-relaxed ${palette[tone] || palette.info}`}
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

function StatePanel({
  tone = 'neutral',
  icon: Icon = Info,
  eyebrow,
  title,
  description,
  details,
  actions,
  isDark,
  compact = false,
}) {
  const toneMap = {
    info: {
      wrap: isDark
        ? 'border-sky-400/25 bg-sky-500/[0.06]'
        : 'border-sky-200/90 bg-sky-50/50',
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
      wrap: isDark
        ? 'border-rose-400/25 bg-rose-500/[0.06]'
        : 'border-rose-200/90 bg-rose-50/50',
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
      {actions && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{actions}</div>}
    </div>
  );
}

function PrAdrLinkRoutes({ links, onOpen, isDark }) {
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
            isDark
              ? 'bg-[#0A0F17]/80 border-white/[0.06]'
              : 'bg-slate-50/80 border-slate-200/80'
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
              className={`text-[11px] truncate ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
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
                        (route.components.length > 3
                          ? ` +${route.components.length - 3}`
                          : '')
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

function GitHubAuthScreen({
  isDark,
  scenario = 'gh',
  onScenarioChange,
  onClose,
  showToast,
}) {
  const [patInput, setPatInput] = useState('');
  const [showPat, setShowPat] = useState(false);
  const preset = AUTH_SCENARIOS[scenario] || AUTH_SCENARIOS.gh;

  useEffect(() => {
    setPatInput('');
    setShowPat(false);
  }, [scenario]);

  const textMain = isDark ? 'text-[#F0F9FC]' : 'text-slate-900';
  const textSub = isDark ? 'text-[#8FAAB8]' : 'text-slate-500';
  const cardCls = isDark
    ? 'bg-[#090D14] border-white/[0.07]'
    : 'bg-white border-slate-200/90';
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
    if (onScenarioChange) onScenarioChange(scenario === 'keyring' ? 'keyring' : 'pat');
    setPatInput('');
    setShowPat(false);
    if (showToast) {
      showToast(
        scenario === 'keyring'
          ? 'PAT saved to memory for this session only'
          : 'PAT encrypted and saved via safeStorage'
      );
    }
  };

  const deletePat = () => {
    const next = preset.gh.installed && preset.gh.loggedIn ? 'gh' : 'unauth';
    if (onScenarioChange) onScenarioChange(next);
    if (showToast) {
      showToast(
        next === 'gh'
          ? 'PAT deleted · falling back to gh CLI'
          : 'PAT deleted · now unauthenticated'
      );
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[60] backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 ${
        isDark ? 'bg-black/75' : 'bg-slate-900/45'
      }`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl max-h-[90vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden transition-colors duration-300 ${
          isDark ? 'bg-[#080C12] border-white/[0.10]' : 'bg-white border-slate-200'
        }`}
      >
        <div
          className={`px-5 sm:px-6 py-4 border-b flex items-start justify-between gap-4 shrink-0 ${
            isDark ? 'bg-[#0B1018] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span
                className={`text-[9.5px] font-bold uppercase tracking-[0.1em] ${
                  isDark ? 'text-[#BBE9F4]' : 'text-[#2B8B84]'
                }`}
              >
                GitHub Authentication
              </span>
              <span
                className={`px-2 py-0.5 rounded-full border text-[9.5px] font-semibold ${
                  isDark
                    ? 'bg-white/[0.04] border-white/[0.08] text-slate-300'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                github.com · 1 account
              </span>
            </div>
            <h2 className={`text-[16px] font-bold tracking-[-0.02em] ${textMain}`}>
              認証状態と資格情報の管理
            </h2>
            <p className={`text-[11px] mt-1 ${textSub}`}>
              v1 は gh CLI の認証情報の流用と Fine-grained PAT の 2 方式です（OAuth Device Flow はなし）。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className={`p-1.5 rounded-lg border cursor-pointer shrink-0 ${
              isDark
                ? 'bg-[#1E293B] hover:bg-[#334155] border-white/10 text-slate-300'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4 ${isDark ? 'bg-[#030508]' : 'bg-slate-50/70'}`}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-400 mr-1">
              Preview state
            </span>
            {Object.entries(AUTH_SCENARIOS).map(([key, value]) => {
              const active = key === scenario;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onScenarioChange && onScenarioChange(key)}
                  className={`px-2.5 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] border-white/[0.12]'
                      : isDark
                      ? 'bg-[#0A0F17] border-white/[0.08] text-slate-300 hover:bg-white/[0.05]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {value.label}
                </button>
              );
            })}
          </div>

          {!preset.keyringAvailable && (
            <NoticeBanner
              tone="warning"
              icon={AlertTriangle}
              title="OS キーリングが利用できません（safeStorage.isEncryptionAvailable() === false）"
              isDark={isDark}
            >
              Linux で Secret Service / KWallet がロックまたは不在のため、PAT はこのセッションの間だけメモリに保持されます。
              終了時に消去され、次回起動時は再登録が必要です。gh CLI の認証情報の流用はこの影響を受けません。
            </NoticeBanner>
          )}

          <div className={`rounded-2xl border p-4 ${cardCls}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className={`p-2.5 rounded-xl border shrink-0 ${methodMeta.tone}`}>
                  <MethodIcon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className={`text-[13px] font-bold ${textMain}`}>{methodMeta.label}</h3>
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
                    <h3 className={`text-[12px] font-bold ${textMain}`}>gh CLI detection</h3>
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
                  : 'gh CLI が使えない場合は PAT を登録できます。'}{' '}
                gh 側でログアウトやトークン更新をすれば、そのまま Archadia に反映されます。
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
                    <h3 className={`text-[12px] font-bold ${textMain}`}>Personal Access Token</h3>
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
                  <div
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[10.5px] ${subCard}`}
                  >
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
                  <p className={`text-[10px] leading-relaxed ${textSub}`}>
                    {preset.pat.sessionOnly
                      ? 'キーリングが使えないため、平文トークンはセッションの間だけメモリに保持されます（SQLite・ログには保存しません）。'
                      : '暗号文だけをローカルに保存し、平文トークンは SQLite・ログ・Renderer に渡しません。'}
                  </p>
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
                  <label className={`block text-[10px] font-semibold ${textSub}`}>
                    Register PAT
                  </label>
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
                        title={showPat ? 'Hide input' : 'Show input'}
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
                onClick={() => showToast && showToast('Opening GitHub fine-grained PAT settings in browser...')}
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
      </div>
    </div>
  );
}

function AdrDirectorySettingsModal({
  isDark,
  workspace,
  override,
  onSave,
  onClear,
  onClose,
}) {
  const detectedDir =
    ADR_DIRECTORY_CANDIDATES.find((dir) =>
      (workspace.tree || []).some((entry) => entry.name === dir)
    ) ||
    workspace.adrDir ||
    'docs/adr';
  const [input, setInput] = useState(override || '');
  const effectiveDir = override || detectedDir;
  const textMain = isDark ? 'text-[#F0F9FC]' : 'text-slate-900';
  const textSub = isDark ? 'text-[#8FAAB8]' : 'text-slate-500';
  const cardCls = isDark
    ? 'bg-[#090D14] border-white/[0.07]'
    : 'bg-white border-slate-200/90';

  return (
    <div
      className={`fixed inset-0 z-[60] backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 ${
        isDark ? 'bg-black/75' : 'bg-slate-900/45'
      }`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[88vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark ? 'bg-[#080C12] border-white/[0.10]' : 'bg-white border-slate-200'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-start justify-between gap-4 shrink-0 ${
            isDark ? 'bg-[#0B1018] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Settings className="w-3.5 h-3.5 text-[#2B8B84]" />
              <span
                className={`text-[9.5px] font-bold uppercase tracking-[0.1em] ${
                  isDark ? 'text-[#BBE9F4]' : 'text-[#2B8B84]'
                }`}
              >
                Workspace Setting · ADR Directory
              </span>
            </div>
            <h2 className={`text-[15px] font-bold tracking-[-0.02em] ${textMain}`}>
              ADR ディレクトリの上書き設定
            </h2>
            <p className={`text-[11px] mt-0.5 ${textSub}`}>
              {workspace.org}/{workspace.name} · 設定はローカル DB に保存され、リポジトリには書き込みません（ADR-0002）。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className={`p-1.5 rounded-lg border cursor-pointer shrink-0 ${
              isDark
                ? 'bg-[#1E293B] hover:bg-[#334155] border-white/10 text-slate-300'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`flex-1 overflow-y-auto px-5 py-5 space-y-4 ${isDark ? 'bg-[#030508]' : 'bg-slate-50/70'}`}>
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  Effective directory
                </div>
                <div className={`mt-1 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border font-mono text-[11px] ${
                  isDark
                    ? 'bg-[#05080D] border-white/[0.07] text-[#BBE9F4]'
                    : 'bg-slate-50 border-slate-200 text-[#243D78]'
                }`}>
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
                {ADR_DIRECTORY_CANDIDATES.map((dir, idx) => {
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
                空にすると自動検出に戻ります。指定できるのは 1 ディレクトリのみです。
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
                onClick={() => onSave(input.trim())}
                disabled={!input.trim()}
                className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                Save override
              </button>
              <button
                type="button"
                onClick={() => {
                  setInput('');
                  onClear();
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
              例: <code>0012-orpc-messageport.md</code> -&gt; <code>ADR-0012</code>。解釈できない ADR は Markdown 全体をそのまま表示します。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StateGalleryModal({ isDark, onClose, onOpenAuth, showToast }) {
  const textMain = isDark ? 'text-[#F0F9FC]' : 'text-slate-900';
  const textSub = isDark ? 'text-[#8FAAB8]' : 'text-slate-500';
  const sectionCls = isDark
    ? 'bg-[#070B10] border-white/[0.07]'
    : 'bg-white border-slate-200/90';
  const btnPrimary =
    'px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer hover:brightness-110';
  const btnGhost = isDark
    ? 'px-3 py-1.5 rounded-lg bg-[#0A0F17] hover:bg-white/[0.05] border border-white/[0.08] text-slate-300 text-[10.5px] font-semibold cursor-pointer'
    : 'px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-[10.5px] font-semibold cursor-pointer';

  const sections = [
    {
      key: 'missing-ael',
      caption: '01 · `.ael/` が無い（空状態）',
      node: (
        <StatePanel
          tone="neutral"
          icon={Layers}
          eyebrow="Workspace · AEL"
          title=".ael/ が見つかりません"
          description="この Workspace には AEL Spec がありません。アーキテクチャ図と PR の影響判定は利用できませんが、Issue / PR と ADR の閲覧はそのまま使えます。"
          details={['Search: .ael/ (not found)', 'Diagram area shows onboarding guidance']}
          isDark={isDark}
          compact
          actions={
            <>
              <button type="button" onClick={() => showToast('Opening AEL introduction guide...')} className={btnPrimary}>
                AEL を導入する
              </button>
              <button type="button" onClick={() => showToast('Rescanning workspace...')} className={btnGhost}>
                再スキャン
              </button>
            </>
          }
        />
      ),
    },
    {
      key: 'unsupported-ael',
      caption: '02 · AEL のバージョンがサポート外（エラー）',
      node: (
        <StatePanel
          tone="warning"
          icon={AlertTriangle}
          eyebrow="Workspace · AEL Version"
          title="サポート外の AEL バージョン"
          description="この Workspace の Spec は同梱 CLI より新しい AEL 構文を使っています。版が固定されているため、図を部分的に描かず Workspace 単位のエラーとして表示します。"
          details={['Bundled ael: 0.3.0 (pinned)', 'Workspace requires: ael > 0.3.x', 'Reference: .ael/ael.pins / kcl.mod']}
          isDark={isDark}
          compact
          actions={
            <>
              <button type="button" onClick={() => showToast('Opening Archadia releases...')} className={btnPrimary}>
                Archadia の更新を確認
              </button>
              <button type="button" onClick={() => showToast('Copied ael version details')} className={btnGhost}>
                詳細をコピー
              </button>
            </>
          }
        />
      ),
    },
    {
      key: 'validation-failed',
      caption: '03 · AEL Spec の検証に失敗した（エラー）',
      node: (
        <StatePanel
          tone="error"
          icon={FileSearch}
          eyebrow="Workspace · AEL Validation"
          title="AEL Spec の検証に失敗しました"
          description="ael map --json / ael inspect --all --json の出力を Zod スキーマで検証できませんでした。部分的な図は描画しません。Spec を修正してから再読み込みしてください。"
          details={['$ ael map --json', 'exit code: 1', '.ael/system.k:42: unknown reference component(renderr_fsd)']}
          isDark={isDark}
          compact
          actions={
            <>
              <button type="button" onClick={() => showToast('Retrying ael map --json...')} className={btnPrimary}>
                再読み込み
              </button>
              <button type="button" onClick={() => showToast('Opening ael check output...')} className={btnGhost}>
                CLI 出力を見る
              </button>
            </>
          }
        />
      ),
    },
    {
      key: 'unauthenticated',
      caption: '04 · 未認証（Issue / PR 領域の案内）',
      node: (
        <StatePanel
          tone="warning"
          icon={KeyRound}
          eyebrow="Issue / PR Area · GitHub Auth"
          title="GitHub に未認証です"
          description="Issue / PR を同期するには GitHub 認証が必要です。gh CLI の認証情報を流用するか、Fine-grained PAT を登録してください。公開リポジトリは未認証でも読めますが、1 時間 60 リクエストに制限されます。"
          details={['gh CLI: not logged in / not found', 'PAT: not registered', 'ADR & Architecture diagram: still available']}
          isDark={isDark}
          compact
          actions={
            <>
              <button type="button" onClick={() => onOpenAuth && onOpenAuth()} className={btnPrimary}>
                GitHub 認証画面を開く
              </button>
              <button type="button" onClick={() => showToast('Checking gh auth token...')} className={btnGhost}>
                gh CLI を確認
              </button>
            </>
          }
        />
      ),
    },
    {
      key: 'offline',
      caption: '05 · オフライン（キャッシュ表示 + バナー）',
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
            isDark={isDark}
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
              <span className={`truncate ${textSub}`}>End-to-end streaming AST &amp; .ael/ incremental graph pipeline</span>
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
      caption: '06 · Flow が無い（Data Flow モードの空状態）',
      node: (
        <StatePanel
          tone="neutral"
          icon={Network}
          eyebrow="Diagram · Data Flow Mode"
          title="Flow が定義されていません"
          description="この AEL Spec には Flow エンティティがありません。Architecture モードでは Component と uses の関係を表示できます。Flow を追加すると Data Flow モードで表示されます。"
          details={['ael inspect --all --json', 'flows: []']}
          isDark={isDark}
          compact
          actions={
            <button type="button" onClick={() => showToast('Switching to Architecture mode')} className={btnPrimary}>
              Architecture モードに切り替え
            </button>
          }
        />
      ),
    },
    {
      key: 'non-github-origin',
      caption: '07 · GitHub 以外の origin（Issue / PR 無効）',
      node: (
        <StatePanel
          tone="warning"
          icon={Github}
          eyebrow="Workspace · Remote Origin"
          title="GitHub 以外の origin です"
          description="origin が github.com ではないため、Issue / PR の同期は無効です。ADR とアーキテクチャ図は引き続き利用できます。"
          details={['origin: https://gitlab.example.com/acme/payment-core.git', 'Issue / PR features: disabled', 'Remote fetch: not attempted']}
          isDark={isDark}
          compact
          actions={
            <button type="button" onClick={() => showToast('Opening Workspace remote details...')} className={btnGhost}>
              origin を確認
            </button>
          }
        />
      ),
    },
  ];

  return (
    <div
      className={`fixed inset-0 z-[60] backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 ${
        isDark ? 'bg-black/75' : 'bg-slate-900/45'
      }`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-5xl max-h-[90vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark ? 'bg-[#080C12] border-white/[0.10]' : 'bg-white border-slate-200'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-start justify-between gap-4 shrink-0 ${
            isDark ? 'bg-[#0B1018] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              <span
                className={`text-[9.5px] font-bold uppercase tracking-[0.1em] ${
                  isDark ? 'text-[#BBE9F4]' : 'text-[#2B8B84]'
                }`}
              >
                Design Mock · Empty & Error States
              </span>
            </div>
            <h2 className={`text-[15px] font-bold tracking-[-0.02em] ${textMain}`}>
              空状態・エラー状態カタログ
            </h2>
            <p className={`text-[11px] mt-0.5 ${textSub}`}>
              仕様書 v1.2 と ADR-0001 / ADR-0004 / ADR-0005 / ADR-0006 をもとにした状態表示です。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close (Esc)"
            className={`p-1.5 rounded-lg border cursor-pointer shrink-0 ${
              isDark
                ? 'bg-[#1E293B] hover:bg-[#334155] border-white/10 text-slate-300'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`flex-1 overflow-y-auto px-5 py-5 ${isDark ? 'bg-[#030508]' : 'bg-slate-50/70'}`}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {sections.map((section) => (
              <div key={section.key} className={`rounded-2xl border p-3 space-y-2 ${sectionCls}`}>
                <div className={`text-[10px] font-semibold ${textMain}`}>{section.caption}</div>
                {section.node}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DataFlowEmptyState({ isDark, onSwitchArchitecture }) {
  return (
    <div className="w-full h-full flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <StatePanel
          tone="neutral"
          icon={Network}
          eyebrow="Data Flow モード"
          title="Flow が定義されていません"
          description="この AEL Spec には Flow エンティティがありません。Architecture モードでは Component と uses の関係を表示できます。"
          isDark={isDark}
          compact
          actions={
            <button
              type="button"
              onClick={onSwitchArchitecture}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer hover:brightness-110"
            >
              Architecture モードに切り替え
            </button>
          }
        />
      </div>
    </div>
  );
}

// ============================================================================
// SCREEN 2: FULL WORKSPACE COCKPIT (Spatial Canvas + Split-Pane IDE)
// ============================================================================

function WorkspaceCockpit({
  workspace,
  onGoHome,
  theme,
  onToggleTheme,
  motionEnabled,
  onToggleMotion,
  showToast,
  authScenario,
  onAuthScenarioChange,
  onOpenAuth,
  onOpenStates,
}) {
  const [viewMode, setViewMode] = useState('spatial'); // 'spatial' | 'ide'
  const [diagramMode, setDiagramMode] = useState('dataflow'); // 'architecture' | 'dataflow'
  const [activePrOverlayId, setActivePrOverlayId] = useState('PR-145');
  const [selectedEntity, setSelectedEntity] = useState({ type: 'component', id: 'github-sync' });
  const [components, setComponents] = useState(INITIAL_COMPONENTS);

  const [spatialDrawer, setSpatialDrawer] = useState(null);
  const [adrModalId, setAdrModalId] = useState(null);
  const [isAdrSettingsOpen, setIsAdrSettingsOpen] = useState(false);
  const [adrOverride, setAdrOverride] = useState(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [spatialCam, setSpatialCam] = useState({ x: 40, y: 80, zoom: 0.62 });
  const [ideCam, setIdeCam] = useState({ x: 40, y: 24, zoom: 0.48 });

  const [splitTopPercent, setSplitTopPercent] = useState(50);
  const [isIdeGraphOpen, setIsIdeGraphOpen] = useState(true);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [openTreeGroups, setOpenTreeGroups] = useState({
    components: true,
    prs: true,
    adrs: true,
    issues: true,
  });

  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [isPrMenuOpen, setIsPrMenuOpen] = useState(false);

  const prMenuRef = useRef(null);
  const spatialViewportRef = useRef(null);
  const ideGraphViewportRef = useRef(null);
  const ideRightPaneRef = useRef(null);
  const isResizingRef = useRef(false);

  const isDark = theme === 'dark';
  const activePrOverlay = PULL_REQUESTS.find((p) => p.id === activePrOverlayId) || null;
  const activeModalAdr = ADRS.find((a) => a.id === adrModalId) || null;
  const authChip = getAuthChipMeta(authScenario);
  const effectiveAdrDir = adrOverride || workspace.adrDir || 'docs/adr';
  const modalAdrComponents = activeModalAdr
    ? splitAdrComponents(activeModalAdr, components)
    : { valid: [], unknown: [] };

  useEffect(() => {
    setAdrOverride(null);
  }, [workspace.id]);

  const fitSpatialView = () => {
    if (!spatialViewportRef.current) return;
    const rect = spatialViewportRef.current.getBoundingClientRect();
    const rightReserve = inspectorOpen ? 336 : 32;
    const availW = Math.max(320, rect.width - rightReserve - 48);
    const availH = Math.max(240, rect.height - 140);
    const nextZoom = Math.min(
      1.05,
      Math.max(0.32, Math.min(availW / CANVAS_WIDTH, availH / CANVAS_HEIGHT))
    );
    const x = 24 + (availW - CANVAS_WIDTH * nextZoom) / 2;
    const y = 64 + (availH - CANVAS_HEIGHT * nextZoom) / 2;
    setSpatialCam({ x, y, zoom: nextZoom });
  };

  const fitIdeView = () => {
    if (!ideGraphViewportRef.current) return;
    const rect = ideGraphViewportRef.current.getBoundingClientRect();
    const availW = Math.max(260, rect.width - 48);
    const availH = Math.max(160, rect.height - 32);
    const nextZoom = Math.min(
      0.85,
      Math.max(0.28, Math.min(availW / CANVAS_WIDTH, availH / CANVAS_HEIGHT))
    );
    const x = (rect.width - CANVAS_WIDTH * nextZoom) / 2;
    const y = (rect.height - CANVAS_HEIGHT * nextZoom) / 2;
    setIdeCam({ x, y, zoom: nextZoom });
  };

  const zoomAtCenter = (viewportRef, setCam, delta) => {
    const el = viewportRef.current;
    setCam((prev) => {
      const nextZoom = Math.min(2.2, Math.max(0.25, Number((prev.zoom + delta).toFixed(2))));
      if (!el) return { ...prev, zoom: nextZoom };
      const rect = el.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const ratio = nextZoom / prev.zoom;
      return {
        x: cx - (cx - prev.x) * ratio,
        y: cy - (cy - prev.y) * ratio,
        zoom: nextZoom,
      };
    });
  };

  useEffect(() => {
    if (viewMode === 'spatial') {
      fitSpatialView();
    } else if (isIdeGraphOpen) {
      fitIdeView();
    }
  }, [viewMode, inspectorOpen, isIdeGraphOpen]);

  useEffect(() => {
    const onResize = () => {
      if (viewMode === 'spatial') fitSpatialView();
      else if (isIdeGraphOpen) fitIdeView();
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [viewMode, splitTopPercent, isIdeGraphOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCmdOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        setViewMode((prev) => (prev === 'spatial' ? 'ide' : 'spatial'));
      } else if (e.key === 'Escape') {
        setAdrModalId(null);
        setIsCmdOpen(false);
        setSpatialDrawer(null);
        setIsPrMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isPrMenuOpen) return;
    const handleOutsideClick = (e) => {
      if (prMenuRef.current && !prMenuRef.current.contains(e.target)) {
        setIsPrMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isPrMenuOpen]);

  useEffect(() => {
    const onMove = (e) => {
      if (!isResizingRef.current || !ideRightPaneRef.current) return;
      const rect = ideRightPaneRef.current.getBoundingClientRect();
      const pct = Math.min(72, Math.max(28, ((e.clientY - rect.top) / rect.height) * 100));
      setSplitTopPercent(pct);
    };
    const onUp = () => {
      isResizingRef.current = false;
      setIsDraggingSplit(false);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const { highlightedNodeIds, highlightedEdgeIds, selectedNodeId } = useMemo(() => {
    if (selectedEntity.type === 'component') {
      return {
        selectedNodeId: selectedEntity.id,
        highlightedNodeIds: [selectedEntity.id],
        highlightedEdgeIds: EDGES.filter(
          (e) => e.from === selectedEntity.id || e.to === selectedEntity.id
        ).map((e) => e.id),
      };
    }
    if (selectedEntity.type === 'pr') {
      const pr = PULL_REQUESTS.find((p) => p.id === selectedEntity.id);
      return {
        selectedNodeId: null,
        highlightedNodeIds: pr ? Object.keys(pr.impactedNodes) : [],
        highlightedEdgeIds: pr?.impactedEdges || [],
      };
    }
    if (selectedEntity.type === 'adr') {
      const adr = ADRS.find((a) => a.id === selectedEntity.id);
      return {
        selectedNodeId: null,
        highlightedNodeIds: adr?.impactedComponents || [],
        highlightedEdgeIds: [],
      };
    }
    const iss = ISSUES.find((i) => i.id === selectedEntity.id);
    return {
      selectedNodeId: null,
      highlightedNodeIds: iss?.impactedComponents || [],
      highlightedEdgeIds: [],
    };
  }, [selectedEntity]);

  const handleMoveNode = (id, nextX, nextY) => {
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, x: nextX, y: nextY } : c)));
  };

  const selectComponent = (compId) => {
    setSelectedEntity({ type: 'component', id: compId });
    setInspectorOpen(true);
  };

  const highlightPrOnMap = (prId, targetMode = 'spatial') => {
    const pr = PULL_REQUESTS.find((p) => p.id === prId);
    setActivePrOverlayId(prId);
    if (targetMode === 'spatial') {
      setViewMode('spatial');
      setSpatialDrawer(null);
      if (pr) {
        const first = Object.keys(pr.impactedNodes)[0];
        if (first) setSelectedEntity({ type: 'component', id: first });
      }
      setInspectorOpen(true);
    } else {
      setSelectedEntity({ type: 'pr', id: prId });
      setViewMode('ide');
    }
    showToast(`PR #${pr?.number} impact overlay active`);
  };

  const openInIde = (type, id) => {
    setSelectedEntity({ type, id });
    if (type === 'pr') setActivePrOverlayId(id);
    setViewMode('ide');
  };

  const inspectorNode =
    components.find((c) => c.id === (selectedNodeId || highlightedNodeIds[0])) || components[0];

  const cmdItems = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const list = [
      {
        type: 'NAV',
        id: 'go-home',
        title: 'Return to Home Screen',
        subtitle: 'Back to workspace launcher & hero',
        action: () => onGoHome(),
      },
      {
        type: 'THEME',
        id: 'toggle-theme',
        title: isDark ? 'Switch -> Light Mode' : 'Switch -> Dark Mode',
        subtitle: 'Shortcut: ⌘⇧L',
        action: () => onToggleTheme(),
      },
      {
        type: 'MODE',
        id: 'toggle-mode',
        title: viewMode === 'spatial' ? 'Switch -> Split-Pane IDE' : 'Switch -> Spatial Canvas',
        subtitle: 'Shortcut: ⌘\\',
        action: () => setViewMode((m) => (m === 'spatial' ? 'ide' : 'spatial')),
      },
      ...components.map((c) => ({
        type: 'NODE',
        id: c.id,
        title: c.label,
        subtitle: c.pathGlob,
        action: () => selectComponent(c.id),
      })),
      ...PULL_REQUESTS.map((p) => ({
        type: 'PR',
        id: p.id,
        title: `#${p.number} ${p.title}`,
        subtitle: `${p.branch} (+${p.additions} -${p.deletions})`,
        action: () => highlightPrOnMap(p.id, viewMode),
      })),
      ...ADRS.map((a) => ({
        type: 'ADR',
        id: a.id,
        title: `${a.id} :: ${a.title}`,
        subtitle: a.filePath,
        action: () => openInIde('adr', a.id),
      })),
      ...ISSUES.map((i) => ({
        type: 'ISSUE',
        id: i.id,
        title: `#${i.number} ${i.title}`,
        subtitle: i.labels.join(', '),
        action: () => openInIde('issue', i.id),
      })),
    ];
    if (!q) return list.slice(0, 8);
    return list
      .filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.subtitle.toLowerCase().includes(q) ||
          i.type.toLowerCase().includes(q)
      )
      .slice(0, 9);
  }, [cmdQuery, viewMode, isDark, components]);

  const entityTypeLabel = {
    component: 'component',
    pr: 'pr',
    adr: 'adr',
    issue: 'issue',
  };

  const renderIdeDetailPane = () => {
    const borderCls = isDark ? 'border-white/[0.06]' : 'border-slate-200/80';
    const textMain = isDark ? 'text-[#F0F9FC]' : 'text-slate-900';
    const textSub = isDark ? 'text-[#8FAAB8]' : 'text-slate-500';
    const surfaceCard = isDark
      ? 'bg-[#090D14] border-white/[0.06]'
      : 'bg-slate-50/90 border-slate-200/80';

    if (selectedEntity.type === 'pr') {
      const pr = PULL_REQUESTS.find((p) => p.id === selectedEntity.id) || PULL_REQUESTS[0];
      return (
        <div key={`pr-${pr.id}`} className="max-w-4xl space-y-5 animate-panel-in">
          <div className={`flex flex-wrap items-start justify-between gap-4 pb-4 border-b ${borderCls}`}>
            <div>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <StatusPill status={pr.status} isDark={isDark} />
                <span className={`text-[11px] font-bold tabular-nums-strict ${textSub}`}>
                  PR #{pr.number}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] ${
                    isDark
                      ? 'bg-[#0E141E] border-white/[0.07] text-[#D6EEF5]'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <GitCommit className="w-3 h-3 text-slate-400" />
                  {pr.branch}
                </span>
              </div>
              <h2 className={`text-[15px] font-bold tracking-[-0.02em] ${textMain}`}>{pr.title}</h2>
              <p className={`text-[11px] mt-1 tabular-nums-strict ${textSub}`}>
                @{pr.author} · <span className="text-emerald-500 font-semibold">+{pr.additions}</span>{' '}
                <span className="text-rose-400 font-semibold">-{pr.deletions}</span> · {pr.updatedAt}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => highlightPrOnMap(pr.id, 'spatial')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] border border-white/[0.12] text-[#E8F6FA] text-[11px] font-semibold shadow-sm hover:brightness-110 cursor-pointer active:scale-95 transition-all"
              >
                <Compass className="w-3.5 h-3.5 text-[#BBE9F4]" />
                Highlight on Map -&gt;
              </button>
              <button
                onClick={() => showToast(`Opening ${pr.githubUrl} in browser...`)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-[#0E141E] hover:bg-[#15202E] border-white/[0.08] text-[#E8F6FA]'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                GitHub
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </button>
            </div>
          </div>

          <p className={`text-[12px] leading-relaxed whitespace-pre-line ${isDark ? 'text-[#C2DCE6]' : 'text-slate-600'}`}>
            {pr.summary}
          </p>

          <div className="space-y-3">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-2">
                Changed Files -&gt; .ael/ Nodes ({pr.changedFiles.length})
              </div>
              <div
                className={`rounded-xl border divide-y tabular-nums-strict overflow-hidden ${
                  isDark
                    ? 'bg-[#090D14] border-white/[0.06] divide-white/[0.05]'
                    : 'bg-white border-slate-200/80 divide-slate-100'
                }`}
              >
                {pr.changedFiles.map((f) => {
                  const comp = components.find((c) => c.id === f.componentId);
                  return (
                    <div
                      key={f.path}
                      className={`px-3.5 py-2 flex items-center justify-between gap-3 text-[11px] ${
                        isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileCode className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className={`truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                          {f.path}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-emerald-500 font-semibold">{f.adds}</span>
                        <span className="text-rose-400 font-semibold">{f.dels}</span>
                        <button
                          onClick={() => selectComponent(f.componentId)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                            isDark
                              ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                              : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                          }`}
                        >
                          {comp?.label}
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {pr.unmappedFiles && pr.unmappedFiles.length > 0 && (
              <div>
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-500 mb-2">
                  <AlertTriangle className="w-3 h-3" />
                  Unmapped ({pr.unmappedFiles.length})
                  <span className="normal-case tracking-normal font-normal text-slate-400">
                    · どの Component の owns グロブにも一致しないファイル
                  </span>
                </div>
                <div
                  className={`rounded-xl border divide-y tabular-nums-strict overflow-hidden ${
                    isDark
                      ? 'bg-amber-500/[0.03] border-amber-500/20 divide-amber-500/10'
                      : 'bg-amber-50/40 border-amber-200/80 divide-amber-100'
                  }`}
                >
                  {pr.unmappedFiles.map((f) => (
                    <div
                      key={f.path}
                      className={`px-3.5 py-2 flex items-center justify-between gap-3 text-[11px] ${
                        isDark ? 'hover:bg-amber-500/[0.05]' : 'hover:bg-amber-50/80'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileCode className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className={`truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                          {f.path}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-emerald-500 font-semibold">{f.adds}</span>
                        <span className="text-rose-400 font-semibold">{f.dels}</span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                            isDark
                              ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          Unmapped
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Linked ADRs (route: via impacted Component / referenced in body)
            </div>
            <PrAdrLinkRoutes
              links={resolvePrAdrLinks(pr, ADRS, components)}
              onOpen={(adrId) => setSelectedEntity({ type: 'adr', id: adrId })}
              isDark={isDark}
            />
          </div>
        </div>
      );
    }

    if (selectedEntity.type === 'adr') {
      const adr = ADRS.find((a) => a.id === selectedEntity.id) || ADRS[0];
      const { valid: validComponents, unknown: unknownComponents } = splitAdrComponents(
        adr,
        components
      );
      return (
        <div key={`adr-${adr.id}`} className="max-w-4xl space-y-5 animate-panel-in">
          <div className={`pb-4 border-b ${borderCls}`}>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className={`text-[11px] font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
                {adr.id}
              </span>
              <StatusPill status={adr.status} isDark={isDark} />
              <span className="text-[10.5px] text-slate-400">{adr.filePath}</span>
            </div>
            <h2 className={`text-[15px] font-bold tracking-[-0.02em] ${textMain}`}>{adr.title}</h2>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="text-[10.5px] text-slate-400">Component Links (frontmatter components:):</span>
              {validComponents.map((cid) => {
                const c = components.find((x) => x.id === cid);
                return (
                  <button
                    key={cid}
                    onClick={() => selectComponent(cid)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-medium cursor-pointer ${
                      isDark
                        ? 'bg-[#161E31] hover:bg-indigo-500/20 border-white/10 text-slate-300 hover:text-indigo-300'
                        : 'bg-slate-100 hover:bg-indigo-50 border-slate-200 text-slate-700 hover:text-indigo-700'
                    }`}
                  >
                    <Network className="w-3 h-3" />
                    {c?.label}
                  </button>
                );
              })}
              {unknownComponents.map((cid) => (
                <span
                  key={cid}
                  title="AEL Spec に存在しない component id のためリンクを作成しません"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${
                    isDark
                      ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" />
                  {cid} (unknown id)
                </span>
              ))}
              {adr.relatedPrs.map((prId) => {
                const pr = PULL_REQUESTS.find((p) => p.id === prId);
                return (
                  <button
                    key={prId}
                    onClick={() => openInIde('pr', prId)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold cursor-pointer tabular-nums-strict ${
                      isDark
                        ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                        : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                    }`}
                  >
                    <GitPullRequest className="w-3 h-3" />#{pr?.number}
                  </button>
                );
              })}
            </div>
            {unknownComponents.length > 0 && (
              <div className="mt-3">
                <NoticeBanner
                  tone="warning"
                  icon={AlertTriangle}
                  title="存在しない component id が frontmatter の components: に書かれています"
                  isDark={isDark}
                >
                  {unknownComponents.join(', ')} は AEL Spec に存在しません。リンクは作成せず、警告のみ表示しています。
                  component の名前変更や削除に ADR が追いついているか確認してください（ADR-0005）。
                </NoticeBanner>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-3">
              <div>
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1">
                  Context
                </h3>
                <p className={`text-[12px] leading-relaxed whitespace-pre-line ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {adr.context}
                </p>
              </div>
              <div
                className={`p-3.5 rounded-xl border ${
                  isDark
                    ? 'bg-indigo-500/10 border-indigo-500/25'
                    : 'bg-indigo-50/60 border-indigo-100'
                }`}
              >
                <h3
                  className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-1 ${
                    isDark ? 'text-indigo-300' : 'text-indigo-600'
                  }`}
                >
                  Decision
                </h3>
                <p className={`text-[12px] leading-relaxed whitespace-pre-line ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  {adr.decision}
                </p>
              </div>
            </div>
            <div className={`rounded-xl border p-3.5 ${surfaceCard}`}>
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-2">
                Sequence Diagram (Mermaid)
              </div>
              <SequenceDiagramSVG
                actors={adr.sequenceActors}
                steps={adr.sequenceSteps}
                isDark={isDark}
                motionEnabled={motionEnabled}
              />
            </div>
          </div>
        </div>
      );
    }

    if (selectedEntity.type === 'issue') {
      const iss = ISSUES.find((i) => i.id === selectedEntity.id) || ISSUES[0];
      return (
        <div key={`iss-${iss.id}`} className="max-w-3xl space-y-4 animate-panel-in">
          <div className={`flex items-start justify-between gap-4 pb-4 border-b ${borderCls}`}>
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <StatusPill status={iss.status} isDark={isDark} />
                <span className={`text-[11px] font-bold tabular-nums-strict ${textSub}`}>
                  Issue #{iss.number}
                </span>
                <span className="text-[11px] text-slate-400">@{iss.assignee}</span>
              </div>
              <h2 className={`text-[15px] font-bold tracking-[-0.02em] ${textMain}`}>{iss.title}</h2>
            </div>
            <button
              onClick={() => showToast(`Opening ${iss.githubUrl} in browser...`)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer shrink-0 ${
                isDark
                  ? 'bg-[#161E31] hover:bg-[#1E293B] border-white/10 text-slate-200'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              Open on GitHub
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </button>
          </div>
          <p className={`text-[12px] leading-relaxed whitespace-pre-line break-words ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {iss.description}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {iss.labels.map((l) => (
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
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {iss.linkedPr && (
              <button
                onClick={() => openInIde('pr', iss.linkedPr)}
                className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                    : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                }`}
              >
                Inspect {iss.linkedPr} -&gt;
              </button>
            )}
            {iss.linkedAdr && (
              <button
                onClick={() => setSelectedEntity({ type: 'adr', id: iss.linkedAdr })}
                className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  isDark
                    ? 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-500/30 text-indigo-300'
                    : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700'
                }`}
              >
                Read {iss.linkedAdr} -&gt;
              </button>
            )}
          </div>
        </div>
      );
    }

    const comp = components.find((c) => c.id === selectedEntity.id) || components[0];
    return (
      <div key={`comp-${comp.id}`} className="max-w-4xl space-y-4 animate-panel-in">
        <div className={`flex items-start justify-between gap-4 pb-4 border-b ${borderCls}`}>
          <div className="flex items-center gap-3">
            <span className={`p-2.5 rounded-xl bg-gradient-to-br ${comp.iconGradient} text-white shadow-sm`}>
              <CompIcon type={comp.icon} className="w-5 h-5" />
            </span>
            <div>
              <h2 className={`text-[15px] font-bold tracking-[-0.02em] ${textMain}`}>{comp.label}</h2>
              <p className={`text-[11px] ${textSub}`}>
                {comp.layer} ·{' '}
                <span className={isDark ? 'text-indigo-300' : 'text-indigo-600'}>{comp.pathGlob}</span>
              </p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-semibold ${
              isDark
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            .ael/ verified
          </span>
        </div>

        <p className={`text-[12px] leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          {comp.description}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`p-3.5 rounded-xl border ${surfaceCard}`}>
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-2">
              .ael/ Invariants
            </div>
            <ul className={`space-y-1.5 text-[11px] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {comp.aelInvariants.map((r, i) => (
                <li key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={`p-3.5 rounded-xl border space-y-2.5 ${surfaceCard}`}>
            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Linked ADRs &amp; PRs
            </div>
            <div className="flex flex-wrap gap-1.5">
              {comp.relatedAdrs.map((adrId) => (
                <button
                  key={adrId}
                  onClick={() => setSelectedEntity({ type: 'adr', id: adrId })}
                  className={`px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                    isDark
                      ? 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-500/30 text-indigo-300'
                      : 'bg-white hover:bg-indigo-50 border-slate-200 text-indigo-700'
                  }`}
                >
                  {adrId}
                </button>
              ))}
              {PULL_REQUESTS.filter((p) => Boolean(p.impactedNodes[comp.id])).map((pr) => (
                <button
                  key={pr.id}
                  onClick={() => openInIde('pr', pr.id)}
                  className={`px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer tabular-nums-strict ${
                    isDark
                      ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300'
                      : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                  }`}
                >
                  PR #{pr.number}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const dotGridStyle = {
    backgroundImage: isDark
      ? 'radial-gradient(circle, rgba(187,233,244,0.16) 1px, transparent 1px)'
      : 'radial-gradient(circle, rgba(36,61,120,0.20) 1px, transparent 1px)',
    backgroundSize: '20px 20px',
  };

  return (
    <div
      className={`jb-home-root h-screen w-screen flex flex-col overflow-hidden antialiased select-none transition-colors duration-300 ${
        isDark ? 'bg-[#030508] text-[#F0F9FC]' : 'bg-[#F5F9FB] text-[#0F172A]'
      }`}
    >
      {/* TOP HEADER BAR */}
      <header
        className={`h-12 shrink-0 backdrop-blur-xl border-b px-3.5 flex items-center justify-between gap-2.5 z-40 transition-colors duration-300 ${
          isDark
            ? 'bg-[#05080D]/92 border-white/[0.06] shadow-[0_4px_24px_rgba(0,0,0,0.65)]'
            : 'bg-white/85 border-slate-200/85 shadow-2xs'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onGoHome}
            title="Return to Home Screen"
            className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.07] text-[#C8E4EE]'
                : 'bg-white/90 hover:bg-slate-50 border-slate-200/90 text-slate-700'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Home</span>
          </button>

          <div
            className={`h-8 px-3 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-2 min-w-0 max-w-[280px] transition-colors duration-300 ${
              isDark
                ? 'bg-[#0A0F17] border-white/[0.07] text-[#F0F9FC]'
                : 'bg-white/90 border-slate-200/90 text-slate-900'
            }`}
          >
            <FolderGit2
              className={`w-3.5 h-3.5 shrink-0 ${
                isDark ? 'text-[#BBE9F4]' : 'text-[#2B8B84]'
              }`}
            />
            <span className="truncate">{workspace.name}</span>
            <span className={isDark ? 'text-slate-600' : 'text-slate-300'}>/</span>
            <span
              className={`truncate font-medium ${
                isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
              }`}
            >
              {workspace.branch}
            </span>
          </div>

          <span
            className={`hidden xl:inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-[10px] font-semibold transition-colors duration-300 ${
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

        {/* Center: Sliding Pill Mode Switcher */}
        <div
          className={`relative grid grid-cols-2 p-1 rounded-xl border w-[268px] shrink-0 transition-colors duration-300 ${
            isDark
              ? 'bg-[#080C12] border-white/[0.07]'
              : 'bg-slate-100/90 border-slate-200/90 shadow-inner'
          }`}
        >
          <div
            className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isDark
                ? 'bg-[#121E2C] border-white/[0.10] shadow-sm'
                : 'bg-white border-slate-200/70 shadow-sm'
            }`}
            style={{ transform: viewMode === 'ide' ? 'translateX(100%)' : 'translateX(0%)' }}
          />
          <button
            onClick={() => setViewMode('spatial')}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
              viewMode === 'spatial'
                ? isDark
                  ? 'text-[#BBE9F4]'
                  : 'text-slate-900'
                : isDark
                ? 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Compass className={`w-3.5 h-3.5 ${viewMode === 'spatial' ? 'text-[#2B8B84]' : ''}`} />
            Spatial Canvas
          </button>
          <button
            onClick={() => setViewMode('ide')}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
              viewMode === 'ide'
                ? isDark
                  ? 'text-[#BBE9F4]'
                  : 'text-slate-900'
                : isDark
                ? 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Columns2 className={`w-3.5 h-3.5 ${viewMode === 'ide' ? 'text-[#2B8B84]' : ''}`} />
            Split-Pane IDE
          </button>
        </div>

        {/* Right: ADR Directory, Auth, States, PR Impact Dropdown, Motion Toggle, Light/Dark Switcher, Cmd+K */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsAdrSettingsOpen(true)}
            title={`ADR Directory (${effectiveAdrDir}/)`}
            className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.07] text-[#C8E4EE]'
                : 'bg-white/90 hover:bg-slate-50 border-slate-200/90 text-slate-700'
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-[#2B8B84]" />
            <span className="hidden xl:inline">ADR dir</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            title={
              authChip.preset.activeMethod === 'pat'
                ? 'GitHub Auth: PAT active'
                : authChip.preset.activeMethod === 'gh-cli'
                ? 'GitHub Auth: gh CLI active'
                : 'GitHub Auth: unauthenticated'
            }
            className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              authChip.tone === 'warn'
                ? isDark
                  ? 'bg-amber-500/10 hover:bg-amber-500/15 border-amber-400/30 text-amber-200'
                  : 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900'
                : isDark
                ? 'bg-emerald-500/10 hover:bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700'
            }`}
          >
            {authChip.tone === 'warn' ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden md:inline">{authChip.label}</span>
          </button>

          <button
            type="button"
            onClick={onOpenStates}
            title="Empty & Error States catalog"
            className={`h-8 px-2 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.07] text-[#8FAAB8]'
                : 'bg-white/90 hover:bg-slate-200/60 border-slate-200/90 text-slate-500'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">States</span>
          </button>

          <div ref={prMenuRef} className="hidden lg:flex items-center relative">
            <button
              type="button"
              onClick={() => setIsPrMenuOpen((open) => !open)}
              className={`h-8 pl-2.5 pr-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-2 max-w-[224px] transition-colors duration-200 cursor-pointer ${
                activePrOverlay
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
                  activePrOverlay
                    ? isDark
                      ? 'text-amber-400'
                      : 'text-amber-600'
                    : isDark
                    ? 'text-[#688491]'
                    : 'text-slate-400'
                }`}
              />
              <span className="truncate">
                {activePrOverlay
                  ? `PR #${activePrOverlay.number}: ${activePrOverlay.title}`
                  : 'Impact: None'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                  isPrMenuOpen ? 'rotate-180' : ''
                } ${
                  activePrOverlay
                    ? isDark
                      ? 'text-amber-400/80'
                      : 'text-amber-700/70'
                    : isDark
                    ? 'text-[#688491]'
                    : 'text-slate-400'
                }`}
              />
            </button>

            {isPrMenuOpen && (
              <div
                className={`absolute right-0 top-full mt-1.5 w-80 max-h-96 overflow-y-auto rounded-xl border shadow-2xl z-50 animate-pop-in ${
                  isDark
                    ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePrOverlayId(null);
                      setIsPrMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      !activePrOverlayId
                        ? isDark
                          ? 'bg-[#2B8B84]/20 text-[#BBE9F4]'
                          : 'bg-[#BBE9F4]/35 text-[#243D78]'
                        : isDark
                        ? 'text-[#9AB6C4] hover:bg-white/[0.05] hover:text-[#F0F9FC]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span>Impact: None (Baseline)</span>
                    {!activePrOverlayId && <Check className="w-3.5 h-3.5 text-[#2B8B84] shrink-0" />}
                  </button>

                  <div className={`my-1 h-px ${isDark ? 'bg-white/[0.06]' : 'bg-slate-100'}`} />

                  {PULL_REQUESTS.map((pr) => {
                    const selected = activePrOverlayId === pr.id;
                    return (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => {
                          setActivePrOverlayId(pr.id);
                          setIsPrMenuOpen(false);
                        }}
                        className={`w-full flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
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
                          <div
                            className={`text-[9.5px] mt-0.5 truncate tabular-nums-strict ${
                              isDark ? 'text-[#7D9CA8]' : 'text-slate-500'
                            }`}
                          >
                            {pr.branch} ·{' '}
                            <span className="text-emerald-500">+{pr.additions}</span>{' '}
                            <span className="text-rose-400">-{pr.deletions}</span>
                          </div>
                        </div>
                        {selected && (
                          <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={onToggleMotion}
            title="Toggle Animations"
            className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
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
            <span className="hidden xl:inline">{motionEnabled ? 'Motion' : 'Static'}</span>
          </button>

          <button
            onClick={onToggleTheme}
            title="Toggle Light / Dark Mode (⌘⇧L)"
            className={`relative h-8 w-[62px] p-1 rounded-lg border flex items-center justify-between cursor-pointer transition-colors duration-300 ${
              isDark
                ? 'bg-[#080C12] border-white/[0.07] hover:border-white/[0.16]'
                : 'bg-slate-100 border-slate-200/90 hover:border-[#2B8B84]'
            }`}
          >
            <span
              className={`absolute top-1 bottom-1 left-1 w-[26px] rounded-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDark
                  ? 'translate-x-[26px] bg-[#121E2C] border border-white/[0.10] shadow-xs'
                  : 'translate-x-0 bg-white border border-slate-200/80 shadow-xs'
              }`}
            />
            <span className="relative z-10 w-[26px] flex items-center justify-center">
              <Sun className={`w-3.5 h-3.5 transition-colors ${!isDark ? 'text-amber-500' : 'text-[#5B7785]'}`} />
            </span>
            <span className="relative z-10 w-[26px] flex items-center justify-center">
              <Moon className={`w-3.5 h-3.5 transition-colors ${isDark ? 'text-[#BBE9F4]' : 'text-slate-400'}`} />
            </span>
          </button>

          <button
            onClick={() => setIsCmdOpen(true)}
            className={`h-8 px-2.5 rounded-lg border text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors duration-300 ${
              isDark
                ? 'bg-[#0A0F17] hover:bg-[#111926] border-white/[0.07] text-[#E8F6FA]'
                : 'bg-white/90 hover:bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <Search className="w-3.5 h-3.5 text-[#7D9CA8]" />
            <kbd className="text-[10px] font-semibold">⌘K</kbd>
          </button>
        </div>
      </header>

      {/* MODE 1: SPATIAL CANVAS */}
      {viewMode === 'spatial' && (
        <div
          key="spatial"
          className={`relative flex-1 w-full overflow-hidden ${
            motionEnabled ? 'animate-mode-enter' : ''
          }`}
        >
          <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
            <div
              className={`relative grid grid-cols-2 p-1 rounded-full backdrop-blur-xl border shadow-sm w-[236px] transition-colors duration-300 ${
                isDark
                  ? 'bg-[#080C12]/88 border-white/[0.07] shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
                  : 'bg-white/85 border-slate-200/80'
              }`}
            >
              <div
                className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  diagramMode === 'dataflow'
                    ? 'translate-x-full bg-gradient-to-r from-[#2B8B84] to-[#243D78] border border-white/[0.12] shadow-sm'
                    : isDark
                    ? 'translate-x-0 bg-[#152436] border border-white/[0.10]'
                    : 'translate-x-0 bg-[#243D78]'
                }`}
              />
              <button
                onClick={() => setDiagramMode('architecture')}
                className={`relative z-10 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                  diagramMode === 'architecture'
                    ? 'text-[#E8F6FA]'
                    : isDark
                    ? 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                    : 'text-slate-600'
                }`}
              >
                Architecture
              </button>
              <button
                onClick={() => setDiagramMode('dataflow')}
                className={`relative z-10 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                  diagramMode === 'dataflow'
                    ? 'text-[#E8F6FA]'
                    : isDark
                    ? 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                    : 'text-slate-600'
                }`}
              >
                Data Flow
              </button>
            </div>
          </div>

          {diagramMode === 'dataflow' && workspace.hasFlow === false ? (
            <div className="absolute inset-0 flex items-center justify-center p-6 pb-20">
              <div className="w-full max-w-lg">
                <DataFlowEmptyState
                  isDark={isDark}
                  onSwitchArchitecture={() => setDiagramMode('architecture')}
                />
              </div>
            </div>
          ) : (
            <>
          <div
            className={`absolute bottom-4 left-4 z-20 inline-flex items-center gap-0.5 p-1 rounded-xl backdrop-blur-xl border shadow-sm tabular-nums-strict transition-colors duration-300 ${
              isDark
                ? 'bg-[#080C12]/88 border-white/[0.07] text-[#E8F6FA] shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
                : 'bg-white/85 border-slate-200/80 text-slate-600'
            }`}
          >
            <button
              onClick={() => zoomAtCenter(spatialViewportRef, setSpatialCam, -0.12)}
              className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[10.5px] font-semibold">
              {Math.round(spatialCam.zoom * 100)}%
            </span>
            <button
              onClick={() => zoomAtCenter(spatialViewportRef, setSpatialCam, 0.12)}
              className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <div className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.07]' : 'bg-slate-200'}`} />
            <button
              onClick={fitSpatialView}
              className={`px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                isDark ? 'hover:bg-white/10 text-[#BBE9F4]' : 'hover:bg-slate-100 text-[#2B8B84]'
              }`}
              title="Fit Entire Graph to Viewport"
            >
              Fit View
            </button>
            <button
              onClick={() => {
                setComponents(INITIAL_COMPONENTS);
                fitSpatialView();
              }}
              className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
              title="Reset Node Positions"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <InfiniteCanvas
            camera={spatialCam}
            onChangeCamera={setSpatialCam}
            isDark={isDark}
            motionEnabled={motionEnabled}
            isPrImpactActive={Boolean(activePrOverlay)}
            viewportRef={spatialViewportRef}
          >
            <ArchitectureGraph
              components={components}
              diagramMode={diagramMode}
              activePrOverlay={activePrOverlay}
              highlightedNodeIds={highlightedNodeIds}
              highlightedEdgeIds={highlightedEdgeIds}
              selectedNodeId={selectedNodeId}
              onSelectNode={selectComponent}
              onMoveNode={handleMoveNode}
              zoom={spatialCam.zoom}
              motionEnabled={motionEnabled}
              isDark={isDark}
              draggable
            />
          </InfiniteCanvas>
            </>
          )}

          {inspectorOpen && inspectorNode && (
            <aside
              key={inspectorNode.id}
              className={`absolute top-4 right-4 bottom-20 w-80 z-20 rounded-2xl backdrop-blur-xl border flex flex-col overflow-hidden transition-colors duration-300 ${
                isDark
                  ? 'bg-[#080C12]/92 border-white/[0.07] shadow-[0_18px_48px_rgba(0,0,0,0.75)]'
                  : 'bg-white/90 border-slate-200/80 shadow-[0_16px_40px_rgba(15,23,42,0.1)]'
              } ${motionEnabled ? 'animate-inspector-in' : ''}`}
            >
              <div
                className={`p-4 border-b flex items-start justify-between gap-2 ${
                  isDark ? 'border-white/[0.06] bg-[#0B1018]/80' : 'border-slate-200/70 bg-white/60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`p-2 rounded-xl bg-gradient-to-br ${inspectorNode.iconGradient} text-white shadow-sm`}
                  >
                    <CompIcon type={inspectorNode.icon} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3
                      className={`text-[12px] font-bold tracking-[-0.02em] truncate ${
                        isDark ? 'text-slate-100' : 'text-slate-900'
                      }`}
                    >
                      {inspectorNode.label}
                    </h3>
                    <p className="text-[10px] text-slate-400">{inspectorNode.layer}</p>
                  </div>
                </div>
                <button
                  onClick={() => setInspectorOpen(false)}
                  className={`p-1 rounded-lg cursor-pointer ${
                    isDark
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-white/10'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div>
                  <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
                    .ael/ Boundary &amp; Invariants
                  </div>
                  <div
                    className={`px-2.5 py-1.5 rounded-lg border text-[10.5px] truncate mb-2 ${
                      isDark
                        ? 'bg-[#05080D] border-white/[0.06] text-indigo-300'
                        : 'bg-slate-50 border-slate-200/80 text-indigo-700'
                    }`}
                  >
                    {inspectorNode.pathGlob}
                  </div>
                  <ul className={`space-y-1 text-[10.5px] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {inspectorNode.aelInvariants.map((inv, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span className="truncate">{inv}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {activePrOverlay && activePrOverlay.impactedNodes[inspectorNode.id] && (
                  <div>
                    <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-amber-500 mb-1.5">
                      PR #{activePrOverlay.number} Touched Files
                    </div>
                    <div className="space-y-1">
                      {activePrOverlay.changedFiles
                        .filter((f) => f.componentId === inspectorNode.id)
                        .map((f) => (
                          <div
                            key={f.path}
                            className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[10px] tabular-nums-strict ${
                              isDark
                                ? 'bg-amber-500/[0.08] border-amber-500/[0.16] text-slate-200'
                                : 'bg-amber-50/80 border-amber-200/80 text-slate-800'
                            }`}
                          >
                            <span className="truncate">{f.path.split('/').pop()}</span>
                            <span
                              className={`shrink-0 font-semibold ${
                                isDark ? 'text-amber-300' : 'text-amber-800'
                              }`}
                            >
                              {f.adds} {f.dels}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {activePrOverlay &&
                  activePrOverlay.unmappedFiles &&
                  activePrOverlay.unmappedFiles.length > 0 && (
                    <div>
                      <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-amber-500 mb-1.5 flex items-center gap-1.5">
                        <AlertTriangle className="w-3 h-3" />
                        Unmapped
                      </div>
                      <div className="space-y-1">
                        {activePrOverlay.unmappedFiles.map((f) => (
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
                            <span
                              className={`shrink-0 font-semibold ${
                                isDark ? 'text-amber-300' : 'text-amber-800'
                              }`}
                            >
                              {f.adds} {f.dels}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className={`text-[9.5px] mt-1.5 leading-relaxed ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
                        PR #{activePrOverlay.number} の変更ファイルのうち、どの Component の owns グロブにも一致しないもの。
                      </div>
                    </div>
                  )}

                <div>
                  <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5 flex items-center justify-between">
                    <span>Linked ADRs</span>
                    <span className="text-[8.5px] font-normal normal-case tracking-normal text-slate-400">
                      Click for modal
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {inspectorNode.relatedAdrs.map((adrId) => {
                      const adr = ADRS.find((a) => a.id === adrId);
                      if (!adr) return null;
                      return (
                        <button
                          key={adr.id}
                          onClick={() => setAdrModalId(adr.id)}
                          className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer group ${
                            isDark
                              ? 'bg-white/[0.025] hover:bg-indigo-500/12 border-white/[0.06] hover:border-indigo-400/35'
                              : 'bg-white/80 hover:bg-indigo-50/70 border-slate-200/80 hover:border-indigo-300'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-0.5">
                            <span
                              className={`text-[10.5px] font-bold ${
                                isDark ? 'text-indigo-400' : 'text-indigo-600'
                              }`}
                            >
                              {adr.id}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[9px] text-slate-400 group-hover:text-indigo-500 transition-colors">
                              <Eye className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                              <ChevronRight className="w-3 h-3" />
                            </span>
                          </div>
                          <div
                            className={`text-[11px] truncate ${
                              isDark ? 'text-slate-200' : 'text-slate-800'
                            }`}
                          >
                            {adr.title}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 mb-1.5">
                    Linked PRs
                  </div>
                  <div className="space-y-1.5">
                    {PULL_REQUESTS.filter((p) => Boolean(p.impactedNodes[inspectorNode.id])).map(
                      (pr) => (
                        <button
                          key={pr.id}
                          onClick={() => openInIde('pr', pr.id)}
                          className={`w-full text-left p-2 rounded-xl border transition-colors cursor-pointer ${
                            isDark
                              ? 'bg-amber-500/[0.08] hover:bg-amber-500/14 border-amber-500/[0.16]'
                              : 'bg-amber-50/60 hover:bg-amber-50 border-amber-200/80'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10.5px] tabular-nums-strict">
                            <span
                              className={`font-bold ${isDark ? 'text-amber-300' : 'text-amber-800'}`}
                            >
                              PR #{pr.number}
                            </span>
                            <span className={isDark ? 'text-amber-200/80' : 'text-amber-700'}>
                              +{pr.impactedNodes[inspectorNode.id].additions} -
                              {pr.impactedNodes[inspectorNode.id].deletions}
                            </span>
                          </div>
                          <div
                            className={`text-[11px] truncate ${
                              isDark ? 'text-slate-200' : 'text-slate-800'
                            }`}
                          >
                            {pr.title}
                          </div>
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>

              <div
                className={`p-3 border-t ${
                  isDark ? 'border-white/[0.06] bg-[#0B1018]/80' : 'border-slate-200/70 bg-white/60'
                }`}
              >
                <button
                  onClick={() => openInIde('component', inspectorNode.id)}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-[#2B8B84] to-[#243D78] border border-white/[0.12] text-[#E8F6FA] text-[11px] font-semibold shadow-sm hover:brightness-110 cursor-pointer active:scale-[0.98] transition-all"
                >
                  Open in Split-Pane IDE -&gt;
                </button>
              </div>
            </aside>
          )}

          {spatialDrawer && (
            <div
              key={spatialDrawer}
              className={`absolute inset-x-4 bottom-20 z-30 max-w-2xl mx-auto rounded-2xl backdrop-blur-xl border overflow-hidden max-h-[56%] flex flex-col transition-colors duration-300 ${
                isDark
                  ? 'bg-[#080C12]/96 border-white/[0.08] shadow-[0_24px_64px_rgba(0,0,0,0.8)]'
                  : 'bg-white/94 border-slate-200/90 shadow-[0_24px_60px_rgba(15,23,42,0.16)]'
              } ${motionEnabled ? 'animate-drawer-in' : ''}`}
            >
              <div
                className={`px-4 py-3 border-b flex items-center justify-between ${
                  isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200/70 bg-slate-50/80'
                }`}
              >
                <span
                  className={`text-[11.5px] font-bold uppercase tracking-wider ${
                    isDark ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  {spatialDrawer === 'prs'
                    ? `Pull Requests (${PULL_REQUESTS.length})`
                    : spatialDrawer === 'adrs'
                    ? `ADRs (${ADRS.length}) · ${effectiveAdrDir}/`
                    : `Issues (${ISSUES.length})`}
                </span>
                <div className="flex items-center gap-1.5">
                  {spatialDrawer === 'adrs' && (
                    <button
                      type="button"
                      onClick={() => setIsAdrSettingsOpen(true)}
                      title="ADR Directory settings"
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                        isDark
                          ? 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-slate-300'
                          : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
                      }`}
                    >
                      <Settings className="w-3 h-3 text-[#2B8B84]" />
                      ADR dir
                    </button>
                  )}
                  <button
                    onClick={() => setSpatialDrawer(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 overflow-y-auto space-y-2.5">
                {(spatialDrawer === 'prs' || spatialDrawer === 'issues') &&
                authChip.tone === 'warn' ? (
                  <StatePanel
                    tone="warning"
                    icon={KeyRound}
                    eyebrow="Issue / PR Area · GitHub Auth"
                    title="GitHub に未認証です"
                    description="Issue / PR を同期するには GitHub 認証が必要です。gh CLI の認証情報を流用するか、Fine-grained PAT を登録してください。公開リポジトリは未認証でも読めますが、1 時間 60 リクエストに制限されます。"
                    details={[
                      authChip.preset.gh.installed
                        ? 'gh CLI: installed · not logged in'
                        : 'gh CLI: not found',
                      'PAT: not registered',
                    ]}
                    isDark={isDark}
                    compact
                    actions={
                      <button
                        type="button"
                        onClick={() => {
                          setSpatialDrawer(null);
                          if (onOpenAuth) onOpenAuth();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] text-[10.5px] font-semibold cursor-pointer hover:brightness-110"
                      >
                        GitHub 認証画面を開く
                      </button>
                    }
                  />
                ) : (
                <>
                {spatialDrawer === 'prs' &&
                  PULL_REQUESTS.map((pr, idx) => (
                    <div
                      key={pr.id}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      className={`${
                        motionEnabled ? 'animate-stagger-item' : ''
                      } p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isDark
                          ? 'border-white/10 bg-[#161E31]/80'
                          : 'border-slate-200/90 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1 tabular-nums-strict">
                          <StatusPill status={pr.status} isDark={isDark} />
                          <span className={`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            #{pr.number}
                          </span>
                          <span
                            className={`text-[11.5px] font-semibold truncate ${
                              isDark ? 'text-slate-100' : 'text-slate-900'
                            }`}
                          >
                            {pr.title}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-400 truncate tabular-nums-strict">
                          {pr.branch} ·{' '}
                          <span className="text-emerald-500 font-semibold">+{pr.additions}</span>{' '}
                          <span className="text-rose-400 font-semibold">-{pr.deletions}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => highlightPrOnMap(pr.id, 'spatial')}
                          className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-rose-500 text-white text-[10.5px] font-semibold cursor-pointer"
                        >
                          Highlight on Map
                        </button>
                        <button
                          onClick={() => openInIde('pr', pr.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                            isDark
                              ? 'bg-white/10 hover:bg-white/15 text-slate-200'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          Split-Pane
                        </button>
                      </div>
                    </div>
                  ))}

                {spatialDrawer === 'adrs' &&
                  ADRS.map((adr, idx) => (
                    <div
                      key={adr.id}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      className={`${
                        motionEnabled ? 'animate-stagger-item' : ''
                      } p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isDark
                          ? 'border-white/10 bg-[#161E31]/80'
                          : 'border-slate-200/90 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-[11px] font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
                            {adr.id}
                          </span>
                          <StatusPill status={adr.status} isDark={isDark} />
                          <span
                            className={`text-[11.5px] font-semibold truncate ${
                              isDark ? 'text-slate-100' : 'text-slate-900'
                            }`}
                          >
                            {adr.title}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-400 truncate">{adr.filePath}</div>
                        {(() => {
                          const unknown = splitAdrComponents(adr, components).unknown;
                          if (unknown.length === 0) return null;
                          return (
                            <div className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[9.5px] font-semibold bg-amber-50 border-amber-200 text-amber-900">
                              <AlertTriangle className="w-3 h-3" />
                              Unknown component id: {unknown.join(', ')}
                            </div>
                          );
                        })()}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => {
                            setAdrModalId(adr.id);
                            setSpatialDrawer(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-white text-[10.5px] font-semibold cursor-pointer shadow-xs hover:brightness-110"
                        >
                          <Eye className="w-3 h-3" />
                          Open Modal
                        </button>
                        <button
                          onClick={() => openInIde('adr', adr.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                            isDark
                              ? 'bg-white/10 hover:bg-white/15 text-slate-200'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          Split-Pane
                        </button>
                      </div>
                    </div>
                  ))}

                {spatialDrawer === 'issues' &&
                  ISSUES.map((iss, idx) => (
                    <div
                      key={iss.id}
                      style={{ animationDelay: `${idx * 35}ms` }}
                      className={`${
                        motionEnabled ? 'animate-stagger-item' : ''
                      } p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        isDark
                          ? 'border-white/10 bg-[#161E31]/80'
                          : 'border-slate-200/90 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 tabular-nums-strict">
                        <CircleDot className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                        <span className="text-[11px] font-bold text-slate-400">#{iss.number}</span>
                        <span
                          className={`text-[11.5px] font-medium truncate ${
                            isDark ? 'text-slate-100' : 'text-slate-900'
                          }`}
                        >
                          {iss.title}
                        </span>
                      </div>
                      <button
                        onClick={() => openInIde('issue', iss.id)}
                        className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                          isDark
                            ? 'bg-white/10 hover:bg-white/15 text-slate-200'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        Split-Pane
                      </button>
                    </div>
                  ))}
                </>
                )}
              </div>
            </div>
          )}

          <div
            className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 p-1.5 rounded-2xl backdrop-blur-xl border transition-colors duration-300 ${
              isDark
                ? 'bg-[#080C12]/92 border-white/[0.08] shadow-[0_12px_40px_rgba(0,0,0,0.75)]'
                : 'bg-white/88 border-slate-200/90 shadow-[0_12px_36px_rgba(15,23,42,0.12)]'
            }`}
          >
            {[
              { id: 'prs', label: 'PRs', icon: GitPullRequest, count: PULL_REQUESTS.length },
              { id: 'adrs', label: 'ADRs', icon: FileText, count: ADRS.length },
              { id: 'issues', label: 'Issues', icon: CircleDot, count: ISSUES.length },
            ].map((item) => {
              const Icon = item.icon;
              const active = spatialDrawer === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSpatialDrawer(active ? null : item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer tabular-nums-strict ${
                    active
                      ? isDark
                        ? 'bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] border border-white/[0.14] shadow-sm'
                        : 'bg-[#243D78] text-white shadow-sm'
                      : isDark
                      ? 'text-[#94B3BF] hover:bg-[#142334] hover:text-[#BBE9F4]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[9.5px] ${
                      active
                        ? 'bg-white/20 text-white'
                        : isDark
                        ? 'bg-white/10 text-slate-300'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 2: SPLIT-PANE IDE WORKBENCH */}
      {viewMode === 'ide' && (
        <div
          key="ide"
          className={`flex-1 flex min-h-0 overflow-hidden transition-colors duration-300 ${
            isDark ? 'bg-[#030508]' : 'bg-[#F5F9FB]'
          } ${motionEnabled ? 'animate-mode-enter' : ''}`}
        >
          <aside
            className={`w-72 shrink-0 border-r backdrop-blur-xl flex flex-col min-h-0 overflow-hidden transition-colors duration-300 ${
              isDark
                ? 'bg-[#06090E] border-white/[0.06]'
                : 'bg-white/85 border-slate-200/80'
            }`}
          >
            <div
              className={`h-10 px-3.5 border-b flex items-center justify-between gap-2 shrink-0 ${
                isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200/70 bg-slate-50/70'
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 shrink-0">
                Workspace Explorer
              </span>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded truncate max-w-[110px] ${
                  isDark ? 'bg-white/5 text-slate-300' : 'bg-slate-200/70 text-slate-600'
                }`}
              >
                {workspace.branch}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-3 text-[11px]">
              <div>
                <button
                  onClick={() => setOpenTreeGroups((g) => ({ ...g, components: !g.components }))}
                  className="w-full flex items-center justify-between px-1.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 hover:text-indigo-500 cursor-pointer"
                >
                  <span className="flex items-center gap-1">
                    {openTreeGroups.components ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                    Components (.ael/)
                  </span>
                  <span className="tabular-nums-strict">{components.length}</span>
                </button>
                {openTreeGroups.components && (
                  <div className="mt-1 space-y-0.5 pl-1.5">
                    {components.map((comp) => {
                      const active =
                        selectedEntity.type === 'component' && selectedEntity.id === comp.id;
                      const impacted = Boolean(activePrOverlay?.impactedNodes[comp.id]);
                      return (
                        <button
                          key={comp.id}
                          onClick={() => setSelectedEntity({ type: 'component', id: comp.id })}
                          className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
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
                                impacted
                                  ? 'text-amber-500'
                                  : active
                                  ? isDark
                                    ? 'text-indigo-300'
                                    : 'text-indigo-600'
                                  : 'text-slate-400'
                              }`}
                            />
                            <span className="truncate">{comp.label}</span>
                          </span>
                          {impacted && (
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => setOpenTreeGroups((g) => ({ ...g, prs: !g.prs }))}
                  className="w-full flex items-center justify-between px-1.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 hover:text-indigo-500 cursor-pointer"
                >
                  <span className="flex items-center gap-1">
                    {openTreeGroups.prs ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                    Pull Requests
                  </span>
                  <span className="tabular-nums-strict">{PULL_REQUESTS.length}</span>
                </button>
                {openTreeGroups.prs && (
                  <div className="mt-1 space-y-0.5 pl-1.5">
                    {PULL_REQUESTS.map((pr) => {
                      const active = selectedEntity.type === 'pr' && selectedEntity.id === pr.id;
                      return (
                        <button
                          key={pr.id}
                          onClick={() => {
                            setSelectedEntity({ type: 'pr', id: pr.id });
                            setActivePrOverlayId(pr.id);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                            active
                              ? isDark
                                ? 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                                : 'bg-amber-50 text-amber-900 border border-amber-200/80 font-semibold'
                              : isDark
                              ? 'text-slate-300 hover:bg-white/5 border border-transparent'
                              : 'text-slate-700 hover:bg-slate-100/80 border border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <GitPullRequest className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span className="text-[10px] text-slate-400 tabular-nums-strict">
                              #{pr.number}
                            </span>
                            <span className="truncate">{pr.title}</span>
                          </span>
                          <span className="text-[9.5px] text-emerald-500 shrink-0 tabular-nums-strict">
                            +{pr.additions}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => setOpenTreeGroups((g) => ({ ...g, adrs: !g.adrs }))}
                  className="w-full flex items-center justify-between px-1.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 hover:text-indigo-500 cursor-pointer"
                >
                  <span className="flex items-center gap-1">
                    {openTreeGroups.adrs ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                    ADRs ({effectiveAdrDir}/)
                  </span>
                  <span className="tabular-nums-strict">{ADRS.length}</span>
                </button>
                {openTreeGroups.adrs && (
                  <div className="mt-1 space-y-0.5 pl-1.5">
                    {ADRS.map((adr) => {
                      const active = selectedEntity.type === 'adr' && selectedEntity.id === adr.id;
                      const unknown = splitAdrComponents(adr, components).unknown;
                      return (
                        <button
                          key={adr.id}
                          onClick={() => setSelectedEntity({ type: 'adr', id: adr.id })}
                          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                            active
                              ? isDark
                                ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30'
                                : 'bg-indigo-50 text-indigo-700 border border-indigo-200/80 font-semibold'
                              : isDark
                              ? 'text-slate-300 hover:bg-white/5 border border-transparent'
                              : 'text-slate-700 hover:bg-slate-100/80 border border-transparent'
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          <span className="text-[10px] font-bold shrink-0">{adr.id}</span>
                          <span className="truncate text-slate-400">{adr.title}</span>
                          {unknown.length > 0 && (
                            <span
                              title={`Unknown component id: ${unknown.join(', ')}`}
                              className="ml-auto shrink-0 text-amber-500"
                            >
                              <AlertTriangle className="w-3 h-3" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => setOpenTreeGroups((g) => ({ ...g, issues: !g.issues }))}
                  className="w-full flex items-center justify-between px-1.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 hover:text-indigo-500 cursor-pointer"
                >
                  <span className="flex items-center gap-1">
                    {openTreeGroups.issues ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                    Issues
                  </span>
                  <span className="tabular-nums-strict">{ISSUES.length}</span>
                </button>
                {openTreeGroups.issues && (
                  <div className="mt-1 space-y-0.5 pl-1.5">
                    {ISSUES.map((iss) => {
                      const active =
                        selectedEntity.type === 'issue' && selectedEntity.id === iss.id;
                      return (
                        <button
                          key={iss.id}
                          onClick={() => setSelectedEntity({ type: 'issue', id: iss.id })}
                          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                            active
                              ? isDark
                                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-semibold'
                              : isDark
                              ? 'text-slate-300 hover:bg-white/5 border border-transparent'
                              : 'text-slate-700 hover:bg-slate-100/80 border border-transparent'
                          }`}
                        >
                          <CircleDot className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="text-[10px] text-slate-400 tabular-nums-strict">
                            #{iss.number}
                          </span>
                          <span className="truncate">{iss.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </aside>

          <div
            ref={ideRightPaneRef}
            className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden"
          >
            {isIdeGraphOpen && (
              <div
                style={{ height: `${splitTopPercent}%` }}
                className={`relative shrink-0 flex flex-col min-h-0 overflow-hidden transition-colors duration-300 ${
                  isDark ? 'bg-[#030508]' : 'bg-[#F5F9FB]'
                }`}
              >
                <div
                  className={`relative z-20 h-10 px-3.5 border-b backdrop-blur-md flex items-center justify-between gap-2 shrink-0 ${
                    isDark
                      ? 'bg-[#06090E]/92 border-white/[0.06]'
                      : 'bg-white/85 border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`inline-flex p-0.5 rounded-lg border text-[10.5px] ${
                        isDark
                          ? 'bg-[#060B10] border-white/[0.07]'
                          : 'bg-slate-100 border-slate-200/80'
                      }`}
                    >
                      <button
                        onClick={() => setDiagramMode('architecture')}
                        className={`px-2.5 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                          diagramMode === 'architecture'
                            ? isDark
                              ? 'bg-[#142334] text-[#BBE9F4]'
                              : 'bg-white text-slate-900 shadow-2xs'
                            : 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                        }`}
                      >
                        Architecture
                      </button>
                      <button
                        onClick={() => setDiagramMode('dataflow')}
                        className={`px-2.5 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                          diagramMode === 'dataflow'
                            ? 'bg-gradient-to-r from-[#2B8B84] to-[#243D78] text-[#E8F6FA] shadow-2xs'
                            : 'text-[#7D9CA8] hover:text-[#E8F6FA]'
                        }`}
                      >
                        Data Flow
                      </button>
                    </div>

                    {activePrOverlay && (
                      <span
                        className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold tabular-nums-strict ${
                          isDark
                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        <GitPullRequest className="w-3 h-3" />
                        PR #{activePrOverlay.number} Overlay
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setViewMode('spatial')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-[#161E31] hover:bg-[#1E293B] border-white/10 text-slate-200'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <Maximize2 className="w-3 h-3 text-indigo-500" />
                      <span className="hidden sm:inline">Maximize to Spatial</span>
                    </button>

                    <button
                      onClick={() => setIsIdeGraphOpen(false)}
                      title="Collapse graph pane to focus on Detail Viewer"
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-semibold transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-[#0A0F17] hover:bg-white/10 border-white/[0.08] text-[#9AB6C4] hover:text-[#F0F9FC]'
                          : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">Hide</span>
                    </button>
                  </div>
                </div>

                <div className="relative flex-1 min-h-0 overflow-hidden">
                  {diagramMode === 'dataflow' && workspace.hasFlow === false ? (
                    <DataFlowEmptyState
                      isDark={isDark}
                      onSwitchArchitecture={() => setDiagramMode('architecture')}
                    />
                  ) : (
                  <>
                  <InfiniteCanvas
                    camera={ideCam}
                    onChangeCamera={setIdeCam}
                    isDark={isDark}
                    motionEnabled={motionEnabled}
                    isPrImpactActive={Boolean(activePrOverlay)}
                    viewportRef={ideGraphViewportRef}
                  >
                    <ArchitectureGraph
                      components={components}
                      diagramMode={diagramMode}
                      activePrOverlay={activePrOverlay}
                      highlightedNodeIds={highlightedNodeIds}
                      highlightedEdgeIds={highlightedEdgeIds}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={(id) => setSelectedEntity({ type: 'component', id })}
                      zoom={ideCam.zoom}
                      compact
                      motionEnabled={motionEnabled}
                      isDark={isDark}
                    />
                  </InfiniteCanvas>

                  {/* Compact IDE Graph Zoom & Fit Overlay */}
                  <div
                    className={`absolute bottom-3 right-3 z-20 inline-flex items-center gap-0.5 p-1 rounded-lg backdrop-blur-xl border shadow-sm tabular-nums-strict ${
                      isDark
                        ? 'bg-[#080C12]/88 border-white/[0.07] text-[#D8EEF5]'
                        : 'bg-white/85 border-slate-200/80 text-slate-600'
                    }`}
                  >
                    <button
                      onClick={() => zoomAtCenter(ideGraphViewportRef, setIdeCam, -0.1)}
                      className={`p-1 rounded cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3 h-3" />
                    </button>
                    <span className="px-1.5 text-[10px] font-semibold">
                      {Math.round(ideCam.zoom * 100)}%
                    </span>
                    <button
                      onClick={() => zoomAtCenter(ideGraphViewportRef, setIdeCam, 0.1)}
                      className={`p-1 rounded cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3 h-3" />
                    </button>
                    <button
                      onClick={fitIdeView}
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                        isDark ? 'hover:bg-white/10 text-[#BBE9F4]' : 'hover:bg-slate-100 text-[#2B8B84]'
                      }`}
                    >
                      Fit
                    </button>
                  </div>
                  </>
                  )}
                </div>
              </div>
            )}

            <div
              onMouseDown={() => {
                if (!isIdeGraphOpen) return;
                isResizingRef.current = true;
                setIsDraggingSplit(true);
              }}
              className={`shrink-0 px-3.5 border-b flex items-center justify-between select-none transition-colors ${
                isIdeGraphOpen ? 'h-7 border-t cursor-row-resize' : 'h-10 cursor-default'
              } ${
                isDraggingSplit
                  ? isDark
                    ? 'bg-[#2B8B84]/25 border-[#BBE9F4]/30'
                    : 'bg-indigo-50 border-indigo-300'
                  : isDark
                  ? 'bg-[#080C12] border-white/[0.06] hover:bg-[#0E1520]'
                  : 'bg-slate-100/90 border-slate-200/90 hover:bg-slate-200/60'
              }`}
            >
              <div className="flex items-center gap-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                <span>Detail Viewer</span>
                <span className="text-indigo-400">
                  :: {entityTypeLabel[selectedEntity.type] || selectedEntity.type}
                </span>
                {!isIdeGraphOpen && (
                  <button
                    onClick={() => setIsIdeGraphOpen(true)}
                    className={`ml-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold normal-case tracking-normal transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-[#2B8B84]/20 hover:bg-[#2B8B84]/30 border-[#BBE9F4]/25 text-[#BBE9F4]'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-[#243D78] shadow-2xs'
                    }`}
                  >
                    <Network className="w-3 h-3 text-[#2B8B84]" />
                    <span>Show Graph</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                )}
              </div>

              {isIdeGraphOpen ? (
                <GripHorizontal className="w-4 h-4 text-slate-400" />
              ) : (
                <span />
              )}

              <div
                className="flex items-center gap-1 tabular-nums-strict"
                onMouseDown={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => setIsIdeGraphOpen(false)}
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer transition-colors ${
                    !isIdeGraphOpen
                      ? isDark
                        ? 'bg-[#2B8B84]/30 text-[#BBE9F4]'
                        : 'bg-white text-[#243D78] shadow-2xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Detail only (collapse graph)"
                >
                  0/100
                </button>
                {[
                  { label: '30/70', pct: 32 },
                  { label: '50/50', pct: 50 },
                  { label: '70/30', pct: 68 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => {
                      setIsIdeGraphOpen(true);
                      setSplitTopPercent(preset.pct);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer transition-colors ${
                      isIdeGraphOpen && Math.abs(splitTopPercent - preset.pct) < 5
                        ? isDark
                          ? 'bg-indigo-500/25 text-indigo-300'
                          : 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`flex-1 min-h-0 overflow-y-auto p-5 transition-colors duration-300 ${
                isDark ? 'bg-[#06090E]' : 'bg-white'
              }`}
            >
              {renderIdeDetailPane()}
            </div>
          </div>
        </div>
      )}

      {/* ADR DETAIL MODAL */}
      {activeModalAdr && (
        <div
          className={`fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 ${
            isDark ? 'bg-black/75' : 'bg-slate-900/45'
          }`}
          onClick={() => setAdrModalId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-3xl max-h-[86vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden transition-colors duration-300 ${
              isDark ? 'bg-[#080C12] border-white/[0.10]' : 'bg-white border-slate-200'
            } ${motionEnabled ? 'animate-drawer-in' : ''}`}
          >
            <div
              className={`px-6 py-4 border-b flex items-start justify-between gap-4 shrink-0 ${
                isDark ? 'bg-[#0B1018] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${
                      isDark
                        ? 'bg-indigo-500/15 border-indigo-400/30 text-indigo-300'
                        : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                    }`}
                  >
                    {activeModalAdr.id}
                  </span>
                  <StatusPill status={activeModalAdr.status} isDark={isDark} />
                  <span
                    className={`text-[10.5px] tabular-nums-strict ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {activeModalAdr.date} · {activeModalAdr.filePath}
                  </span>
                </div>
                <h2
                  className={`text-[15px] font-bold tracking-[-0.02em] leading-snug ${
                    isDark ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  {activeModalAdr.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    const id = activeModalAdr.id;
                    setAdrModalId(null);
                    openInIde('adr', id);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#2B8B84] to-[#243D78] border border-[#BBE9F4]/25 text-[#E8F6FA] text-[10.5px] font-semibold shadow-sm hover:brightness-110 cursor-pointer active:scale-95 transition-all"
                >
                  <Columns2 className="w-3.5 h-3.5 text-[#BBE9F4]" />
                  Open in Split-Pane IDE
                </button>
                <button
                  onClick={() => setAdrModalId(null)}
                  title="Close (Esc)"
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-[#1E293B] hover:bg-[#334155] border-white/10 text-slate-300 hover:text-white'
                      : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className={`flex-1 overflow-y-auto px-6 py-5 space-y-5 ${
                isDark ? 'bg-[#030508]' : 'bg-slate-50/70'
              }`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className={`p-4 rounded-xl border ${
                    isDark ? 'bg-[#0A0F17] border-white/[0.06]' : 'bg-white border-slate-200'
                  }`}
                >
                  <h3
                    className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-1.5 ${
                      isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
                    }`}
                  >
                    Context
                  </h3>
                  <p
                    className={`text-[11.5px] leading-relaxed ${
                      isDark ? 'text-[#D6EEF5]' : 'text-slate-700'
                    }`}
                  >
                    {activeModalAdr.context}
                  </p>
                </div>

                <div
                  className={`p-4 rounded-xl border ${
                    isDark
                      ? 'bg-[#2B8B84]/12 border-[#2B8B84]/35'
                      : 'bg-[#BBE9F4]/25 border-[#2B8B84]/30'
                  }`}
                >
                  <h3
                    className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-1.5 ${
                      isDark ? 'text-[#BBE9F4]' : 'text-[#243D78]'
                    }`}
                  >
                    Decision
                  </h3>
                  <p
                    className={`text-[11.5px] leading-relaxed ${
                      isDark ? 'text-[#F0F9FC]' : 'text-slate-800'
                    }`}
                  >
                    {activeModalAdr.decision}
                  </p>
                </div>
              </div>

              <div
                className={`p-4 rounded-xl border ${
                  isDark ? 'bg-[#0A0F17] border-white/[0.06]' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3
                    className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Sequence Diagram (Mermaid)
                  </h3>
                  <span className={`text-[9.5px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Rendered from Markdown
                  </span>
                </div>
                <SequenceDiagramSVG
                  actors={activeModalAdr.sequenceActors}
                  steps={activeModalAdr.sequenceSteps}
                  isDark={isDark}
                  motionEnabled={motionEnabled}
                />
              </div>

              {activeModalAdr.consequences && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div
                    className={`p-4 rounded-xl border ${
                      isDark
                        ? 'bg-emerald-500/10 border-emerald-500/25'
                        : 'bg-emerald-50/80 border-emerald-200'
                    }`}
                  >
                    <h3
                      className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-2 ${
                        isDark ? 'text-emerald-300' : 'text-emerald-700'
                      }`}
                    >
                      Positive Outcomes
                    </h3>
                    <ul
                      className={`space-y-1.5 text-[11px] leading-relaxed ${
                        isDark ? 'text-slate-200' : 'text-slate-700'
                      }`}
                    >
                      {activeModalAdr.consequences.positive.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className={`p-4 rounded-xl border ${
                      isDark
                        ? 'bg-amber-500/10 border-amber-500/25'
                        : 'bg-amber-50/80 border-amber-200'
                    }`}
                  >
                    <h3
                      className={`text-[10px] font-semibold uppercase tracking-[0.08em] mb-2 ${
                        isDark ? 'text-amber-300' : 'text-amber-800'
                      }`}
                    >
                      Trade-offs &amp; Mitigations
                    </h3>
                    <ul
                      className={`space-y-1.5 text-[11px] leading-relaxed ${
                        isDark ? 'text-slate-200' : 'text-slate-700'
                      }`}
                    >
                      {activeModalAdr.consequences.tradeoffs.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            <div
              className={`px-6 py-3.5 border-t flex flex-wrap items-center justify-between gap-3 shrink-0 ${
                isDark ? 'bg-[#0B1018] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
              }`}
            >
              {modalAdrComponents.unknown.length > 0 && (
                <div className="w-full">
                  <NoticeBanner
                    tone="warning"
                    icon={AlertTriangle}
                    title="存在しない component id が frontmatter の components: に書かれています"
                    isDark={isDark}
                  >
                    {modalAdrComponents.unknown.join(', ')} は AEL Spec に存在しないため、Component Link を作成していません（ADR-0005）。
                  </NoticeBanner>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  Component Links:
                </span>
                {modalAdrComponents.valid.map((cid) => {
                  const comp = components.find((c) => c.id === cid);
                  return (
                    <button
                      key={cid}
                      onClick={() => {
                        selectComponent(cid);
                        setAdrModalId(null);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-[#1E293B] hover:bg-indigo-500/20 border-slate-700 text-slate-200 hover:text-indigo-200'
                          : 'bg-white hover:bg-indigo-50 border-slate-200 text-slate-800 hover:text-indigo-700'
                      }`}
                    >
                      <Network className="w-3 h-3 text-indigo-500" />
                      {comp?.label}
                    </button>
                  );
                })}
                {modalAdrComponents.unknown.map((cid) => (
                  <span
                    key={cid}
                    title="AEL Spec に存在しない component id のためリンクしません"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold ${
                      isDark
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    {cid} (unknown id)
                  </span>
                ))}
              </div>

              {activeModalAdr.relatedPrs.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Linked PRs:
                  </span>
                  {activeModalAdr.relatedPrs.map((prId) => {
                    const pr = PULL_REQUESTS.find((p) => p.id === prId);
                    if (!pr) return null;
                    return (
                      <button
                        key={prId}
                        onClick={() => {
                          setAdrModalId(null);
                          highlightPrOnMap(pr.id, 'spatial');
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold tabular-nums-strict transition-colors cursor-pointer ${
                          isDark
                            ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/35 text-amber-300'
                            : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900'
                        }`}
                      >
                        <GitPullRequest className="w-3 h-3" />
                        <span>PR #{pr.number}</span>
                        <span className="opacity-80">
                          +{pr.additions} -{pr.deletions}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COMMAND PALETTE (⌘K) */}
      {isCmdOpen && (
        <div
          className={`fixed inset-0 z-50 backdrop-blur-xs flex items-start justify-center pt-24 px-4 ${
            isDark ? 'bg-black/75' : 'bg-slate-900/25'
          }`}
          onClick={() => setIsCmdOpen(false)}
        >
          <div
            className={`w-full max-w-lg rounded-2xl backdrop-blur-xl border shadow-2xl overflow-hidden animate-drawer-in ${
              isDark ? 'bg-[#080C12]/96 border-white/[0.10]' : 'bg-white/95 border-slate-200/90'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`flex items-center gap-2.5 px-4 h-12 border-b ${
                isDark ? 'border-white/10' : 'border-slate-100'
              }`}
            >
              <Search className="w-4 h-4 text-indigo-400" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Search nodes, PRs, ADRs, Issues, or return Home..."
                className={`flex-1 bg-transparent text-[12px] placeholder:text-slate-400 focus:outline-none ${
                  isDark ? 'text-slate-100' : 'text-slate-900'
                }`}
              />
              <button
                onClick={() => setIsCmdOpen(false)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5">
              {cmdItems.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  onClick={() => {
                    item.action();
                    setIsCmdOpen(false);
                    setCmdQuery('');
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-indigo-500/15' : 'hover:bg-indigo-50/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-[11.5px] font-semibold truncate ${
                        isDark ? 'text-slate-100' : 'text-slate-900'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="text-[10.5px] text-slate-400 truncate">{item.subtitle}</div>
                  </div>
                  <span
                    className={`ml-3 px-2 py-0.5 rounded-md border text-[9.5px] font-semibold shrink-0 ${
                      isDark
                        ? 'bg-[#0B0F19] border-white/10 text-slate-300'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    {item.type}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {isAdrSettingsOpen && (
        <AdrDirectorySettingsModal
          isDark={isDark}
          workspace={workspace}
          override={adrOverride}
          onSave={(path) => {
            setAdrOverride(path);
            showToast(`ADR directory override saved: ${path}/`);
          }}
          onClear={() => {
            setAdrOverride(null);
            showToast(`ADR directory reset to auto-detected (${workspace.adrDir || 'docs/adr'}/)`);
          }}
          onClose={() => setIsAdrSettingsOpen(false)}
        />
      )}
    </div>
  );
}

// ============================================================================
// Root Application: Seamless Home Screen <-> Full Workspace Cockpit
// ============================================================================

export default function App() {
  const [screen, setScreen] = useState('home'); // 'home' | 'workspace'
  const [theme, setTheme] = useState('light'); // 'light' (base) | 'dark' (obsidian)
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [asciiPaused, setAsciiPaused] = useState(false);

  const [workspaces, setWorkspaces] = useState(INITIAL_WORKSPACES);
  const [selectedWsId, setSelectedWsId] = useState('archadia');

  const [activePopover, setActivePopover] = useState(null); // null | 'version'

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerFocusId, setPickerFocusId] = useState('archadia');

  const [isAddRepoOpen, setIsAddRepoOpen] = useState(false);
  const [newRepoPath, setNewRepoPath] = useState('');

  const [authScenario, setAuthScenario] = useState('gh');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isStatesOpen, setIsStatesOpen] = useState(false);

  const [toast, setToast] = useState(null);

  const isDark = theme === 'dark';
  const selectedWs = workspaces.find((w) => w.id === selectedWsId) || workspaces[0];
  const authChip = getAuthChipMeta(authScenario);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      showToast(`Theme -> ${next === 'dark' ? 'Obsidian Dark' : 'Light Mode'}`);
      return next;
    });
  };

  const openWorkspace = (ws) => {
    setSelectedWsId(ws.id);
    setIsPickerOpen(false);
    setActivePopover(null);
    setScreen('workspace');
    showToast(`Opened ${ws.org}/${ws.name} (${ws.branch})`);
  };

  const handleRegisterRepo = (e) => {
    e.preventDefault();
    const cleaned = newRepoPath.trim();
    if (!cleaned) return;
    const segments = cleaned.replace(/\/+$/, '').split('/');
    const name = segments[segments.length - 1] || 'local-repo';
    const org = segments.length > 1 ? segments[segments.length - 2] : 'local';
    const id = `${name.toLowerCase().replace(/[^a-z0-9-]/g, '-')}-${Date.now().toString(36).slice(-3)}`;

    const newWs = {
      id,
      org,
      name,
      branch: 'main',
      localPath: cleaned,
      lastOpened: 'just now',
      openPrs: 0,
      adrsCount: 1,
      aelStatus: 'valid',
      aelViolations: 0,
      adrDir: 'docs/adr',
      hasFlow: true,
      originUrl: `https://github.com/local/${name}.git`,
      tree: [
        {
          name: '.ael',
          type: 'dir',
          badge: 'spec',
          children: [{ name: 'architecture.ael', type: 'file', kind: 'ael' }],
        },
        {
          name: 'docs/adr',
          type: 'dir',
          badge: '1 ADR',
          children: [{ name: '0001-initial-architecture.md', type: 'file', kind: 'adr' }],
        },
      ],
    };

    setWorkspaces((prev) => [newWs, ...prev]);
    setSelectedWsId(newWs.id);
    setPickerFocusId(newWs.id);
    setNewRepoPath('');
    setIsAddRepoOpen(false);
    showToast(`Registered ${org}/${name} · @parcel/watcher active`);
  };

  const filteredWorkspaces = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return workspaces;
    return workspaces.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.org.toLowerCase().includes(q) ||
        w.branch.toLowerCase().includes(q) ||
        w.localPath.toLowerCase().includes(q)
    );
  }, [workspaces, pickerQuery]);

  const pickerFocusedWs =
    filteredWorkspaces.find((w) => w.id === pickerFocusId) ||
    filteredWorkspaces[0] ||
    selectedWs;

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
      } else if (screen === 'home' && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setPickerFocusId(selectedWsId);
        setIsPickerOpen(true);
      } else if (e.key === 'Escape') {
        setActivePopover(null);
        setIsPickerOpen(false);
        setIsAddRepoOpen(false);
        setIsAuthOpen(false);
        setIsStatesOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, selectedWsId]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap');

        .jb-home-root,
        .jb-home-root button,
        .jb-home-root input,
        .jb-home-root select,
        .jb-home-root pre,
        .jb-home-root svg text {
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
        @keyframes auroraDrift {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(22px, -16px) scale(1.05); }
        }
        .animate-aurora-drift {
          animation: auroraDrift 16s ease-in-out infinite;
        }
        @keyframes auroraFloat {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(26px, 16px) scale(1.06); }
        }
        @keyframes auroraFloatReverse {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(-24px, -16px) scale(1.06); }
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
        @keyframes modeEnter {
          from { opacity: 0; transform: scale(0.99) translateY(3px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .animate-mode-enter {
          animation: modeEnter 0.26s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes popIn {
          from { opacity: 0; transform: translateY(8px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-pop-in {
          animation: popIn 0.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-drawer-in {
          animation: popIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes panelRight {
          from { opacity: 0; transform: translateX(14px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-inspector-in {
          animation: panelRight 0.24s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes staggerIn {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-stagger-item {
          opacity: 0;
          animation: staggerIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-panel-in {
          animation: staggerIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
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

      {screen === 'workspace' ? (
        <WorkspaceCockpit
          workspace={selectedWs}
          onGoHome={() => setScreen('home')}
          theme={theme}
          onToggleTheme={toggleTheme}
          motionEnabled={motionEnabled}
          onToggleMotion={() => setMotionEnabled((m) => !m)}
          showToast={showToast}
          authScenario={authScenario}
          onAuthScenarioChange={setAuthScenario}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenStates={() => setIsStatesOpen(true)}
        />
      ) : (
        /* SCREEN 1: HOME SCREEN (Seamless Aurora Slate Full-Bleed) */
        <div
          className={`jb-home-root h-screen w-screen overflow-hidden flex flex-col antialiased select-none transition-colors duration-300 relative ${
            isDark ? 'bg-[#030508] text-[#F0F9FC]' : 'bg-[#F5F9FB] text-[#0F172A]'
          }`}
          style={{
            backgroundImage: isDark
              ? 'radial-gradient(circle, rgba(187,233,244,0.12) 1px, transparent 1px)'
              : 'radial-gradient(circle, rgba(36,61,120,0.13) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
          onClick={() => activePopover && setActivePopover(null)}
        >
          {/* Ambient Aurora Slate Backdrop */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
            {isDark ? (
              <>
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse 75% 50% at 15% 108%, rgba(187,233,244,0.18) 0%, rgba(43,139,132,0.22) 38%, rgba(3,5,8,0) 72%), radial-gradient(ellipse 70% 54% at 90% 98%, rgba(36,61,120,0.44) 0%, rgba(3,5,8,0) 70%)',
                  }}
                />
                <div
                  className={`absolute -bottom-28 left-24 w-[480px] h-[360px] rounded-full blur-3xl ${
                    motionEnabled ? 'animate-aurora-drift' : ''
                  }`}
                  style={{
                    background:
                      'radial-gradient(circle, rgba(43,139,132,0.24), rgba(187,233,244,0.08), transparent 70%)',
                  }}
                />
              </>
            ) : (
              <>
                <div
                  className={`absolute -top-28 -left-20 w-[520px] h-[520px] rounded-full blur-3xl bg-gradient-to-br from-[#BBE9F4]/55 via-[#2B8B84]/18 to-[#243D78]/10 ${
                    motionEnabled ? 'animate-aurora-drift' : ''
                  }`}
                />
                <div
                  className={`absolute -bottom-32 -right-20 w-[520px] h-[520px] rounded-full blur-3xl bg-gradient-to-tr from-[#243D78]/18 via-[#2B8B84]/18 to-[#BBE9F4]/35 ${
                    motionEnabled ? 'animate-aurora-drift' : ''
                  }`}
                />
              </>
            )}
          </div>

          {/* FLOATING TOP-RIGHT CONTROLS (Unified Frosted Glass Bar) */}
          <div
            className="absolute top-4 right-5 z-30 flex items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`inline-flex items-center p-1 rounded-full backdrop-blur-xl transition-all duration-300 ${
                isDark
                  ? 'bg-[#080C12]/82 ring-1 ring-white/[0.08] shadow-[0_8px_28px_rgba(0,0,0,0.55)]'
                  : 'bg-white/78 ring-1 ring-slate-900/[0.07] shadow-[0_4px_20px_rgba(15,23,42,0.06)]'
              }`}
            >
              <button
                onClick={toggleTheme}
                title="Toggle Light / Dark Mode (⌘⇧L)"
                className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  isDark
                    ? 'hover:bg-white/[0.07] text-[#E2F3F8]'
                    : 'hover:bg-slate-900/[0.05] text-slate-700'
                }`}
              >
                {isDark ? (
                  <Moon className="w-3.5 h-3.5 text-[#BBE9F4]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                )}
                <span className="hidden md:inline">{isDark ? 'Dark' : 'Light'}</span>
              </button>

              <span
                className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-900/[0.08]'}`}
              />

              {/* [ version ] */}
              <div className="relative">
                <button
                  onClick={() => setActivePopover((p) => (p === 'version' ? null : 'version'))}
                  className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[11px] font-semibold transition-all cursor-pointer tabular-nums-strict ${
                    activePopover === 'version'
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

                {activePopover === 'version' && (
                  <div
                    className={`absolute right-0 mt-2.5 w-72 rounded-2xl border p-4 shadow-2xl animate-pop-in z-50 ${
                      isDark
                        ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold">Archadia Desktop</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold border ${
                          isDark
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        }`}
                      >
                        Up to date
                      </span>
                    </div>
                    <div
                      className={`text-[10.5px] space-y-1 mb-3 tabular-nums-strict ${
                        isDark ? 'text-[#8FAAB8]' : 'text-slate-500'
                      }`}
                    >
                      <div>Version: v1.0.0 (unsigned preview)</div>
                      <div>Runtime: Electron 34 · Node 22</div>
                      <div>Channel: GitHub Releases</div>
                    </div>
                    <button
                      onClick={() => {
                        setActivePopover(null);
                        showToast('Checked GitHub Releases · v1.0.0 is latest');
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

              <span
                className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-900/[0.08]'}`}
              />

              {/* [ github auth ] Screen Entry */}
              <button
                type="button"
                onClick={() => setIsAuthOpen(true)}
                title="GitHub Authentication settings"
                className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  authChip.tone === 'warn'
                    ? isDark
                      ? 'hover:bg-amber-500/15 text-amber-200'
                      : 'hover:bg-amber-50 text-amber-800'
                    : isDark
                    ? 'hover:bg-white/[0.07] text-emerald-300'
                    : 'hover:bg-emerald-50 text-emerald-700'
                }`}
              >
                {authChip.tone === 'warn' ? (
                  <AlertTriangle className="w-3.5 h-3.5" />
                ) : (
                  <KeyRound className="w-3.5 h-3.5" />
                )}
                <span>{authChip.label}</span>
              </button>

              {/* [ states ] Empty & Error States catalog */}
              <button
                type="button"
                onClick={() => setIsStatesOpen(true)}
                title="Empty & Error States catalog"
                className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  isDark
                    ? 'hover:bg-white/[0.07] text-[#E2F3F8]'
                    : 'hover:bg-slate-900/[0.05] text-slate-700'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden md:inline">States</span>
              </button>

              <span
                className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-900/[0.08]'}`}
              />

              {/* [ github ] Direct Repository Link */}
              <a
                href="https://github.com/acme/archadia"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setActivePopover(null);
                  showToast('Opening github.com/acme/archadia...');
                }}
                title="Open GitHub Repository"
                className={`h-8 px-3 rounded-full flex items-center gap-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  isDark
                    ? 'hover:bg-white/[0.07] text-[#E2F3F8]'
                    : 'hover:bg-slate-900/[0.05] text-slate-700'
                }`}
              >
                <Github className="w-3.5 h-3.5" />
                <span>github</span>
                <ArrowUpRight className="w-3 h-3 opacity-60" />
              </a>
            </div>
          </div>

          {/* SEAMLESS MAIN STAGE (Diamond ASCII Art + Workspace Launcher) */}
          <main className="relative z-10 flex-1 overflow-y-auto flex flex-col justify-between px-6 sm:px-10 pt-16 pb-6">
            <div className="max-w-2xl w-full mx-auto my-auto space-y-6">
              <DiamondAsciiArt
                isDark={isDark}
                motionEnabled={motionEnabled}
                isPaused={asciiPaused}
                onTogglePause={() => setAsciiPaused((p) => !p)}
              />

              <div className="flex justify-center py-2">
                <ArchadiaAsciiLogo isDark={isDark} motionEnabled={motionEnabled} />
              </div>

              {/* Primary Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setPickerFocusId(selectedWs.id);
                    setIsPickerOpen(true);
                  }}
                  className="group text-left p-3.5 rounded-2xl border border-[#BBE9F4]/30 text-[#F0F9FC] shadow-md hover:brightness-110 transition-all cursor-pointer active:scale-[0.99]"
                  style={{
                    background: 'linear-gradient(135deg, #2B8B84 0%, #243D78 100%)',
                  }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Compass className="w-4 h-4 text-[#BBE9F4]" />
                    <kbd className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-white/15 text-[#BBE9F4]">
                      ⌘O
                    </kbd>
                  </div>
                  <div className="text-[12px] font-bold">Open Archadia Workspace</div>
                  <div className="text-[10px] text-[#BBE9F4]/85 mt-0.5 truncate">
                    Choose local folder -&gt; Launch cockpit
                  </div>
                </button>

                <button
                  onClick={() => setIsAddRepoOpen(true)}
                  className={`group text-left p-3.5 rounded-2xl backdrop-blur-md border transition-all cursor-pointer active:scale-[0.99] ${
                    isDark
                      ? 'bg-[#080C12]/80 hover:bg-[#0D1520] border-white/[0.08] hover:border-[#2B8B84]'
                      : 'bg-white/80 hover:bg-white border-slate-200/80 hover:border-[#2B8B84] shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Plus className="w-4 h-4 text-[#2B8B84]" />
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2B8B84] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <div
                    className={`text-[12px] font-bold ${
                      isDark ? 'text-[#F0F9FC]' : 'text-slate-900'
                    }`}
                  >
                    Register Local Clone
                  </div>
                  <div className={`text-[10px] mt-0.5 ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
                    Auto-watch .ael/ &amp; docs/adr
                  </div>
                </button>
              </div>

              {/* Recent Workspace Strip (Direct Launch to Full Cockpit) */}
              <button
                onClick={() => openWorkspace(selectedWs)}
                className={`w-full rounded-2xl backdrop-blur-md border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[11px] tabular-nums-strict transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#080C12]/72 hover:bg-[#0C141E] border-white/[0.07] hover:border-[#2B8B84]/70 text-[#8FAAB8]'
                    : 'bg-white/75 hover:bg-white border-slate-200/80 hover:border-[#2B8B84] text-slate-600 shadow-2xs'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-[#2B8B84] shrink-0" />
                  <span className="text-[10px] uppercase tracking-wider opacity-70 shrink-0">
                    Recent:
                  </span>
                  <span className={`font-semibold truncate ${isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}`}>
                    {selectedWs.org}/{selectedWs.name}
                  </span>
                  <span className="truncate hidden sm:inline opacity-75">({selectedWs.localPath})</span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span>
                    <strong className={isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}>
                      {selectedWs.openPrs}
                    </strong>{' '}
                    PRs
                  </span>
                  <span>
                    <strong className={isDark ? 'text-[#F0F9FC]' : 'text-slate-900'}>
                      {selectedWs.adrsCount}
                    </strong>{' '}
                    ADRs
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10.5px]">
                    <Clock className="w-3 h-3 text-[#2B8B84]" />
                    {selectedWs.lastOpened}
                  </span>
                </div>
              </button>
            </div>

            {/* Subtle Borderless Bottom Hints */}
            <div
              className={`max-w-2xl w-full mx-auto pt-4 flex flex-wrap items-center justify-between gap-3 text-[10px] ${
                isDark ? 'text-[#5B7785]' : 'text-slate-400'
              }`}
            >
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  <kbd className="font-semibold">⌘O</kbd> Select Workspace
                </span>
                <span>
                  <kbd className="font-semibold">⌘⇧L</kbd> Toggle Light / Dark
                </span>
              </div>

              <button
                onClick={() => setMotionEnabled((m) => !m)}
                className="inline-flex items-center gap-1 hover:text-[#2B8B84] cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                Motion: {motionEnabled ? 'ON' : 'Static'}
              </button>
            </div>
          </main>

          {/* WORKSPACE PICKER MODAL */}
          {isPickerOpen && (
            <div
              className={`fixed inset-0 z-50 backdrop-blur-xs flex items-center justify-center p-4 ${
                isDark ? 'bg-black/75' : 'bg-slate-900/35'
              }`}
              onClick={() => setIsPickerOpen(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-3xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[82vh] animate-pop-in ${
                  isDark
                    ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div
                  className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
                    isDark ? 'border-white/[0.06] bg-[#0B1018]' : 'border-slate-100 bg-slate-50/80'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FolderGit2 className="w-4 h-4 text-[#2B8B84]" />
                    <h2 className="text-[13px] font-bold">Select Workspace Folder</h2>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums-strict ${
                        isDark ? 'bg-[#121D2B] text-[#BBE9F4]' : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {workspaces.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setIsPickerOpen(false);
                        setIsAddRepoOpen(true);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                        isDark
                          ? 'bg-[#2B8B84]/20 hover:bg-[#2B8B84]/30 border-[#BBE9F4]/25 text-[#BBE9F4]'
                          : 'bg-[#BBE9F4]/35 hover:bg-[#BBE9F4]/55 border-[#2B8B84]/35 text-[#243D78]'
                      }`}
                    >
                      <Plus className="w-3 h-3" />
                      Add Local Folder
                    </button>
                    <button
                      onClick={() => setIsPickerOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className={`px-5 py-3 border-b ${isDark ? 'border-white/[0.06]' : 'border-slate-100'}`}>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      autoFocus
                      type="text"
                      value={pickerQuery}
                      onChange={(e) => setPickerQuery(e.target.value)}
                      placeholder="Filter workspaces by name, branch, or local path..."
                      className={`w-full h-9 pl-9 pr-3 rounded-xl border text-[11.5px] focus:outline-none ${
                        isDark
                          ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] placeholder:text-[#5B7785] focus:border-[#2B8B84]'
                          : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#2B8B84]'
                      }`}
                    />
                  </div>
                </div>

                <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
                  <div
                    className={`md:col-span-7 overflow-y-auto p-3.5 space-y-2 border-b md:border-b-0 md:border-r ${
                      isDark ? 'border-white/[0.06]' : 'border-slate-100'
                    }`}
                  >
                    {filteredWorkspaces.map((ws) => {
                      const isFocused = ws.id === pickerFocusedWs.id;
                      return (
                        <div
                          key={ws.id}
                          onClick={() => setPickerFocusId(ws.id)}
                          onDoubleClick={() => openWorkspace(ws)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer ${
                            isFocused
                              ? isDark
                                ? 'bg-[#0E1824] border-[#2B8B84]/80 shadow-sm'
                                : 'bg-[#BBE9F4]/22 border-[#2B8B84]'
                              : isDark
                              ? 'bg-[#0B1018] border-white/[0.06] hover:border-white/[0.14]'
                              : 'bg-slate-50/70 border-slate-200/80 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <FolderGit2 className="w-4 h-4 text-[#2B8B84] shrink-0" />
                              <span className="text-[12px] font-bold truncate">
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
                          <div className={`text-[10.5px] truncate ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
                            {ws.localPath}
                          </div>
                          <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400 tabular-nums-strict">
                            <span>{ws.openPrs} PRs</span>
                            <span>{ws.adrsCount} ADRs</span>
                            <span className="ml-auto">{ws.lastOpened}</span>
                          </div>
                        </div>
                      );
                    })}
                    {filteredWorkspaces.length === 0 && (
                      <div className="py-10 text-center text-[11px] text-slate-400">
                        No workspaces match &ldquo;{pickerQuery}&rdquo;.
                      </div>
                    )}
                  </div>

                  <div
                    className={`md:col-span-5 overflow-y-auto p-4 flex flex-col justify-between gap-4 ${
                      isDark ? 'bg-[#05080D]' : 'bg-slate-50/60'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Directory Preview
                      </div>
                      <div className="space-y-2">
                        {pickerFocusedWs.tree.map((dir) => (
                          <div key={dir.name} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                              <span className="flex items-center gap-1.5 min-w-0 truncate">
                                <FolderOpen className="w-3.5 h-3.5 text-[#2B8B84] shrink-0" />
                                <span className="truncate">{dir.name}/</span>
                              </span>
                              {dir.badge && (
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[9px] font-semibold shrink-0 ${
                                    isDark
                                      ? 'bg-[#2B8B84]/20 text-[#BBE9F4]'
                                      : 'bg-[#BBE9F4]/45 text-[#243D78]'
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

                    <div
                      className={`space-y-2 pt-3 border-t ${
                        isDark ? 'border-white/[0.06]' : 'border-slate-200/80'
                      }`}
                    >
                      <button
                        onClick={() => openWorkspace(pickerFocusedWs)}
                        className="w-full py-2.5 px-3 rounded-xl text-[#F0F9FC] text-[11.5px] font-semibold shadow-sm hover:brightness-110 transition-all cursor-pointer active:scale-[0.99] truncate"
                        style={{
                          background: 'linear-gradient(135deg, #2B8B84 0%, #243D78 100%)',
                        }}
                      >
                        Open {pickerFocusedWs.name} -&gt;
                      </button>
                      <div className="text-[9.5px] text-center text-slate-400">
                        Double-click any row to launch immediately
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* REGISTER LOCAL REPO MODAL */}
          {isAddRepoOpen && (
            <div
              className={`fixed inset-0 z-50 backdrop-blur-xs flex items-center justify-center p-4 ${
                isDark ? 'bg-black/75' : 'bg-slate-900/35'
              }`}
              onClick={() => setIsAddRepoOpen(false)}
            >
              <form
                onSubmit={handleRegisterRepo}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 animate-pop-in ${
                  isDark
                    ? 'bg-[#080C12] border-white/[0.10] text-[#F0F9FC]'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-bold">Register Local Git Clone</h2>
                  <button
                    type="button"
                    onClick={() => setIsAddRepoOpen(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className={`text-[11px] leading-relaxed ${isDark ? 'text-[#8FAAB8]' : 'text-slate-500'}`}>
                  Point Archadia to a cloned repository on disk. Native watcher will automatically index{' '}
                  <span className="font-semibold text-[#2B8B84]">.ael/</span> and{' '}
                  <span className="font-semibold text-[#2B8B84]">docs/adr/</span>.
                </p>
                <input
                  autoFocus
                  type="text"
                  value={newRepoPath}
                  onChange={(e) => setNewRepoPath(e.target.value)}
                  placeholder="~/dev/org/repository"
                  className={`w-full h-9 px-3 rounded-xl border text-[11.5px] focus:outline-none ${
                    isDark
                      ? 'bg-[#030508] border-white/[0.08] text-[#F0F9FC] focus:border-[#2B8B84]'
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-[#2B8B84]'
                  }`}
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddRepoOpen(false)}
                    className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                      isDark
                        ? 'bg-[#0C121B] border-white/[0.08] text-[#8FAAB8]'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-xl text-[#F0F9FC] text-[11px] font-semibold cursor-pointer hover:brightness-110"
                    style={{ background: 'linear-gradient(135deg, #2B8B84 0%, #243D78 100%)' }}
                  >
                    Add Workspace
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {isAuthOpen && (
        <GitHubAuthScreen
          isDark={isDark}
          scenario={authScenario}
          onScenarioChange={setAuthScenario}
          onClose={() => setIsAuthOpen(false)}
          showToast={showToast}
        />
      )}

      {isStatesOpen && (
        <StateGalleryModal
          isDark={isDark}
          onClose={() => setIsStatesOpen(false)}
          onOpenAuth={() => {
            setIsStatesOpen(false);
            setIsAuthOpen(true);
          }}
          showToast={showToast}
        />
      )}

      {/* Global Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[70] px-4 py-2.5 rounded-xl border text-[11px] shadow-2xl flex items-center gap-2 animate-pop-in ${
            isDark
              ? 'bg-[#0A0F17] border-[#BBE9F4]/25 text-[#F0F9FC]'
              : 'bg-[#080C12] border-[#BBE9F4]/20 text-[#F0F9FC]'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-[#BBE9F4] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}