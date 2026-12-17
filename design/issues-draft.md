# Issue 下書き（v1.0）

[仕様書 v1.2](./spec.md) と [ADR](./adr/) をもとにした、v1.0 までの Issue の下書き。レビュー後に `gh issue create` で登録する。

- **並び順**: 依存の順。「依存」に書いた Issue が閉じてから着手する。
- **粒度**: 基盤（Phase 0）を除き、UI から oRPC、DB、UtilityProcess まで一通り動く縦切りの単位にしている。
- **完了条件**: どの Issue も、CI の Stage 1（Biome / tsc / Steiger / `ael check` / Vitest）が通ることを前提とする。
- **ラベル案**: `type:feat` / `type:chore` / `type:design`、`area:*`、`phase:*`

---

## Phase 0: 基盤

### #1 リポジトリの初期化と開発基盤の整備

- **ラベル**: `type:chore` `area:infra` `phase:0`
- **依存**: なし
- **内容**:
  - electron-vite + TypeScript（strict）+ React + Tailwind CSS でプロジェクトを作る。
  - Renderer を FSD のレイヤー（`app` / `pages` / `widgets` / `features` / `entities` / `shared`）で構成し、Main（`src/main`）と UtilityProcess（`src/worker`）のディレクトリを用意する。
  - Biome、Steiger、Vitest を導入する。
  - 設計文書は `design/` に集約済み。`design/` は配布物と README に含めず、Biome・Steiger・tsc の対象からも外す。
  - GitHub Actions に CI の Stage 1（`ubuntu-latest` / Node 22）を作る。
  - Issue と PR のテンプレートを用意する（PR は Closing Reference で Issue に紐づける）。
- **完了条件**:
  - [ ] `npm run dev` で空のウィンドウが開く。
  - [ ] Renderer が `sandbox: true` / `contextIsolation: true` で起動する。
  - [ ] Stage 1 が PR ごとに動き、通る。

### #2 archadia 自身の AEL Spec を書き、CI で `ael check` を実行する

- **ラベル**: `type:chore` `area:ael` `phase:0`
- **依存**: #1
- **関連**: ADR-0001、ADR-0002
- **内容**:
  - `.ael/` に、モックの 8 つの Component を書く（Renderer、oRPC Bridge、Main Process、Keychain / Auth Vault、UtilityProcess、SQLite + Drizzle、GitHub Sync、AEL / ADR Parser）。
  - 「AEL Runner」（`ael` CLI の実行）を独立した Component にするか、AEL / ADR Parser に含めるかを決める。独立させる場合は、Component を 9 つにする。
  - `impl.Bind` で各 Component の担当ディレクトリを宣言する。
  - `forbids` で依存の禁止を書く（Renderer → `src/main/**`・`src/worker/**`、Workspace への書き込み API など）。
  - Invariant を書く。モックの `aelInvariants` を出発点にする。
  - CI の Stage 1 に `ael check` を加える（版を固定する）。
  - `.ael/` を CODEOWNERS で保護する。
- **完了条件**:
  - [ ] `ael check` がローカルと CI で通る。
  - [ ] Renderer から `src/main` を import すると、`ael check` が失敗することを確認した。

### #3 oRPC + Zod による IPC の骨組み

- **ラベル**: `type:feat` `area:ipc` `phase:0`
- **依存**: #1
- **関連**: ADR-0002
- **内容**:
  - oRPC の公式 Electron Adapter で、Renderer と Main を MessagePort でつなぐ。
  - Main と UtilityProcess の間の MessagePort もつなぐ。
  - Renderer 側を TanStack Query と結線する。
  - Zod による入出力の検証と、型付きのエラーの形を決める。エラーから OS のパスを取り除く。
  - CSP とナビゲーションの制御を入れる。外部 URL はブラウザで開く。
  - 疎通確認用のプロシージャを 1 つ作る（例: `app.version`）。
- **完了条件**:
  - [ ] Renderer から型安全にプロシージャを呼べる。
  - [ ] 不正な入力が Zod で拒否されることを、Vitest で確認した。
  - [ ] ローカルの TCP ポートを開いていない。

### #4 SQLite + Drizzle の導入と、起動時のマイグレーション

