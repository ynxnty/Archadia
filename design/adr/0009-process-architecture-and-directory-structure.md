---
status: accepted
date: 2026-12-18
---

# プロセス構成とディレクトリ構造を定め、AEL の Component をアーキテクチャ上の境界の単位とする

## Context

Issue #1（リポジトリの初期化）と Issue #2（archadia 自身の AEL Spec）は、どちらも「どこに何を置き、何が何に依存してよいか」が決まっていないと着手できない。

仕様書 v1.2 とデザインモックのコンポーネントカタログには、次の情報が散らばっている。

- 3 プロセスの責務（仕様書 3.1）と、Renderer の FSD（3.5）
- Main / UtilityProcess が持つべき機能（3.1、2.1〜2.6）
- `src/shared-contracts` に置く契約の出発点（コンポーネントカタログ）
- Renderer の FSD スライス（コンポーネントカタログ）
- モックの 8 つの Component と、その `pathGlob`、Invariant

一方で、モックの `pathGlob` は古くなっている。OAuth は ADR-0004 で v1 の対象外になり、`@parcel/watcher` は仕様書 3.1 では UtilityProcess の責務なのにモックでは GitHub Sync の配下になっている。また、`src/preload`、Main の workspace モジュール、`src/shared-contracts` の帰属が決まっていない。

## Considered Options

### ディレクトリと AEL Component の対応

- **A. AEL Component はアーキテクチャ上の境界（図のノード）の単位とし、ディレクトリとは 1 対 1 にしない。各 Component は複数のモジュールディレクトリを持ち、`src/` のすべてのモジュールを重複なく所有する**（採用）
- B. AEL Component とディレクトリを 1 対 1 に対応させ、モジュールごとに Component を作る
- C. Component の `owns` を緩くして、どの Component にも属さないディレクトリを残す

### 「AEL Runner」の扱い

- **A. 「AEL Runner」を独立した Component にする**（採用）
- B. 「AEL / ADR Parser」に含める
- C. 「UtilityProcess」に含める

### 3 プロセス共有の契約

- **A. `src/shared-contracts` に、ドメイン型・Zod スキーマ・oRPC のプロシージャ定義を置き、3 プロセスと preload から import できる純粋なモジュールにする**（採用）
- B. プロシージャ定義を `src/main/rpc` に置き、Renderer は生成された型だけを参照する
- C. 型は各プロセスに複製し、Zod スキーマだけを共有する

### Main / UtilityProcess の SQLite アクセス

- **A. SQLite の読み書きは Main プロセスの `src/main/db` に一元化し、UtilityProcess は結果を MessagePort で Main に返す**（採用）
- B. UtilityProcess が `src/main/db` を直接 import して読み書きする

## Decision

**Main と UtilityProcess は FSD に縛られず、ドメイン・サービス単位のモジュールに分ける。3 プロセスの共有契約は `src/shared-contracts` に置く。Renderer は FSD のレイヤーとスライスを固定し、Steiger で方向を検査する。AEL の Component はディレクトリと 1 対 1 に対応させず、アーキテクチャ上の境界の単位とする。**

### 1. ディレクトリツリー

