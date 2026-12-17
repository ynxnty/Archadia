# プロジェクト概要・要件定義ドキュメント（v1.1）

## 1. コンセプト・品質方針

Git管理されている複数のプロジェクトをローカル環境で横断的に束ね、**「現在のタスク（Issue/PR）」「過去の設計判断（ADR）」「システムの全体構造（アーキテクチャ・データフロー図）」を1つのデスクトップアプリ上で俯瞰・接続できる開発コックピット**を構築する。

* **開発・品質スタンス**: PoC的なスピード感で素早く立ち上げつつ、使い捨てではなく**最初からプロダクトレベルの品質**（セキュリティ・保守性・パフォーマンス・3OS配布耐性）を備えた基盤として設計する。
* **コアバリュー（差別化要素）**: 大規模組織向けの重いポータル（Backstage等）や単機能ビューアではなく、個人〜小規模チームがローカルで軽快に使えること。さらに「Now（Issue/PR）」「Why（ADR）」「What（アーキテクチャ図）」をファイルパスやメタデータで決定論的に相互リンクして可視化できること。

## 2. 機能要件（v1.0 確定仕様）

### 2.1 ワークスペース・プロジェクト管理・認証

* **ローカルリポジトリ登録**: ローカルに `git clone` 済みのディレクトリパスをアプリ内に複数登録・切り替えできる（Workspace機能）。
* **リアルタイムファイル監視**: `@parcel/watcher` により、ブランチ切替・ADR追加更新・`.ael/` や図表定義ファイルの更新を検知し、画面へ即座にリアクティブ反映する。
* **GitHub認証（初期ターゲット：GitHub）**: 以下の3系統をサポートし、トークンはElectron `safeStorage` APIでOS標準キーチェーンへ暗号化保存する。
  1. GitHub OAuth Device Flow（標準UX）
  2. Personal Access Token（PAT）の手動登録
  3. ローカルの `gh` CLI 認証情報の自動検出・流用

### 2.2 Issue / PR ビューア（Read-only + ディープリンク特化）

* 登録したプロジェクトに紐づくIssueリスト・PRリストをタブ切り替えで高速に表示できる（ローカルSQLiteキャッシュ＋バックグラウンド同期）。
* **操作範囲の割り切り**: アプリ内は閲覧・横断フィルタリング・設計図/ADRとの連携（Read-only）に特化する。コメント投稿・レビュー承認・マージなどのWrite操作は、該当のGitHubページをワンクリックでブラウザ起動するディープリンクで役割分担する。
* 各IssueおよびPRの詳細内容（本文、ステータス、変更ファイル一覧等）をアプリ内で閲覧できる。

### 2.3 設計ADR（Architecture Decision Records）の可視化

* プロジェクト内の特定ディレクトリにADR（Markdown等）が存在する場合、自動検出して一覧・詳細表示できる。
* ADR内に含まれるシーケンス図やMermaid図などをレンダリングして可視化できる。

### 2.4 アーキテクチャ・データフローの可視化（静的パース特化）