- **ラベル**: `type:feat` `area:db` `phase:0`
- **依存**: #1
- **内容**:
  - `better-sqlite3` + Drizzle ORM を導入する。WAL モードを有効にし、FTS5 が使えることを確認する。
  - DB は `userData` 配下に置く。
  - 起動時に `migrate()` で、同梱した SQL マイグレーションを適用する。
  - テスト用に、インメモリの DB を作るヘルパーを用意する。
- **完了条件**:
  - [ ] 起動時にマイグレーションが自動で適用される。
  - [ ] Vitest でインメモリの DB を使える。
  - [ ] 3OS のビルドで、ネイティブモジュールが読み込めることを確認した（#6 の CI で確認してよい）。

### #5 E2E テストの基盤

- **ラベル**: `type:chore` `area:test` `phase:0`
- **依存**: #1
- **内容**:
  - Playwright（`_electron`）を導入する。
  - テスト用の Git リポジトリ（Fixture）を作る仕組みを用意する。
  - GitHub API をモックする仕組みを用意する。
  - OS のダイアログをスタブに差し替える仕組みを用意する。
  - CI の Stage 2 を作る。PR ごとに `ubuntu-latest` で `xvfb-run` を使って実行し、失敗時だけ Trace を保存する。`main` へのマージ時は 3OS で実行する。
- **完了条件**:
  - [ ] アプリが起動し、ウィンドウが表示されることを確認する E2E テストが、3OS で通る。

### #6 3OS 向けの CD パイプライン（未署名）

- **ラベル**: `type:chore` `area:release` `phase:0`
- **依存**: #1、#4
- **内容**:
  - electron-builder で 3OS 向けにパッケージを作る（macOS は `.dmg` / `.zip`、Linux は `.AppImage` / `.deb`、Windows は NSIS のユーザー単位インストール）。
  - release-please で、Conventional Commits からバージョン、CHANGELOG、リリース PR を作る。
  - タグの Push をきっかけに GitHub Releases へ公開する。
  - リリースノートに、未署名のアプリの初回起動の手順（macOS の `xattr -cr` など）を自動で挿入する。
- **完了条件**:
  - [ ] テスト用のタグで、3OS 分のパッケージが Releases に公開される。
  - [ ] 各 OS でパッケージを起動できる。

### #7 `ael` CLI の同梱と実行基盤

- **ラベル**: `type:feat` `area:ael` `phase:0`
- **依存**: #3、#6
- **関連**: ADR-0001
- **内容**:
  - AEL の版を 1 箇所で固定する。
  - ビルド時に、3OS 分のバイナリを GitHub Releases から取得し、チェックサムを検証する。
  - 取得したバイナリを `extraResources` に同梱する。
  - UtilityProcess から CLI を実行するランナーを作る。タイムアウト、終了コードの解釈（0 / 1 / 2 / 3 / 70）、標準出力の JSON の取り込みを扱う。
  - `ael dev json-schema --all` の出力をリポジトリに保存する。
  - 出力の形が保存した JSON Schema と一致することを確認する契約テストを作る。
- **完了条件**:
  - [ ] パッケージ版のアプリから、3OS で `ael --version` を実行できる。
  - [ ] 契約テストが CI で通る。

### #8 認証画面と空状態・エラー状態のデザイン追加

- **ラベル**: `type:design` `area:ui` `phase:0`
- **依存**: なし
- **関連**: ADR-0004、ADR-0005
- **内容**: デザインモックに、次の画面と状態を追加する。
  - GitHub 認証の画面: 状態の表示、PAT の登録と削除、gh CLI の検出結果、キーリングが使えないときのバナー。
  - ADR ディレクトリの上書き設定。
  - 空状態とエラー状態: `.ael/` が無い、AEL のバージョンがサポート外、AEL Spec の検証に失敗した、未認証、オフライン、Flow が無い、GitHub 以外の origin。
  - Unmapped File の表示。
  - PR → ADR のリンクがどの経路か（Component 経由か、本文での参照か）の表示。
  - 存在しない component id の警告。
- **完了条件**:
  - [ ] モックとコンポーネントカタログに反映されている。

---

## Phase 1: 画面の骨格

### #9 共通 UI の移植とテーマ