```text
/
├── design/                                  # 設計文書（配布物・lint 対象外）
├── src/
│   ├── shared-contracts/                    # 3 プロセス共有の契約（純粋・I/O なし）
│   │   ├── domain/                          # ドメイン型（Workspace, Component, Flow, ADR, PR, Issue, Link, エラー）
│   │   ├── schemas/                         # Zod スキーマ（境界の入出力、ael JSON 出力）
│   │   ├── rpc/                             # oRPC プロシージャ定義（renderer↔main、main↔worker）
│   │   └── index.ts
│   ├── preload/                             # contextIsolation 用の薄いブリッジ
│   │   └── index.ts
│   ├── main/                                # Electron Main プロセス
│   │   ├── app/                             # ライフサイクル、ウィンドウ、CSP、ナビゲーション、配線、更新通知
│   │   ├── workspace/                       # Workspace 登録、Git の読み取り専用ラッパー、origin 解析、設定
│   │   ├── rpc/                             # oRPC ルーター実装、Electron Adapter、エラー整形
│   │   ├── security/                        # 認証情報の管理
│   │   │   ├── auth/                        # PAT → gh CLI → 未認証の解決
│   │   │   ├── keychain/                    # safeStorage による PAT の暗号化、メモリフォールバック
│   │   │   └── gh-cli/                      # gh CLI の検出とトークン取得
│   │   ├── db/                              # SQLite + Drizzle
│   │   │   ├── schema/
│   │   │   ├── migrations/
│   │   │   └── repositories/                # Workspace、キャッシュ、スナップショット、レイアウト、座標、検索
│   │   └── github/                          # GitHub 同期
│   │       ├── client/                      # REST（ETag）と GraphQL（closingIssuesReferences）
│   │       └── sync/                        # 10 分 / 1 分 / 手動の同期、レート制限、オフラインキャッシュ
│   ├── worker/                              # Electron UtilityProcess
│   │   ├── runtime/                         # エントリ、MessagePort の oRPC サーバー、ディスパッチ、キャンセル
│   │   ├── watcher/                         # @parcel/watcher とデバウンス
│   │   ├── ael-runner/                      # 同梱 ael CLI の実行（タイムアウト、終了コード、JSON 取り込み）
│   │   ├── parser/                          # ael JSON の Zod 検証、ADR / MADR / Nygard、Mermaid sequence のパース
│   │   ├── impact/                          # picomatch による所有グロブ照合、影響判定、リンク規則（ADR-0006）
│   │   └── layout/                          # ELK.js による決定論的な自動レイアウト（ADR-0008）
│   └── renderer/                            # Renderer / FSD
│       ├── app/
│       │   ├── styles/                      # tokens.css（カタログの foundations）
│       │   ├── router/                      # TanStack Router（createHashHistory）とディープリンクのルート
│       │   └── providers/                   # TanStack Query、UI 環境、Router
│       ├── pages/
│       │   ├── home/                        # ホーム画面
│       │   ├── workspace-cockpit/           # Workspace コックピット（Spatial Canvas / Split-Pane IDE）
│       │   └── github-auth/                 # GitHub 認証の画面（ADR-0004）
│       ├── widgets/
│       │   ├── home-hero/                   # EmblemAsciiArt、ArchadiaAsciiLogo、FloatingHomeTopBar
│       │   ├── workspace-header/            # WorkspaceHeader
│       │   ├── architecture-canvas/         # React Flow の図（Architecture / Data Flow モード）
│       │   ├── spatial-canvas/              # Spatial Canvas ビューのレイアウトとコントロール
│       │   ├── split-pane-ide/              # Split-Pane IDE の分割、折りたたみ、詳細ビューア
│       │   ├── node-inspector/              # 選択した Component の Inspector
│       │   ├── ide-explorer/                # Workspace のツリー
│       │   ├── workspace-drawers/           # PRs / ADRs / Issues のドロワー
│       │   └── command-palette/             # ⌘K のコマンドパレット
│       ├── features/
│       │   ├── select-workspace/            # Workspace の選択・絞り込み
│       │   ├── register-workspace/          # Workspace の登録
│       │   ├── pr-impact-overlay/           # PR Impact Overlay の対象選択
│       │   ├── switch-workbench-mode/       # ビューと図のモードの切り替え
│       │   ├── toggle-appearance/           # テーマとアニメーションの切り替え
│       │   ├── manage-github-auth/          # PAT の登録・削除、gh CLI の状態
│       │   └── override-adr-directory/      # ADR ディレクトリの上書き設定
│       ├── entities/
│       │   ├── workspace/                   # RecentWorkspaceStrip、WorkspaceDirectoryTree
│       │   ├── arch-node/                   # ArchNodeCard（React Flow に依存しない）
│       │   ├── pull-request/                # PrListItem、ChangedFileRow（targetNodeSlot）
│       │   ├── adr/                         # AdrDecisionCards、SequenceDiagramSVG
│       │   └── issue/                       # IssueCard
│       └── shared/
│           ├── api/                         # oRPC クライアントと TanStack Query の結線
│           ├── config/                      # ui-env-context（テーマ・アニメーション・トースト）
│           ├── lib/                         # orthogonal-path、emblem-ascii など純粋な関数
│           └── ui/                          # status-pill、comp-icon、sliding-pill-switch、ambient-backdrop
└── e2e/                                     # Playwright（_electron）の E2E テストと Fixture
```