* 専用の「アーキテクチャ」「データフロー」タブを設け、[archify](https://github.com/tt-a1i/archify) のようにインタラクティブな図として可視化する。
* **データソース方針（静的・決定論的描画）**: リポジトリ内の `.ael/` 仕様定義、Archify互換JSON、Mermaidファイルを監視・パースして即時描画する。アプリ自身によるLLM生成は行わず、高速・LLMコストゼロ・再現性100%のビューアとして徹する。

### 2.5 「PR × ADR × アーキテクチャ図」の相互リンク（コア差別化機能）

* **PR変更箇所の図上ハイライト**: PRの変更ファイルパスと、`.ael/` やアーキテクチャ図の各ノードが持つ担当パス定義を突き合わせ、「このPRが影響を与えるコンポーネント・データフロー」を図上で自動ハイライト表示する。
* **ADRとの相互リンク**: 影響を受けるコンポーネントや変更ファイルに関連するADRを逆引き提示し、PR詳細 ↔ アーキテクチャ図 ↔ ADR間をシームレスに行き来できる（TanStack Routerによるディープリンク遷移）。

## 3. 技術スタック・アーキテクチャ（プロダクト品質 × 高速開発構成）

### 3.1 アプリケーション基盤・プロセス設計

* **言語**: TypeScript（Strictモード徹底 / Node.js 22以上）
* **フレームワーク**: Electron（ビルド・開発環境は `electron-vite` を採用）
* **ターゲットOS**: Windows / macOS / Linux の3OS対応
  * ※主開発環境は macOS および Linux (Arch Linux)。GitHub Actions等で初期から3OSビルド・テストを検証可能な構成にする。
* **セキュリティ・パフォーマンス設計**:
  * Rendererプロセスは `sandbox: true` / `contextIsolation: true` を必須とする。
  * Gitリポジトリ走査・ファイル解析・ASTパースなどの重いI/OやCPU処理は `UtilityProcess` へ分離し、MainプロセスおよびUIスレッドのフリーズを構造的に防ぐ。
  * ファイル変更監視には `@parcel/watcher` を採用する。

### 3.2 バックエンド・プロセス間通信（IPC）

* **IPC / RPC基盤**: **`oRPC`（公式 Electron Adapter） + `Zod`**
  * ローカルTCPポートを開かず、`MessagePort` / IPC経由でMainプロセスのプロシージャを完全型安全に呼び出す（`preload` の手書きボイラープレートを排除）。
  * `Zod` によるプロセス境界での実行時入力バリデーションと、型付きエラーハンドリングを強制する。
  * 将来CLIやMCPサーバー、ローカルHTTP API（Hono等）へ拡張する際もプロシージャ定義をそのまま再利用可能。

### 3.3 ローカルデータ永続化・認証管理

* **データベース & ORM**: **SQLite（またはWASM製の `PGlite`） + `Drizzle ORM`**
  * Workspace情報、Issue/PRのローカルキャッシュ、ADRメタデータ、図表インデックスを型安全に永続化。
  * アプリ起動時にDrizzle標準の `migrate()` で同梱SQLマイグレーションを自動適用し、配布後のスキーマ更新を安全に行う。
* **認証情報の保護**: **Electron `safeStorage` API**（macOS Keychain / Linux Secret Service / Windows DPAPI）

### 3.4 フロントエンド（Renderer）

* **UIフレームワーク**: React + Tailwind CSS（コンポーネント基盤に `shadcn/ui` 等を想定）
* **ルーティング**: **TanStack Router**（`createHashHistory` による型安全な画面遷移・ディープリンク管理）
* **状態管理（責務の厳格な分離）**:
  * **サーバー/IPC状態**: **TanStack Query**（`oRPC` と直結。Mainプロセスから取得する全データのキャッシュ・再取得・ファイル監視イベントからの `invalidateQueries` を一元管理）
  * **クライアントUI状態**: **Zustand**（選択中のWorkspace、ペイン開閉、図キャンバスのズーム・フィルタ状態など純粋なUI状態のみを担当。IPCデータはコピーしない）
  * **大量データ描画**: 必要に応じて **TanStack Table / TanStack Virtual** を併用し、数百件規模のIssue/PR一覧でも60fpsを維持する。
* **図表レンダリング**: Mermaid.js（ADR内図表） + `@xyflow/react`（React Flow）等（インタラクティブなアーキテクチャ・データフロー図）

### 3.5 アーキテクチャ・品質ガードレール

* **フロントエンド設計**: **FSD (Feature-Sliced Design)**
  * `app` / `pages` / `widgets` / `features` / `entities` / `shared` の単方向依存を徹底。
  * Main / Utilityプロセス側はFSDに縛られず、ドメイン・サービス単位のクリーンなモジュール構成とする。
* **仕様駆動開発（SDD） & 静的解析**:
  * **`AEL.sh`**: `.ael/` にコンポーネント境界・プロセス間ルール・設計判断を記述し、ASTベースで構造逸脱を機械チェックする。
  * **`Steiger`**: FSD公式リンターによるディレクトリ・レイヤー違反の自動検知。
  * **`Biome`**: 高速なフォーマット・リント。
* **Git戦略**: **GitHub Flow**

## 4. テスト戦略（4層テストピラミッド）

高速なフィードバックループとプロダクト品質を両立するため、**`Vitest` + `Playwright`** を中核とした4層で役割を分担する（MaestroはElectron非対応のため不採用）。

1. **静的・構造検査（ミリ秒単位）**: `TypeScript` + `Biome` + `Steiger` + `AEL.sh`
   * FSDレイヤー違反やMain / Renderer間の不正importを機械的にブロックする。
2. **単体・IPC結合テスト（最重点）**: **`Vitest`**
   * UIを起動せず、インメモリSQLite（Drizzle）＋ `oRPC` ルーター ＋ `.ael/`・ADR・Archify JSONパーサーを直接テストする。マイグレーション検証やエッジケースの大半をここで高速に担保する。
3. **コンポーネントテスト**: **`Vitest`**（Testing Library / Browser Mode）
   * 複雑なフィルタUIやZustandストアの状態遷移を検証する。
4. **デスクトップE2Eテスト（主要導線に厳選）**: **`Playwright` (`_electron`)**
   * テスト用ダミーGitリポジトリ（Fixture）とモック化されたGitHub APIを用い、「Workspace登録（ネイティブダイアログはスタブ化） → Issue/PR・ADR・図の表示 → PRからの図上ハイライト遷移 → ローカルファイル書き換え時のリアルタイム更新」を3OSのCI上で自動検証する。
   * Linuxヘッドレス環境（GitHub Actions等）では `xvfb-run` 経由で実行する。

## 5. CI/CD・リリース戦略（GitHub Actions）

### 5.1 CI（PR・マージ時の品質ゲート）

コスト最適化と高速なフィードバックを両立するため、2段階のワークフローを構成する。

* **Stage 1: 静的・単体チェック（全PR / `ubuntu-latest` / Node 22+）**
  * `Biome` / `tsc --noEmit` / `Steiger` / `ael check` / `Vitest` を実行し、規約違反やロジック不整合を数十秒で検知する。
* **Stage 2: E2Eテスト**
  * **PR時**: `ubuntu-latest` 上で `electron-vite build` → `xvfb-run` 経由の `Playwright (_electron)` を実行（失敗時のみTrace・スクリーンショットをArtifact保存）。
  * **`main` マージ時（または指定ラベル付与時）**: macOS / Windows / Linux の3OSマトリクスでE2E検証を実行する。

### 5.2 CD（3OSビルド・配布・段階的コード署名）

* **パッケージャー / リリース自動化**: **`electron-builder`** + **`release-please`**
  * Conventional Commitsに基づき、`release-please` でバージョン管理・CHANGELOG生成・リリースPR作成を自動化。
  * タグPushをトリガーに、3OSマトリクス（macOS: `.dmg` / `.zip`、Linux: `.AppImage` / `.deb`、Windows: `.exe` NSISユーザー単位インストール）でビルドし、GitHub Releasesへ自動公開する。
* **コード署名とアップデートの段階導入方針**:
  * **v1.0（初期リリース）**: **未署名でCDパイプラインを先行開通**させる。macOSでは未署名だと `electron-updater` が動作しないため、v1.0では「GitHub Releases APIで最新バージョンを確認し、リリースページへ誘導する更新通知UI」に留める。また、リリースノートには初回起動時の警告回避手順（macOSの `xattr -cr` 等）を定型文として自動挿入する。
  * **v1.x以降（本格配布フェーズ）**: GitHub Secretsへ証明書・公証情報を追加するだけで `electron-builder` の署名・Notarizationを無改修で有効化し、`electron-updater` によるアプリ内自動アップデートへ切り替える。