- **ラベル**: `type:feat` `area:ui` `phase:1`
- **依存**: #1
- **内容**:
  - コンポーネントカタログの `shared/ui` を移植する（StatusPill、CompIcon、SlidingPillSwitch、AmbientMeshBackdrop）。
  - ライト / ダーク テーマの切り替え（⌘⇧L）を作る。
  - アニメーションの切り替えを作る。OS の「視差効果を減らす」設定にも従わせる。
  - UI 環境のコンテキスト（`ui-env-context`）を用意する。
  - TanStack Router で、ホームと Workspace のルートを作る（`createHashHistory`）。
- **完了条件**:
  - [ ] テーマとアニメーションの設定が、再起動後も保たれる。
  - [ ] コンポーネントテストがある。

### #10 ホーム画面（Workspace が無い状態）

- **ラベル**: `type:feat` `area:home` `phase:1`
- **依存**: #3、#9
- **内容**:
  - エンブレム（EmblemAsciiArt）とワードマーク（ArchadiaAsciiLogo）を移植する。
  - フローティングのトップバーを作る。
  - バージョン表示のポップオーバーを作る（`app.version` を使う）。
  - Workspace が 0 件のときの空状態を作る。
- **完了条件**:
  - [ ] モックと同じ見た目で表示される。
  - [ ] アニメーションを切ったときに、静止表示になる。

---

## Phase 2: Workspace

### #11 Workspace の登録と一覧

- **ラベル**: `type:feat` `area:workspace` `phase:2`
- **依存**: #4、#10
- **関連**: ADR-0003
- **内容**:
  - 「Register Local Git Clone」フォームを作る。パスのテキスト入力と、OS のフォルダ選択ダイアログを開く「Browse」ボタンを置く。
  - パスを `git rev-parse --show-toplevel` でルートに正規化する。正規化したときはトーストで知らせる。
  - Git リポジトリでない場合は、エラーにする。
  - 二重登録を防ぎ、既に登録済みなら、その Workspace を開く。
  - `origin` の URL から、GitHub の owner と name を取り出す。GitHub 以外なら、Issue/PR 機能を無効にする。
  - ホーム画面の Workspace 一覧、ピッカー、絞り込みを作る。
  - Workspace の登録解除を作る。関連するローカルデータも削除する。
- **完了条件**:
  - [ ] E2E: ダイアログのスタブを使って登録し、一覧に表示される。
  - [ ] サブディレクトリ、Git でないディレクトリ、二重登録、GitHub 以外の origin の各ケースを Vitest で確認した。

### #12 Workspace コックピットの骨格とファイル監視

- **ラベル**: `type:feat` `area:workspace` `phase:2`
- **依存**: #11
- **内容**:
  - Workspace のヘッダーを作る。組織名、リポジトリ名、ブランチ（長い名前は省略する）、ホームへ戻る操作を置く。
  - Spatial Canvas と Split-Pane IDE の切り替えを作る。中身は空でよい。
  - UtilityProcess で `@parcel/watcher` を動かし、`.ael/**`（`.ael/.gen/` を除く）、ADR ディレクトリ、`.git/HEAD` を監視する。デバウンスしたうえで Renderer の `invalidateQueries` につなぐ。
  - Workspace を切り替えたときに、監視と MessagePort を片付ける。
  - Git の読み取り操作のラッパーを作る。作業ツリーを変更しない操作だけを許す（ADR-0002）。
- **完了条件**:
  - [ ] E2E: Fixture でブランチを切り替えると、ヘッダーの表示が更新される。
  - [ ] E2E: 操作の前後で、Fixture リポジトリに差分が無い。

---

## Phase 3: AEL と図

### #13 AEL Spec の読み込み

- **ラベル**: `type:feat` `area:ael` `phase:3`
- **依存**: #7、#12
- **関連**: ADR-0001
- **内容**:
  - `ael map --json` と `ael inspect --all --json` を実行し、Zod で検証して、Component、`impl.Bind`、`uses`、Invariant、Flow のスナップショットを DB に保存する。
  - `.ael/` の変更をきっかけに、読み込み直す。
  - 次の状態を区別して扱う: `.ael/` が無い、検証に失敗した、AEL のバージョンがサポート外、CLI がエラーになった。