- 単体・結合テストは対象モジュールの近くに `*.test.ts` として置く。テストは本番コードと同じ所有グロブに属する。
- `src/renderer` の `app` と `pages` はコンポーネントカタログに無いが、仕様書 2.7 と #1 の FSD 構成に合わせて追加する。
- コンポーネントカタログの `shared/ui/infinite-canvas` は採用しない。パン・ズームは React Flow に置き換える（ADR-0007）。`entities/adr/ui/SequenceDiagramSVG` と `entities/arch-node/ui/ArchNodeCard` は、それぞれ React Flow と UI 環境コンテキストに依存する部分を `widgets` 側から注入する。

### 2. Main プロセスのモジュール

| モジュール | 責務 | 主な依存先 |
|---|---|---|
| `src/main/app` | Electron のライフサイクル、ウィンドウ、CSP とナビゲーションの制御、UtilityProcess の起動と MessagePort の配線、サービス同士の組み立て、更新通知のスケジュール | `rpc`、`workspace`、`github`、`security`、`db`、`shared-contracts` |
| `src/main/workspace` | Workspace の登録と正規化（`git rev-parse --show-toplevel`）、二重登録の検出、`origin` URL の解析、作業ツリーを変更しない Git の読み取り操作、ADR ディレクトリの上書き設定 | `db`、`shared-contracts` |
| `src/main/rpc` | `shared-contracts/rpc` で定義したプロシージャの実装、Renderer ↔ Main と Main ↔ Worker の oRPC アダプター、エラーから OS のパスを取り除く整形、ファイル監視イベントの通知 | 全 Main モジュール、`shared-contracts` |
| `src/main/security` | 認証方式の解決（PAT → gh CLI → 未認証）、`safeStorage` による PAT の暗号化とメモリフォールバック、gh CLI の検出と `gh auth token` の実行。トークンは Main の外へ出さない | `db`（PAT の暗号文の保存のみ）、`shared-contracts` |
| `src/main/db` | SQLite（`better-sqlite3`）と Drizzle、WAL、起動時 `migrate()`、FTS5、各テーブルのリポジトリ。DB の唯一の読み書きの窓口 | `shared-contracts` |
| `src/main/github` | GitHub REST / GraphQL のクライアント、ETag による条件付きリクエスト、同期のスケジュール、レート制限とオフライン時のキャッシュ利用 | `security`、`db`、`shared-contracts` |

### 3. UtilityProcess のモジュール

| モジュール | 責務 |
|---|---|
| `src/worker/runtime` | UtilityProcess のエントリ、MessagePort 上の oRPC サーバー、他モジュールへのディスパッチ、キャンセルと終了処理 |
| `src/worker/watcher` | `@parcel/watcher` で `.ael/**`（`.ael/.gen/` を除く）、ADR ディレクトリ、`.git/HEAD` を監視し、デバウンス（150ms）したイベントを返す |
| `src/worker/ael-runner` | 同梱した版固定の `ael` CLI を実行する唯一のモジュール。タイムアウト、終了コード（0 / 1 / 2 / 3 / 70）、標準出力の JSON の取り込みを扱う。読み取り系と検査系のサブコマンドだけを実行する |
| `src/worker/parser` | `ael` CLI の JSON 出力を `shared-contracts/schemas` の Zod スキーマで検証する。ADR の frontmatter、MADR / Nygard の見出し、Mermaid の `sequenceDiagram` をパースする。ファイル I/O はしない |
| `src/worker/impact` | `impl.Bind` の `owns` と `kcl.mod` の `[ael] ignore` を picomatch で評価し、PR の変更ファイルから Impacted Component・Unmapped File・強調するエッジ・リンク（ADR-0006）を決定論的に求める |
| `src/worker/layout` | ELK.js の layered アルゴリズムで、Architecture モードと Data Flow モードのノード位置と直角のエッジ経路を決定論的に計算する（ADR-0008） |

Worker は `ael` CLI の実行結果とパース結果を計算して Main に返す。SQLite への保存は行わない。ADR-0001 のシーケンス図では UtilityProcess から SQLite へ保存する向きに描いているが、本 ADR では「CLI の実行とパースを UtilityProcess で行う」という決定を保ったまま、永続化の担当だけを Main の `src/main/db` に寄せる。DB の書き手を Main の 1 つにすることで、複数プロセスからの同時書き込みとロック競合を構造的に避ける。

