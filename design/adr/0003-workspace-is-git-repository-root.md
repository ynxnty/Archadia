---
status: accepted
date: 2026-12-17
---

# Workspace の単位を Git リポジトリのルートとし、モノレポも 1 つの Workspace として扱う

## Context

Workspace は Archadia の最上位の単位で、ホーム画面の一覧、ファイル監視、GitHub 同期、AEL Spec の読み込み、ローカル DB の保存単位のすべてがこれにぶら下がる。

デザインモックのサンプルデータには、Workspace の `localPath` がモノレポ内のパッケージのディレクトリ（`~/dev/acme-cloud-platform/enterprise-observability-monorepo/packages/collector-core`）を指している例があった。一方で、Workspace に関係する外部の単位は、どれもリポジトリのルートに紐づいている。

- GitHub のリポジトリ、Issue、PR はリポジトリ単位である。PR の変更ファイルのパスもリポジトリのルートからの相対パスで返る。
- AEL Spec（`.ael/`）はリポジトリのルートに置かれ、`impl.Bind` の `owns` グロブもルートからの相対パスで書かれる。モノレポの分割は AEL の subsystem（`.ael/<subsystem>/*.k`）と Component の `parent` で表現される。
- `.git/HEAD` によるブランチの検知もリポジトリ単位である。

## Considered Options

- **A. Workspace = Git リポジトリのルート 1 つ**（採用）
- B. Workspace = 任意のディレクトリ（モノレポ内のパッケージも可）
- C. A を基本としつつ、Workspace の中に「表示範囲（スコープ）」としてサブディレクトリを持てるようにする

## Decision

**Workspace は、ローカルに clone された Git リポジトリのルート 1 つとする。モノレポもリポジトリ全体で 1 つの Workspace とする。**

具体的には次の通りとする。

1. **登録時の正規化**: 登録時にユーザーがサブディレクトリを指定した場合、`git rev-parse --show-toplevel` でルートに正規化する。正規化したことはトーストで知らせる。Git リポジトリでないディレクトリは登録できない。
2. **重複**: 同じルートを 2 回登録することはできない。既に登録済みであれば、その Workspace を開く。
3. **GitHub との対応**: Workspace と GitHub リポジトリの対応は、リモート `origin` の URL から決める。`origin` が無い、または GitHub 以外を指す場合は、Issue/PR 機能を無効にした Workspace として登録する（ADR とアーキテクチャ図は使える）。
4. **git worktree**: `git worktree` で作られた別の作業ツリーは、ルートが異なるので別の Workspace として扱う。
5. **モノレポの分割表示**: パッケージ単位で絞り込んで見る機能は、Workspace を分けるのではなく、将来 AEL の subsystem / `parent` を使ったフィルタとして提供する（v1 の範囲外）。

## Consequences

### Positive

- Workspace、GitHub リポジトリ、AEL Spec、ファイル監視の単位が一致し、パスの基準点が常にリポジトリのルートになる。パスの相対化・正規化の処理が 1 通りで済む。
- 同じリポジトリを別々の Workspace として重複して同期することがなく、GitHub API のレート制限を無駄に使わない。
- PR の影響判定で、パッケージをまたぐ変更も取りこぼさない。

### Tradeoffs

- 大きなモノレポでは、1 つの Workspace に多数の Component・PR・Issue が入る。v1 では、パッケージ単位で絞り込むことができない。
- モックのサンプルデータと `WorkspaceHeader` のパス表示は、ルートを指すように修正する必要がある。
- GitHub 以外のホスト（GitLab など）や GitHub Enterprise Server のリポジトリでは Issue/PR 機能が使えない。

### 不採用とした選択肢の理由

- **B（任意のディレクトリ）**: GitHub の PR のパスや AEL のグロブとの間で、パスの基準点を変換する処理が必要になる。同じリポジトリの別パッケージを登録すると、同期と監視が重複する。
- **C（スコープ付き Workspace）**: 方向性としては妥当だが、AEL の subsystem との対応や、スコープ外の変更を含む PR の見せ方など、決めることが多い。v1 では見送り、必要になったらフィルタとして追加する。
