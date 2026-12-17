---
status: accepted
date: 2026-12-17
---

# v1 の GitHub 認証は gh CLI の認証情報の流用と PAT の 2 方式に絞り、OAuth Device Flow は見送る

## Context

Archadia は、Workspace に対応する GitHub リポジトリの Issue と PR（本文、ステータス、変更ファイル一覧、closing reference）を読み取るために、GitHub API の認証が必要になる。公開リポジトリは認証なしでも読めるが、未認証のレート制限は 1 時間あたり 60 リクエストで、複数の Workspace を同期するには足りない。

仕様書 v1.1 では、次の 3 方式をすべてサポートするとしていた。

1. GitHub OAuth Device Flow
2. Personal Access Token（PAT）の手動登録
3. ローカルの `gh` CLI の認証情報の自動検出と流用

一方、デザインモックには認証の UI がない。また、それぞれの方式には次のようなコストがある。

- **Device Flow** は、Archadia として GitHub に OAuth App を登録し、その client ID をアプリに埋め込んで管理する必要がある。デバイスコードの表示、ポーリング、期限切れ、組織の SSO 承認、トークンの失効と再認証など、UI の状態が多い。OAuth App のスコープは粗く、プライベートリポジトリを読むには `repo` スコープ（書き込みを含む）が必要になる。
- **gh CLI の流用**は、主な利用者（ローカルで開発する個人〜小規模チーム）の多くが既に `gh auth login` を済ませているので、設定なしで使い始められる。
- **PAT** は、fine-grained PAT であれば読み取り専用の権限に絞れる。gh CLI を使わない利用者の受け皿になる。

## Considered Options

- **A. gh CLI の流用と PAT の 2 方式**（採用）
- B. 3 方式すべて
- C. gh CLI の流用のみ
- D. Device Flow のみ（標準的な UX に一本化）

## Decision

**v1 の GitHub 認証は、(1) ローカルの gh CLI の認証情報の流用、(2) PAT の手動登録、の 2 方式とする。OAuth Device Flow は v1 では実装しない。**

具体的には次の通りとする。

1. **優先順位**: 有効な PAT が登録されていれば PAT を使う。無ければ gh CLI を使う。どちらも無ければ未認証として扱い、Issue/PR の領域に認証の案内を出す。
2. **gh CLI の流用**: gh CLI のトークンは、必要になるたびに `gh auth token --hostname github.com` を UtilityProcess または Main プロセスから実行して取得する。Archadia はこのトークンを DB にもキーチェーンにも保存しない（秘密情報を二重に持たない）。gh が見つからない、またはログインしていない場合は、この方式を使えないものとして扱う。
3. **PAT の保存**: PAT は Electron の `safeStorage` で暗号化し、暗号文だけをローカルに保存する。平文のトークンを SQLite、ログ、Renderer に渡さない。
4. **キーリングが使えない場合**: Linux で Secret Service / KWallet がロックされている、または存在しないために `safeStorage.isEncryptionAvailable()` が false を返す場合、PAT はそのセッションの間だけメモリに保持する。そのことを、ブロックしないバナーで知らせる。gh CLI の流用はこの影響を受けない。
5. **推奨する権限**: PAT は fine-grained PAT を推奨し、登録画面で必要な権限（Metadata、Contents、Issues、Pull requests のそれぞれ Read-only）を案内する。gh CLI のトークンは書き込み権限を持つことがあるが、Archadia は ADR-0002 に従って読み取り以外の API を呼ばない。
6. **アカウント**: v1 では github.com の 1 アカウントだけを扱う。GitHub Enterprise Server と、複数アカウントの切り替えは範囲外とする。
7. **UI**: 認証の状態の確認、PAT の登録・削除、gh CLI の検出結果の表示を行う画面をデザインモックに追加する。

## Consequences

### Positive

- gh CLI を使っている利用者は、設定なしで Issue/PR を閲覧できる。
- OAuth App の登録、client ID の管理、Device Flow の画面と状態遷移が不要になり、認証まわりの実装と UI が小さくなる。
- fine-grained PAT を使えば、読み取り専用の権限だけでプライベートリポジトリを扱える。
- gh CLI のトークンを保存しないので、gh 側でログアウトやトークンの更新をすれば、そのまま Archadia にも反映される。

### Tradeoffs

- gh CLI を使わない利用者は、PAT を自分で発行して貼り付ける必要がある。Device Flow と比べて最初の手間が大きい。
- gh CLI のトークンを使う場合、そのトークンが持つ権限（書き込みを含むことがある）を Archadia 側で狭めることはできない。安全性は「読み取り API しか呼ばない」という実装上の規律に頼る。
- gh CLI の実行ファイルの場所は OS やインストール方法によって異なり、Electron から起動したときの PATH には含まれないことがある（特に macOS で Finder から起動した場合）。代表的なインストール先を探す処理が必要になる。
- 複数の GitHub アカウントや組織ごとのトークンを使い分けることはできない。
- 仕様書 v1.1 にあった Device Flow を前提とする記述（ADR-0014 のサンプルなど）は、モックのサンプルデータも含めて修正が必要になる。

### 不採用とした選択肢の理由

- **B（3 方式すべて）**: Device Flow のために OAuth App の運用と多くの UI 状態を抱えるわりに、主な利用者は gh CLI か PAT で足りる。v1.x 以降、需要が確認できてから追加する。
- **C（gh CLI のみ）**: gh CLI を使わない利用者が一切使えなくなる。
- **D（Device Flow のみ）**: OAuth App のスコープは粗く、プライベートリポジトリを読むには書き込みを含む `repo` スコープが必要になる。読み取り専用という方針と合わない。