### 4. 3 プロセスで共有する契約（`src/shared-contracts`）

`src/shared-contracts` に次を置く。コンポーネントカタログの `src/shared-contracts` をそのまま出発点にする。

- **`domain/`**: Workspace、Component、Flow、Invariant、ADR、PullRequest、Issue、各種リンク、エラーのドメイン型。branded ID を含む。実行時依存を持たない。
- **`schemas/`**: プロセス境界の入出力、`ael map --json` と `ael inspect --all --json` の出力（固定した AEL の版から生成した JSON Schema をもとにした Zod スキーマ）、`domain/` の型に対応する Zod スキーマ。
- **`rpc/`**: oRPC のプロシージャ定義（入力、出力、型付きエラー）。Renderer ↔ Main と Main ↔ Worker の 2 系統を分けて置く。ハンドラの実装は置かない。

import の規則:

1. `shared-contracts` は Main、UtilityProcess、Renderer、preload のすべてから import できる。サブパス（`shared-contracts/domain` など）で import してよい。
2. `shared-contracts` は純粋なモジュールとし、`src/main/**`、`src/worker/**`、`src/renderer/**`、`src/preload/**` を import しない。Node.js の組み込みモジュール、Electron、React、Drizzle、`better-sqlite3`、ELK.js、React Flow、`@parcel/watcher`、picomatch も import しない。許可するのは `zod`、oRPC の契約定義用の型・関数、純粋な TypeScript のユーティリティだけとする。
3. 副作用を持たない。`process.env`、ファイルシステム、ネットワーク、タイマー、DOM に触れない。
4. プロセス境界では、型だけで信用せず、必ず `schemas/` の Zod スキーマで入出力を検証する（仕様書 3.2）。検証に失敗した入力は処理せず、型付きエラーを返す。
5. DB の行の型（Drizzle のスキーマから推論される型）を `shared-contracts` に漏らさない。DB の行からドメイン型への変換は `src/main/db` のリポジトリ、または Main のサービスが行う。
6. oRPC クライアントの生成と TanStack Query の結線は `src/renderer/shared/api`、プロシージャの実装とアダプターは `src/main/rpc`、Worker 側のサーバーは `src/worker/runtime` に置く。

### 5. Renderer の FSD レイヤーとスライス

レイヤーは `app` → `pages` → `widgets` → `features` → `entities` → `shared` の単方向に依存する。各レイヤーのスライスは次の通り。

| レイヤー | スライス | 備考 |
|---|---|---|
| `app` | `styles`、`router`、`providers` | ルーティング、テーマ、Query クライアント、UI 環境コンテキストの配線 |
| `pages` | `home`、`workspace-cockpit`、`github-auth` | デザインモックと仕様書 2.7、ADR-0004 の追加画面 |
| `widgets` | `home-hero`、`workspace-header`、`architecture-canvas`、`spatial-canvas`、`split-pane-ide`、`node-inspector`、`ide-explorer`、`workspace-drawers`、`command-palette` | `architecture-canvas` はコンポーネントカタログの widget。`spatial-canvas` と `split-pane-ide` は仕様書 2.7 の 2 ビュー |
| `features` | `select-workspace`、`register-workspace`、`pr-impact-overlay`、`switch-workbench-mode`、`toggle-appearance`、`manage-github-auth`、`override-adr-directory` | 前半 4 つはコンポーネントカタログ、後半 3 つは仕様書 2.7、2.2、2.4 から必要 |
| `entities` | `workspace`、`arch-node`、`pull-request`、`adr`、`issue` | コンポーネントカタログの 5 ドメイン |
| `shared` | `api`、`config`、`lib`、`ui` | `ui` は `status-pill`、`comp-icon`、`sliding-pill-switch`、`ambient-backdrop`。`lib` は `orthogonal-path`、`emblem-ascii` |

