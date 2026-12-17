# Archadia プロジェクト概要・要件定義ドキュメント（v1.2）

> v1.1 からの主な変更点は、[付録 A](#付録-a-v11-からの変更点) にまとめた。用語は [GLOSSARY.md](./GLOSSARY.md)、設計判断の理由は [adr/](./adr/) を参照する。UI は [ui-mock/](./ui-mock/) のデザインモックを正とする。

## 1. コンセプト・品質方針

Git 管理されている複数のリポジトリをローカル環境で横断的に束ね、**「現在のタスク（Issue/PR）」「過去の設計判断（ADR）」「システムの全体構造（アーキテクチャ・データフロー図）」を 1 つのデスクトップアプリ上で俯瞰・接続できる開発コックピット**を構築する。

* **開発・品質スタンス**: PoC 的なスピード感で素早く立ち上げつつ、使い捨てではなく**最初からプロダクトレベルの品質**（セキュリティ・保守性・パフォーマンス・3OS 配布耐性）を備えた基盤として設計する。
* **コアバリュー（差別化要素）**: 大規模組織向けの重いポータル（Backstage 等）や単機能ビューアではなく、個人〜小規模チームがローカルで軽快に使えること。さらに「Now（Issue/PR）」「Why（ADR）」「What（アーキテクチャ）」を、**明示された情報だけから決定論的に**相互リンクして可視化できること（ADR-0006）。
* **Read-only 原則**: Archadia は Workspace（ローカルのリポジトリ）にも GitHub にも一切書き込まない。アプリ固有の状態はすべてローカル DB に保存する（ADR-0002）。
* **LLM 不使用**: アプリ自身は LLM による生成・推論を行わない。高速・コストゼロ・再現性 100% のビューアに徹する。

## 2. 機能要件（v1.0）

### 2.1 Workspace

* **Workspace の定義**: ローカルに `git clone` 済みの Git リポジトリのルート 1 つを Workspace とする。モノレポもリポジトリ全体で 1 つの Workspace とする（ADR-0003）。
* **登録**: ホーム画面の「Register Local Git Clone」フォームで、パスのテキスト入力、または「Browse」ボタンで開く OS のフォルダ選択ダイアログから登録する。
  * サブディレクトリが指定された場合は、`git rev-parse --show-toplevel` でリポジトリのルートに正規化し、トーストで知らせる。
  * Git リポジトリでないディレクトリは登録できない。同じルートの二重登録はできず、登録済みの Workspace を開く。
  * GitHub リポジトリとの対応は、リモート `origin` の URL から決める。`origin` が無い、または GitHub 以外を指す場合は、Issue/PR 機能を無効にした Workspace として登録する。
  * `git worktree` による別の作業ツリーは、別の Workspace として扱う。
* **ホーム画面**: 最近開いた Workspace の一覧（組織名、リポジトリ名、現在のブランチ、ローカルパス、最終オープン日時、Open PR 数、ADR 数、AEL Status）と、Workspace の絞り込み（名前、ブランチ、パス）を表示する。
* **ファイル監視**: `@parcel/watcher` で `.ael/**`（`.ael/.gen/` を除く）、ADR ディレクトリ、`.git/HEAD` を監視し、デバウンスしたうえで画面へ反映する。
* **Git の操作**: 作業ツリーとインデックスを変更しない読み取り操作に限る。`git fetch` も行わない（ADR-0002）。

### 2.2 GitHub 認証

v1 は次の 2 方式とする。OAuth Device Flow は v1 では実装しない（ADR-0004）。

1. **gh CLI の認証情報の流用**: 必要なときに `gh auth token --hostname github.com` で取得する。トークンは保存しない。
2. **Personal Access Token（PAT）**: fine-grained PAT（Metadata・Contents・Issues・Pull requests の Read-only）を推奨し、Electron `safeStorage` で暗号化して保存する。

* PAT が登録されていれば PAT を、無ければ gh CLI を使う。どちらも無ければ未認証として扱い、Issue/PR の領域に案内を出す。
* Linux でキーリングが使えない場合、PAT はそのセッションの間だけメモリに保持し、ブロックしないバナーで知らせる。
* 対象は github.com の 1 アカウントのみ。GitHub Enterprise Server と複数アカウントは範囲外。
* 平文のトークンを SQLite、ログ、Renderer に渡さない。
* 認証の状態確認、PAT の登録・削除、gh CLI の検出結果を表示する画面を、デザインモックに追加する。

### 2.3 Issue / PR ビューア（Read-only + ディープリンク）

* **同期の対象**: Open の PR と Issue、および直近 30 日以内に閉じた・マージされたもの。
* **同期の頻度**: 一覧は、登録済みのすべての Workspace で ETag による条件付きリクエストを使い 10 分ごと、開いている Workspace は 1 分ごとに同期する。手動の更新ボタンでいつでも同期できる。
* **詳細の取得**: PR の変更ファイル一覧と closing reference は、PR を開いたとき、または PR Impact Overlay で選んだときに取得する。
* **PR の詳細に表示するもの**: タイトル、本文、ステータス、作成者、ブランチ、更新日時、追加・削除行数、変更ファイルの一覧（追加・削除行数と、属する Component）、Impacted Component、Unmapped File、関係する ADR と Issue。
* **表示しないもの**: 差分の中身（patch）。GitHub の Files タブへのディープリンクで代える。
* **Issue の詳細に表示するもの**: タイトル、本文、ステータス、ラベル、担当者、Closing Reference で紐づく PR、関係する ADR と Component。
* **Write 操作**: コメント投稿・レビュー承認・マージなどは行わない。該当する GitHub のページをブラウザで開くディープリンクで代える。

### 2.4 ADR の可視化

* **検出**: `docs/adr`、`docs/adrs`、`docs/decisions`、`docs/architecture/decisions`、`adr` の順に探し、最初に見つかったディレクトリを使う。Workspace ごとに別のディレクトリを指定でき、その設定はローカル DB に保存する。対象は、そのディレクトリ直下の、ファイル名が `NNNN-` で始まる `.md` ファイル（ADR-0005）。
* **表示 ID**: ファイル名の先頭の数字から `ADR-0012` のように表示する。
* **書式の解釈**: MADR と Nygard 形式の見出しを認識し、Context・Decision・Consequences（Positive / Tradeoffs）をカードとして表示する。status と date は frontmatter から、無ければ本文の "Status:" 行から読む。解釈できない ADR は Markdown 全体をそのまま描画する。
* **図**: ADR 内の Mermaid の `sequenceDiagram` はパースして独自の SVG（モックの SequenceDiagramSVG）で描く。独自の描画が対応しない構文（`alt`、`loop` など）を含む場合や、他の種類の Mermaid 図は Mermaid.js で描き、モックのテーマを当てる。
* **Component Link**: ADR の frontmatter の `components:` に書かれた AEL の component id だけを、ADR と Component の結び付きとする。存在しない id には警告を出す（ADR-0005）。

### 2.5 アーキテクチャ・データフローの可視化

* **データソース**: Workspace の `.ael/` にある AEL Spec を唯一のデータソースとする。Archify 互換 JSON と単体の Mermaid ファイルは扱わない（ADR-0001）。
* **読み方**: アプリに同梱した、版を固定した `ael` CLI を UtilityProcess から実行し、`ael map --json` と `ael inspect --all --json` の出力を Zod で検証して取り込む。検証に失敗した場合や CLI が非ゼロで終了した場合は、Workspace 単位のエラー状態を表示する（ADR-0001）。
* **AEL Status**: Workspace の作業ツリーに対して `ael check --json` を実行し、違反の有無と件数をホーム画面とヘッダーに表示する。ファイル監視をきっかけに再実行する。CI の検査結果は表示しない。
* **Architecture モード**: Component をノード、`uses` をエッジとして描く。`parent` を持つ Component は入れ子で描く。
* **Data Flow モード**: Flow のステップの並びを描く。Flow が無い Workspace では空状態を表示する。
* **`.ael/` が無い Workspace**: 図の領域に AEL の導入を案内する空状態を表示し、Issue/PR と ADR の閲覧は使えるようにする。
* **描画**: React Flow（`@xyflow/react`）を土台に、ノード（ArchNodeCard）、直角に曲がるエッジ、背景をカスタム実装し、モックの見た目を再現する（ADR-0007）。
* **自動レイアウト**: ELK.js の layered アルゴリズム（左から右、直角のエッジ経路）で、決定論的に計算する。計算は UtilityProcess で行い、入力のハッシュをキーにローカル DB にキャッシュする（ADR-0008）。
* **ノードのドラッグ**: ドラッグした位置は、Workspace・モード・component id をキーにローカル DB に保存し、自動レイアウトの結果の上に重ねて表示する。「Reset Node Positions」で、表示中のモードのドラッグ位置を削除する。

### 2.6 相互リンク（コア差別化機能）

リンクは、すべて次の規則で機械的に導く。規則に当てはまらないものはリンクしない（ADR-0006）。

| リンク | 導き方 |
|---|---|
| PR → Component | PR の変更ファイル（名前の変わったファイルは変更前と変更後の両方）を、作業ツリーの AEL Spec の `impl.Bind` の `owns` グロブと照合し、一致したすべての Component を Impacted Component とする。`kcl.mod` の `[ael] ignore` に一致するファイルは除く。 |
| PR → Unmapped File | どの Component にも一致しなかった変更ファイル。 |
| PR → エッジ | Architecture モードでは、両端がどちらも Impacted Component であるエッジ。Data Flow モードでは、連続する 2 つのステップの Component がどちらも影響を受けている区間。 |
| PR → ADR | Impacted Component を `components:` に含む ADR と、PR 本文中の ADR 参照（`ADR-0012` 表記、または ADR ファイルのパス）の和集合。どちらの経路かを区別して表示する。 |
| PR ↔ Issue | Closing Reference（GraphQL API の `closingIssuesReferences`）のみ。 |
| Issue → Component | Closing Reference で紐づく PR の Impacted Component の和集合。 |
| Issue → ADR | Issue 本文中の ADR 参照と、紐づく PR を経由した ADR の和集合。 |
| ADR → PR | PR → ADR の逆引き。 |

* GitHub API が返す変更ファイルは最大 3,000 件。それを超える PR では、判定が不完全であることを表示する。
* 画面間の遷移（PR 詳細 ↔ 図 ↔ ADR ↔ Issue）は TanStack Router のディープリンクで行う。

### 2.7 画面構成（デザインモック準拠）

* **ホーム画面**: エンブレムとワードマークの ASCII アート、Workspace の一覧とピッカー、Workspace の登録フォーム、バージョン表示のポップオーバー、テーマ切り替え。
* **Workspace コックピット**: 次の 2 つのビューを切り替えて使う。
  * **Spatial Canvas**: 図を全面に置く無限キャンバス。図のモードの切り替え（Architecture / Data Flow）、ズーム・全体表示・位置のリセット、PRs / ADRs / Issues のドロワー、選択した Component の Inspector（AEL の Invariant、変更ファイル、関係する PR と ADR）を持つ。
  * **Split-Pane IDE**: 上段に図、下段に詳細ビューア（Component・PR・ADR・Issue）を置く。分割の比率を変えられ（30/70・50/50・70/30 のプリセットとドラッグ）、図の領域を折りたためる。左側に Workspace のツリー（`.ael/`、ADR ディレクトリ、Component、PR、Issue）を持つ。
* **共通**: PR Impact Overlay（PR を選んで図の上に影響を重ねる）、⌘K のコマンドパレット、アニメーションの切り替え、ライト / ダーク テーマの切り替え（⌘⇧L）、ホームへ戻る操作。
* **⌘K**: Component、PR、Issue、ADR、コマンド（ビューの切り替え、PR Impact Overlay の選択、ホームへ戻るなど）を検索する。ADR の本文と PR・Issue のタイトルと本文の全文検索には SQLite FTS5 を使い、オフラインでも動く。
* **アニメーション**: アプリ内の切り替えと、OS の「視差効果を減らす」設定の両方に従う。
* **追加が必要な画面**: GitHub 認証の画面（2.2）、ADR ディレクトリの上書き設定、各種の空状態とエラー状態（`.ael/` が無い、AEL のバージョンがサポート外、未認証、オフライン）。

### 2.8 更新の通知

* 起動時と、その後 24 時間ごとに GitHub Releases の最新版を確認し、新しい版があればバージョン表示のポップオーバーにリリースページへのリンクを出す。
* アプリ内の自動アップデートは v1.x 以降（5.2 を参照）。

## 3. 技術スタック・アーキテクチャ

### 3.1 アプリケーション基盤・プロセス設計

* **言語**: TypeScript（Strict モード / Node.js 22 以上）
* **フレームワーク**: Electron（ビルド・開発環境は `electron-vite`）
* **ターゲット OS**: Windows / macOS / Linux。主な開発環境は macOS と Linux（Arch Linux）。初期から GitHub Actions で 3OS のビルドとテストを検証する。
* **セキュリティ**: Renderer は `sandbox: true` / `contextIsolation: true` を必須とする。
* **プロセスの責務**:
  * **Main プロセス**: ウィンドウのライフサイクル、CSP とナビゲーションの制御、MessagePort の仲介、認証情報の管理（safeStorage、gh CLI の呼び出し）、GitHub API との通信、SQLite へのアクセス。
  * **UtilityProcess**: ファイル監視のイベント処理、`ael` CLI の実行と出力の検証、グロブの照合（picomatch）、ADR の Markdown のパース、ELK によるレイアウト計算など、重い I/O と CPU 処理。
  * **Renderer**: 表示と操作のみ。
* **外部バイナリ**: `ael` CLI を版固定で 3OS 分同梱する（electron-builder の `extraResources`）。ビルド時にチェックサムを検証して取得する（ADR-0001）。

### 3.2 プロセス間通信（IPC）

* **`oRPC`（公式 Electron Adapter） + `Zod`**
  * ローカルの TCP ポートを開かず、MessagePort / IPC 経由で Main プロセスのプロシージャを型安全に呼び出す。
  * Zod によるプロセス境界での入出力の実行時検証と、型付きのエラー処理を強制する。Renderer に返すエラーから OS のパスなどの機微な情報を取り除く。
  * 将来 CLI、MCP サーバー、ローカル HTTP API（Hono など）へ拡張する際も、プロシージャ定義を再利用できる。

### 3.3 ローカルデータ永続化・認証情報

* **データベース**: SQLite（ドライバは `better-sqlite3`） + Drizzle ORM。WAL モードで使い、FTS5 で全文検索の索引を持つ。
  * 保存するもの: Workspace、Issue/PR のキャッシュと ETag、ADR のメタデータと本文の索引、AEL Spec のスナップショット、自動レイアウトの結果、ノードのドラッグ位置、Workspace ごとの設定（ADR ディレクトリなど）。
  * 起動時に Drizzle の `migrate()` で、同梱した SQL マイグレーションを自動で適用する。
  * `better-sqlite3` はネイティブモジュールなので、3OS 向けのリビルドを CI のマトリクスで確認する。
* **認証情報**: Electron `safeStorage`（macOS Keychain / Linux Secret Service / Windows DPAPI）。PAT の暗号文だけを保存する。

### 3.4 フロントエンド（Renderer）

* **UI**: React + Tailwind CSS（コンポーネントの基盤に `shadcn/ui` などを想定）
* **ルーティング**: TanStack Router（`createHashHistory` による型安全な画面遷移とディープリンク）
* **状態管理**:
  * **サーバー / IPC の状態**: TanStack Query。oRPC と直結し、Main から取得する全データのキャッシュ・再取得・ファイル監視イベントによる `invalidateQueries` を一元管理する。
  * **クライアントの UI 状態**: Zustand。選択中の Workspace、ビュー（Spatial Canvas / Split-Pane IDE）、図のモード、ペインの開閉と比率、図のビューポート、選択中のエンティティ、PR Impact Overlay の対象など、純粋な UI 状態だけを扱う。IPC のデータはコピーしない。
  * **大量データの描画**: 必要に応じて TanStack Table / TanStack Virtual を使い、数百件規模の一覧でも 60fps を保つ。
* **図**: React Flow（`@xyflow/react`）+ ELK.js（ADR-0007、ADR-0008）
* **ADR 内の図**: 独自の SequenceDiagramSVG と Mermaid.js（2.4）

### 3.5 アーキテクチャ・品質ガードレール

* **フロントエンドの設計**: FSD（Feature-Sliced Design）
  * `app` / `pages` / `widgets` / `features` / `entities` / `shared` の単方向の依存を徹底する。スライス間の依存はスロットパターン（例: `ChangedFileRow` の `targetNodeSlot`）で避ける。
  * コンポーネントの分割は `design/ui-mock/fsd-component-catalog.jsx` を正とする。
  * Main / UtilityProcess 側は FSD に縛られず、ドメイン・サービス単位のモジュール構成とする。
* **静的解析**:
  * **AEL（ael.sh）**: archadia 自身のリポジトリの `.ael/` に、Component の境界・依存の禁止・Invariant・Flow を記述し、CI の `ael check` で構造の逸脱を機械的に検査する。最初の Component はモックの 8 つ（Renderer、oRPC Bridge、Main Process、Keychain / Auth Vault、UtilityProcess、SQLite + Drizzle、GitHub Sync、AEL / ADR Parser）とする。この Spec は E2E テストの Fixture も兼ねる。
  * **Steiger**: FSD 公式リンターによるレイヤー違反の検知。
  * **Biome**: フォーマットとリント。
* **Git 戦略**: GitHub Flow。開発は Issue 駆動で行い、PR は Closing Reference で Issue に紐づける。

## 4. テスト戦略（4 層テストピラミッド）

**Vitest + Playwright** を中核とした 4 層で役割を分ける（Maestro は Electron 非対応のため不採用）。

1. **静的・構造検査（ミリ秒単位）**: TypeScript + Biome + Steiger + `ael check`
   * FSD のレイヤー違反や、Main / Renderer 間の不正な import を機械的に防ぐ。
2. **単体・IPC 結合テスト（最重点）**: Vitest
   * UI を起動せず、インメモリの SQLite（Drizzle）、oRPC ルーター、`ael` CLI 出力の Zod 検証、グロブの照合、ADR のパーサー、リンクの規則（ADR-0006）を直接テストする。
   * リンクの規則と自動レイアウトは、同じ入力から同じ出力が得られることをテストで固定する。
   * 同梱する `ael` CLI の出力の形が、保存した JSON Schema と一致することを確認する契約テストを持つ。
3. **コンポーネントテスト**: Vitest（Testing Library / Browser Mode）
   * フィルタの UI や Zustand ストアの状態遷移を検証する。
4. **デスクトップ E2E テスト（主要な導線に限る）**: Playwright（`_electron`）
   * テスト用の Git リポジトリ（Fixture。archadia 自身の `.ael/` を含む）とモック化した GitHub API を使い、次の導線を 3OS の CI で検証する。
     1. Workspace の登録（ネイティブダイアログはスタブに差し替え、テキスト入力で登録）
     2. Issue/PR・ADR・図の表示
     3. PR からの PR Impact Overlay
     4. ローカルファイルの書き換え時のリアルタイム更新
     5. 操作の前後で Fixture リポジトリに差分が無いこと（ADR-0002）
   * Linux のヘッドレス環境では `xvfb-run` 経由で実行する。

## 5. CI/CD・リリース戦略（GitHub Actions）

### 5.1 CI（PR・マージ時の品質ゲート）

* **Stage 1: 静的・単体チェック（全 PR / `ubuntu-latest` / Node 22+）**
  * Biome / `tsc --noEmit` / Steiger / `ael check` / Vitest を実行する。
* **Stage 2: E2E テスト**
  * **PR 時**: `ubuntu-latest` 上で `electron-vite build` → `xvfb-run` 経由の Playwright（`_electron`）を実行する（失敗時のみ Trace とスクリーンショットを Artifact に保存）。
  * **`main` へのマージ時（または指定ラベルの付与時）**: macOS / Windows / Linux の 3OS マトリクスで E2E を実行する。

### 5.2 CD（3OS ビルド・配布・段階的なコード署名）

* **パッケージャーとリリースの自動化**: electron-builder + release-please
  * Conventional Commits に基づき、release-please でバージョン管理・CHANGELOG の生成・リリース PR の作成を自動化する。
  * タグの Push をきっかけに、3OS マトリクス（macOS: `.dmg` / `.zip`、Linux: `.AppImage` / `.deb`、Windows: `.exe` NSIS のユーザー単位インストール）でビルドし、GitHub Releases へ公開する。同梱する `ael` CLI も OS ごとに含める。
* **コード署名とアップデートの段階的な導入**:
  * **v1.0**: 未署名で CD パイプラインを先に開通させる。macOS では未署名だと `electron-updater` が動かないため、v1.0 では GitHub Releases API で最新版を確認してリリースページへ誘導する更新通知（2.8）に留める。リリースノートには、初回起動時の警告を回避する手順（macOS の `xattr -cr` など）を定型文として自動で挿入する。
  * **v1.x 以降**: GitHub Secrets に証明書と公証情報を追加するだけで electron-builder の署名と Notarization を有効化し、`electron-updater` によるアプリ内の自動アップデートに切り替える。

## 6. v1 の範囲外

* OAuth Device Flow、GitHub Enterprise Server、複数の GitHub アカウント（ADR-0004）
* GitHub 以外のホスト（GitLab など）の Issue/PR
* 差分の中身（patch）の表示
* Archify 互換 JSON と単体の Mermaid ファイルによる図（ADR-0001）
* モノレポのパッケージ単位での絞り込み（ADR-0003）
* ノードの配置のチーム共有、設定のエクスポート・インポート（ADR-0002）
* CI の検査結果（check runs）の表示
* アプリ内の自動アップデート（v1.x で導入）

## 付録 A. v1.1 からの変更点

| 項目 | v1.1 | v1.2 |
|---|---|---|
| 図のデータソース | `.ael/`、Archify 互換 JSON、Mermaid ファイル | AEL Spec のみ（ADR-0001） |
| AEL の読み方 | AST ベースでアプリ自身がパース | 同梱した版固定の `ael` CLI の JSON 出力（ADR-0001） |
| GitHub 認証 | Device Flow、PAT、gh CLI の 3 方式 | gh CLI と PAT の 2 方式（ADR-0004） |
| Workspace | 登録したディレクトリ | Git リポジトリのルート（ADR-0003） |
| データベース | SQLite または PGlite | SQLite（`better-sqlite3`）+ FTS5 |
| 画面構成 | 「アーキテクチャ」「データフロー」タブ | Spatial Canvas / Split-Pane IDE の 2 ビュー + Architecture / Data Flow モード（モック準拠） |
| リンクの規則 | 「ファイルパスやメタデータで突き合わせる」 | 規則を明文化（ADR-0005、ADR-0006） |
| ノードの配置 | 未定義 | ELK による決定論的な自動レイアウト + ローカルに保存するドラッグ位置（ADR-0008） |
| 書き込み | GitHub への Write をしない | Workspace と GitHub の両方に一切書き込まない（ADR-0002） |
| 開発の進め方 | GitHub Flow | GitHub Flow + Issue 駆動 |