- **完了条件**:
  - [ ] archadia 自身の `.ael/` を Fixture にしたテストで、Component の一覧が取得できる。
  - [ ] 各エラー状態を Vitest で確認した。

### #14 AEL Status の表示

- **ラベル**: `type:feat` `area:ael` `phase:3`
- **依存**: #13
- **内容**:
  - `ael check --json` を実行し、違反の有無と件数を、ホーム画面の Workspace 一覧とヘッダーに表示する。
  - ファイル監視をきっかけに、再実行する。
- **完了条件**:
  - [ ] E2E: Fixture に違反を入れると、表示が変わる。

### #15 Architecture モードの図（Spatial Canvas）

- **ラベル**: `type:feat` `area:canvas` `phase:3`
- **依存**: #13
- **関連**: ADR-0007、ADR-0008
- **内容**:
  - UtilityProcess で、ELK.js による自動レイアウトを計算する（layered、左から右、直角のエッジ経路、id の辞書順、`parent` は入れ子のノードにする）。
  - 計算結果は、入力のハッシュをキーにして DB にキャッシュする。
  - React Flow の上に、カスタムノード（ArchNodeCard）とカスタムエッジ（直角の折れ線）を作る。
  - Spatial Canvas にズーム、全体表示、ズーム率の表示を作る。
  - 背景（AmbientMeshBackdrop）を置く。
  - ノードを選択したら、選択状態を Zustand に置く。
  - `.ael/` が無い場合の空状態を作る。
- **完了条件**:
  - [ ] 同じ Spec から同じレイアウトが得られることを、Vitest で確認した。
  - [ ] モックと同じ見た目で表示される。
  - [ ] E2E: archadia の Fixture で図が表示される。

### #16 ノードのドラッグと位置のリセット

- **ラベル**: `type:feat` `area:canvas` `phase:3`
- **依存**: #15
- **関連**: ADR-0002、ADR-0008
- **内容**:
  - ドラッグした位置を、Workspace・モード・component id をキーにして DB に保存する。
  - ドラッグしたノードにつながるエッジの経路を、その場で計算し直す（モックの `orthogonal-path`）。
  - 「Reset Node Positions」を作る。
  - Spec が変わったときの扱い: 残っている id の位置は保ち、消えた id の位置は使わない。
- **完了条件**:
  - [ ] 再起動後も、ドラッグした位置が保たれる。
  - [ ] Reset で自動レイアウトに戻る。

### #17 Data Flow モード

- **ラベル**: `type:feat` `area:canvas` `phase:3`
- **依存**: #15
- **内容**:
  - Flow のステップの並びから、ノードとエッジを作り、ELK で配置する。
  - Architecture モードと Data Flow モードを切り替えられるようにする。
  - Flow が無いときの空状態を作る。
- **完了条件**:
  - [ ] Flow を持つ Fixture で表示できる。
  - [ ] Flow を持たない Fixture で空状態が表示される。

### #18 Component の Inspector

- **ラベル**: `type:feat` `area:canvas` `phase:3`
- **依存**: #15
- **内容**:
  - 選択した Component の Inspector を作る。名前、種別、説明、担当パス（`owns`）、Invariant を表示する。
  - 関係する PR と ADR の欄は、場所だけ用意する（中身は #21、#26 で埋める）。
  - Inspector を開閉できるようにする。
- **完了条件**:
  - [ ] モックと同じ見た目で表示される。

---

## Phase 4: ADR

### #19 ADR の検出・一覧・詳細

- **ラベル**: `type:feat` `area:adr` `phase:4`
- **依存**: #12
- **関連**: ADR-0005
- **内容**:
  - 慣例的なディレクトリを順に探して、ADR を検出する。
  - Workspace ごとの ADR ディレクトリの上書き設定を作り、DB に保存する。
  - `NNNN-` で始まるファイルを対象にし、表示 ID（`ADR-0012`）を付ける。
  - MADR と Nygard 形式を解釈し、Context / Decision / Consequences（Positive / Tradeoffs）のカード（AdrDecisionCards）で表示する。
  - status と date は、frontmatter または本文の "Status:" 行から読む。
  - 解釈できない ADR は、Markdown をそのまま描画する。
  - ADRs ドロワーと ADR の詳細モーダルを作る。