- `entities` 同士は直接 import しない。`ChangedFileRow` の `targetNodeSlot` のように、スロット（props で描画要素を渡す）で結合する。
- `@xyflow/react` を import してよいのは `widgets/architecture-canvas` だけとする。`entities/arch-node` は React Flow に依存しない純粋な表示コンポーネントとして保つ（ADR-0007）。
- React Flow への依存は `widgets/architecture-canvas` とその配下に閉じ込める（ADR-0007）。

### 6. AEL の Component とディレクトリの対応

**AEL の Component とディレクトリは 1 対 1 に対応させない。** Component は図上のノードであり、アーキテクチャ上の境界の単位とする。1 つの Component が複数のモジュールディレクトリを持ち、モジュールディレクトリは Component の内部の実装単位とする。ただし、`src/` のすべてのモジュールディレクトリは、どれか 1 つの Component に重複なく所有される。

**「AEL Runner」は独立した Component にする。** `ael` CLI の実行を独立させることで、外部バイナリを起動してよい境界を 1 つに限定でき、`ael` の読み取り専用の実行を `forbids` と Invariant で明示できる。これにより Component はモックの 8 つに 1 つを加えた 9 つになる。

| component id | モックでの名前 | `owns` グロブ | 内部のモジュール |
|---|---|---|---|
| `renderer_fsd` | Renderer / FSD | `src/renderer/**` | `app`、`pages`、`widgets`、`features`、`entities`、`shared` |
| `orpc_bridge` | oRPC Bridge | `src/shared-contracts/**`、`src/preload/**`、`src/main/rpc/**` | 契約、preload、oRPC の実装とアダプター |
| `main_process` | Main Process | `src/main/app/**`、`src/main/workspace/**` | ライフサイクルと配線、Workspace の登録と Git の読み取り |
| `keychain_vault` | Keychain / Auth Vault | `src/main/security/**` | `auth`、`keychain`、`gh-cli` |
| `sqlite_drizzle` | SQLite + Drizzle | `src/main/db/**` | schema、migrations、repositories、FTS5 |
| `github_sync` | GitHub Sync | `src/main/github/**` | `client`、`sync` |
| `utility_process` | UtilityProcess | `src/worker/runtime/**`、`src/worker/watcher/**`、`src/worker/impact/**`、`src/worker/layout/**` | 実行基盤、監視、影響判定、レイアウト |
| `ael_runner` | AEL Runner（追加） | `src/worker/ael-runner/**` | 同梱 `ael` CLI の実行 |
| `ael_adr_parser` | AEL / ADR Parser | `src/worker/parser/**` | AEL JSON の検証、ADR と Mermaid のパース |

- `src/shared-contracts` は 3 プロセスが共有する境界の契約なので、`orpc_bridge` の所有とする。契約の変更はプロセス境界の変更として図の上に現れる。
- モックの `pathGlob` にある `src/main/security/oauth/**` は ADR-0004 に従って作らない。モックの GitHub Sync に含まれていた `watcher` は UtilityProcess の責務なので `src/worker/watcher` に置く。この表を `.ael/` の `impl.Bind` の正とする。
- AEL の component id は ADR-0005 に従い snake_case のスラッグにする。

### 7. 禁止する依存（#2 の AEL `forbids` の一覧）

次のルールを `#2` で AEL の `forbids` にする。`→` は「A から B を import / 呼び出すこと」。