- **完了条件**:
  - [ ] MADR、Nygard、解釈できない ADR の各 Fixture を Vitest で確認した。
  - [ ] E2E: ADR ファイルを書き換えると、表示が更新される。

### #20 ADR 内の図

- **ラベル**: `type:feat` `area:adr` `phase:4`
- **依存**: #19
- **内容**:
  - Mermaid の `sequenceDiagram` をパースし、SequenceDiagramSVG で描く（全角文字の幅の計算を含む）。
  - 対応しない構文（`alt`、`loop` など）を含む場合と、他の種類の図は、Mermaid.js で描き、テーマを当てる。
- **完了条件**:
  - [ ] パーサーのテストがある。
  - [ ] 対応しない構文で、Mermaid.js に切り替わることを確認した。

### #21 Component Link（ADR ↔ Component）

- **ラベル**: `type:feat` `area:adr` `phase:4`
- **依存**: #18、#19
- **関連**: ADR-0005
- **内容**:
  - frontmatter の `components:` を読み、ADR と Component を結び付ける。
  - 存在しない id には、ADR の一覧と詳細に警告を出す。
  - Inspector に、関係する ADR を表示する。
  - ADR の詳細に、関係する Component を表示し、図のノードへ移動できるようにする。
- **完了条件**:
  - [ ] 存在しない id のケースを含めて、Vitest で確認した。

---

## Phase 5: GitHub

### #22 GitHub 認証（gh CLI と PAT）

- **ラベル**: `type:feat` `area:auth` `phase:5`
- **依存**: #3、#8
- **関連**: ADR-0004
- **内容**:
  - gh CLI の実行ファイルを探す（Finder から起動したときの PATH も考慮する）。
  - トークンは、必要なときに `gh auth token --hostname github.com` で取得する。保存はしない。
  - PAT を `safeStorage` で暗号化して保存し、削除もできるようにする。
  - 優先順位: PAT → gh CLI → 未認証。
  - キーリングが使えないときは、PAT をセッションの間だけメモリに保持し、バナーで知らせる。
  - 認証画面を作る（#8 のデザイン）。
- **完了条件**:
  - [ ] 平文のトークンが DB、ログ、Renderer に出ないことを、テストで確認した。
  - [ ] 各方式と、キーリングが使えない場合を確認した。

### #23 Issue / PR の同期と一覧

- **ラベル**: `type:feat` `area:github` `phase:5`
- **依存**: #11、#22
- **内容**:
  - REST API で、Open の PR と Issue、および直近 30 日以内に閉じたものを取得する。
  - ETag による条件付きリクエストを使う。
  - 同期の頻度: 全 Workspace は 10 分ごと、開いている Workspace は 1 分ごと。手動の更新ボタンも置く。
  - レート制限（二次制限を含む）を守る。オフラインのときはキャッシュを表示する。
  - PRs / Issues のドロワーを作る（PrListItem、IssueCard）。
  - ホーム画面に Open PR 数を表示する。
- **完了条件**:
  - [ ] モックした API で、ETag による 304 の扱いを確認した。
  - [ ] E2E: ドロワーに PR と Issue が表示される。

### #24 PR と Issue の詳細とディープリンク

- **ラベル**: `type:feat` `area:github` `phase:5`
- **依存**: #23
- **内容**:
  - PR の詳細を作る。本文、ステータス、作成者、ブランチ、追加・削除の行数、変更ファイルの一覧を表示する。変更ファイルは、PR を開いたときに取得する。
  - Issue の詳細を作る。
  - GitHub のページ（PR、Files タブ、Issue）をブラウザで開くディープリンクを置く。
  - 変更ファイルが 3,000 件を超えるときの表示を作る。
- **完了条件**:
  - [ ] E2E: PR の詳細からディープリンクで外部ブラウザが開く（スタブで確認する）。

---

## Phase 6: 相互リンク（コア機能）

### #25 PR の影響判定

- **ラベル**: `type:feat` `area:impact` `phase:6`
- **依存**: #13、#24
- **関連**: ADR-0006
- **内容**:
  - UtilityProcess で、変更ファイルを `owns` グロブと照合する（picomatch）。名前が変わったファイルは、変更前と変更後の両方のパスで照合する。`[ael] ignore` は除外する。
  - Impacted Component ごとに、ファイル数と追加・削除の行数を集計する。
  - Unmapped File を求める。
  - PR の詳細の変更ファイルの行に、Component を表示する（`ChangedFileRow` の `targetNodeSlot`）。
  - PR の詳細に Unmapped のグループを表示する。