| ID | 禁止する依存 | 理由 |
|---|---|---|
| F-01 | `src/renderer/**` → `src/main/**`、`src/preload/**`、`src/worker/**` | Renderer は IPC の向こう側を直接 import しない。`shared-contracts` の型と `shared/api` の oRPC クライアントだけを使う |
| F-02 | `src/renderer/**` → `electron`、Node.js の組み込みモジュール（`fs`、`path`、`child_process` など） | Renderer は `sandbox: true` / `contextIsolation: true` で動き、OS の機能に触れない |
| F-03 | `src/renderer/**`（`shared/api` を除く）→ oRPC のクライアントライブラリ | IPC の呼び出し口を `shared/api` に集める |
| F-04 | `src/renderer/**` → `better-sqlite3`、`drizzle-orm`、`elkjs`、`@parcel/watcher`、`picomatch` | 重い処理と永続化は Main と UtilityProcess の責務 |
| F-05 | `widgets/architecture-canvas` 以外の `src/renderer/**` → `@xyflow/react` | React Flow への依存を図の widget に閉じ込める（ADR-0007） |
| F-06 | `src/renderer/{pages,widgets,features,entities,shared}/**` → 自分より上の FSD レイヤー | FSD の単方向依存。`entities` 同士の直接 import も禁止し、スロットで結合する。Steiger でも検査する |
| F-07 | `src/preload/**` → `src/renderer/**`、`src/main/**`、`src/worker/**` | preload は Electron の API と `shared-contracts` だけに依存する薄いブリッジとし、`ipcRenderer` をそのまま公開しない |
| F-08 | `src/main/**` → `src/worker/**`、`src/renderer/**`、`src/preload/**` | Main は Worker のモジュールを import せず、UtilityProcess の起動と MessagePort 経由の oRPC だけでつなぐ |
| F-09 | `src/worker/**` → `src/main/**`、`src/renderer/**`、`src/preload/**` | Worker は Main の内部モジュールを import しない。SQLite も直接触らず、結果を MessagePort で Main に返す |
| F-10 | `src/main/{workspace,github,security,db}/**` → `src/main/app/**`、`src/main/rpc/**` | ドメイン・サービスのモジュールは、上位のライフサイクルと境界のモジュールに依存しない |
| F-11 | `src/main/db/**` → `src/main/{workspace,github,security,app,rpc}/**`、`electron` | DB のモジュールは永続化だけを担い、業務ロジックや Electron に依存しない |
| F-12 | `src/main/security/**` → `src/main/{github,workspace,rpc,app}/**` | 認証情報の管理を独立させる。認証の解決（PAT → gh CLI → 未認証）は `security` が持つ |
| F-13 | `src/worker/{watcher,ael-runner,parser,impact,layout}/**` → `src/worker/runtime/**`、および互いのモジュール | Worker の機能モジュール同士を疎結合に保ち、組み立ては `runtime` だけが行う |
| F-14 | `src/worker/ael-runner/**` 以外 → `ael` CLI の実行（`child_process` で `ael` を起動すること） | 同梱 `ael` を起動できる境界を 1 つにする。書き込み系のサブコマンド（`ael pin`、マイグレーション系など）は実行しない（ADR-0002） |
| F-15 | `src/worker/watcher/**` 以外 → `@parcel/watcher` とファイル監視 | 監視とデバウンスを 1 つのモジュールに集める |
| F-16 | `src/worker/layout/**` 以外 → `elkjs` | レイアウト計算を UtilityProcess の `layout` に閉じ込める（ADR-0008） |
| F-17 | `src/worker/impact/**` 以外 → `picomatch` による所有グロブの照合 | グロブの解釈を 1 つのモジュールに集め、判定を決定論的に保つ |
| F-18 | `src/shared-contracts/**` → `src/main/**`、`src/worker/**`、`src/renderer/**`、`src/preload/**`、`electron`、Node.js の組み込みモジュール、`react`、`drizzle-orm`、`better-sqlite3`、`elkjs`、`@xyflow/react`、`@parcel/watcher`、`picomatch` | 共有契約を純粋に保ち、どのプロセスにも実装の依存を持ち込まない |
| F-19 | すべてのモジュール → Workspace へのファイル書き込み API、GitHub の Write API、`git fetch`、`ael` の書き込み系サブコマンド | Read-only 原則（ADR-0002）。アプリ固有の状態の書き込みは `src/main/db` による `userData` 配下の SQLite だけとする |
| F-20 | `src/main/security/keychain/**` 以外 → Electron `safeStorage`、`src/main/security/gh-cli/**` 以外 → `gh` CLI の起動、`src/main/workspace/**` 以外 → `git` CLI の起動 | 認証情報と外部 CLI の扱いをそれぞれのモジュールに限定する |

- F-01〜F-18 は主に import の禁止であり、AEL の `forbids` と Steiger（FSD）、TypeScript のプロジェクト参照・path alias で検査する。
- F-19 は API の提供そのものを禁止するルールなので、AEL の `forbids` に加えて Invariant として書き、レビューと E2E（操作前後で Fixture に差分が無いこと）でも確認する（ADR-0002、仕様書 4 章）。
- `src/renderer/shared/api` から `src/shared-contracts` を import すること、全プロセスから `shared-contracts` を import することは許可する。F-01 と F-18 の例外ではなく、`shared-contracts` はどのプロセスからも参照できる共有契約である。

## Consequences

### Positive

- Main と UtilityProcess の責務がモジュール単位で決まり、#1 でディレクトリを作り、#2 でそのまま `impl.Bind` と `forbids` を書ける。
- 3 プロセスの境界の契約が `src/shared-contracts` の 1 箇所に集まり、oRPC のプロシージャ定義を将来 CLI や MCP サーバーなどからも再利用できる（仕様書 3.2）。
- AEL Runner を独立させたことで、外部バイナリの起動と読み取り専用のサブコマンド制限を 1 つの Component の Invariant として表せる。PR の影響判定でも「AEL の実行部分の変更」を図の上で識別できる。
- AEL Component を境界の単位にしたことで、図のノードが 9 つの意味のある単位に保たれ、内部のモジュール分割（watcher、impact、layout など）で図が細かくなりすぎない。
- SQLite の書き手を Main に限定することで、Worker からの同時書き込みやロック競合を避けられる。テストではインメモリの SQLite と oRPC ルーターを直接呼べる（仕様書 4 章）。
- Renderer のスライス一覧と FSD の禁止ルールが固定され、#9 以降の UI の Issue をどのスライスに置くか迷わない。

### Tradeoffs

- `src/shared-contracts` を `orpc_bridge` の所有にしたため、ドメイン型だけを変更した PR も oRPC Bridge の変更として影響判定される。契約の変更はプロセス境界に影響するので許容するが、契約が大きくなった場合は独立した Component に分ける余地を残す。
- `main_process` が `app` と `workspace` の 2 つのモジュールを持つため、Workspace の登録処理の変更は Main Process の変更として扱われる。モジュール単位の境界は AEL の Component ではなく `forbids` のパスルールで守る。
- SQLite への保存を Main に集約したことで、Worker の計算結果を保存するたびに MessagePort を 1 往復する。大きなスナップショットでは転送のコストがかかるが、v1 の想定規模では問題にならず、単一書き手の単純さを優先する。
- `ael` 以外の外部 CLI（`gh`、`git`）もそれぞれ 1 つのモジュールに限定したため、検出した実行ファイルのパスを引数で渡す配線が必要になる。
- FSD の `entities` 同士の直接 import 禁止とスロットパターンは、props の受け渡しが増える。カタログの設計に合わせ、単独で描画できることを優先する。
- AEL の Component が 9 つになり、仕様書 3.5 と #2 の「モックの 8 つ」から 1 つ増える。#2 では AEL Runner を追加した 9 つを書く。

### 不採用とした選択肢の理由

- **Component とディレクトリの 1 対 1 対応（B）**: watcher、impact、layout のような内部モジュールごとに Component を作ると、図が実装のディレクトリ一覧のようになり、「アーキテクチャを俯瞰する」という目的に合わない。また、1 つのモジュールを複数の Component で共有できなくなる。
- **所有されないディレクトリを残す（C）**: ファイル変更がどの Component の変更か判定できず、archadia 自身の PR 影響判定で Unmapped File が増える。`src/` のすべてのモジュールをどれか 1 つの Component が所有する。
- **AEL Runner を AEL / ADR Parser に含める（B）**: パーサーは決定的な文字列処理、Runner は外部プロセスの起動とタイムアウト・終了コードの扱いで、テストの仕方も依存するものも違う。分けたほうが境界が明確になる。
- **AEL Runner を UtilityProcess に含める（C）**: UtilityProcess が実行基盤、監視、影響判定、レイアウトまで抱える大きな Component になり、`ael` の起動を禁止するルールの対象を絞れない。
- **プロシージャ定義を `src/main/rpc` に置く（B）**: Renderer が Main のモジュールを参照することになり、F-01 と矛盾する。将来の CLI や MCP サーバーからも同じ定義を使えない。
- **型だけを各プロセスに複製する（C）**: 型と Zod スキーマがずれ、プロセス境界の検証が形骸化する。
- **Worker が `src/main/db` を直接 import する（B）**: UtilityProcess は別のプロセスなので、同じ DB ファイルを複数プロセスで開くことになり、書き込みの直列化とマイグレーションの所有が曖昧になる。Worker は Main に結果を返し、保存は Main が行う。