- **完了条件**:
  - [ ] 複数の Component に一致するファイル、名前の変更、ignore の各ケースを Vitest で固定した。
  - [ ] 1,000 ファイル規模の性能テストがある。

### #26 PR Impact Overlay

- **ラベル**: `type:feat` `area:impact` `phase:6`
- **依存**: #16、#17、#25
- **内容**:
  - PR Impact Dropdown を作る。
  - Impacted Component と、強調するエッジを図に重ねる。Architecture モードでは両端が影響を受けているエッジ、Data Flow モードでは影響を受けている区間を強調する。
  - 強調のアニメーション（エッジ上の粒子、背景の変化）を作る。アニメーションの設定に従わせる。
  - Inspector に、その Component に影響する PR と変更ファイルを表示する。
- **完了条件**:
  - [ ] E2E: PR を選ぶと、該当するノードが強調される。

### #27 Closing Reference と PR・Issue・ADR のリンク

- **ラベル**: `type:feat` `area:impact` `phase:6`
- **依存**: #21、#25
- **関連**: ADR-0006
- **内容**:
  - GraphQL API の `closingIssuesReferences` から、PR と Issue のリンクを取得する。
  - PR → ADR を求める。Component 経由のものと、本文中の参照（`ADR-0012` 表記とパス）の和集合にする。
  - Issue → Component、Issue → ADR、ADR → PR を求める。
  - リンクがどの経路かを区別して表示する。
  - 各詳細画面から、関連する PR・Issue・ADR・Component へ移動できるようにする（TanStack Router）。
- **完了条件**:
  - [ ] すべてのリンクの規則を、Vitest で固定した。

---

## Phase 7: 仕上げ

### #28 Split-Pane IDE

- **ラベル**: `type:feat` `area:ide` `phase:7`
- **依存**: #18、#21、#24
- **内容**:
  - 左側に Workspace のツリーを作る。`.ael/`、ADR ディレクトリ、Component、PR、Issue のグループを開閉できるようにする。
  - 上段に図、下段に詳細ビューア（Component、PR、ADR、Issue）を置く。
  - 分割の比率のプリセット（30/70、50/50、70/30）とドラッグを作る。
  - 図の領域を折りたためるようにする。
  - Spatial Canvas と Split-Pane IDE で、別々のビューポートを持たせる。
- **完了条件**:
  - [ ] モックと同じ見た目で表示される。
  - [ ] 長いパスが折り返しまたは省略され、横スクロールが出ない。

### #29 ⌘K のコマンドパレット

- **ラベル**: `type:feat` `area:search` `phase:7`
- **依存**: #19、#23
- **内容**:
  - FTS5 の索引を作る（ADR の本文、PR と Issue のタイトルと本文）。
  - Component、PR、Issue、ADR、コマンド（ビューの切り替え、PR Impact Overlay の選択、ホームへ戻る）を検索できるようにする。
- **完了条件**:
  - [ ] オフラインでも検索できる。
  - [ ] E2E: ⌘K から PR Impact Overlay を選べる。

### #30 更新の通知

- **ラベル**: `type:feat` `area:release` `phase:7`
- **依存**: #10
- **内容**:
  - 起動時と、その後 24 時間ごとに、GitHub Releases の最新版を確認する。
  - 新しい版があれば、バージョン表示のポップオーバーにリリースページへのリンクを出す。
- **完了条件**:
  - [ ] モックした API で、新しい版がある場合と無い場合を確認した。

### #31 主要な導線の 3OS E2E と v1.0 リリース

- **ラベル**: `type:chore` `area:test` `phase:7`
- **依存**: #26、#27、#28、#29、#30
- **内容**:
  - 仕様書 4 章の 5 つの導線を、3OS の E2E テストでそろえる。
  - リリースノートの定型文を確認する。
  - v1.0.0 を公開する。
- **完了条件**:
  - [ ] 3OS の E2E が通る。
  - [ ] v1.0.0 が GitHub Releases に公開されている。
