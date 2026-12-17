---
status: accepted
date: 2026-12-17
---

# ADR と Component の結び付けを、ADR の frontmatter の `components:` だけで表す

## Context

Archadia は、ADR（Workspace 内の Markdown ファイル）と Component（AEL Spec のエンティティ）を相互にリンクする。Inspector では「この Component に関係する ADR」を、ADR の詳細では「この ADR が扱う Component」を表示し、PR → ADR の逆引きもこのリンクを経由する（ADR-0006）。

このリンクをどこに、どう書くかには複数の候補がある。

- AEL Spec の中には **Decision** エンティティがあり、`governs` で Component を参照できる。ただし Decision は ADR とは別物で、status や consequences の項目を持たず、Markdown ファイルとの対応付けの仕組みもない。
- AEL の `impl.Bind` で Decision に ADR ファイルを所有させる書き方も考えられるが、AEL の既定の設定では `docs/**` が所有の対象外であり、ソースコードの所有を表す仕組みを文書に流用することになる。
- ADR の本文から Component 名を推測する方法は、決定論的でない。

また、ADR がどこにあるか、どういう書式かも Workspace によって異なる。モックのサンプルデータでも `docs/adr` と `docs/architecture/decisions` が混在している。ADR の書式としては、MADR と Michael Nygard 形式が広く使われている。

## Considered Options

### リンクの書き方

- **A. ADR の YAML frontmatter に `components: [<AEL component id>, ...]` を書く**（採用）
- B. AEL Spec の Decision エンティティから ADR ファイルを参照する（`impl.Bind` やファイル名の命名規則で対応付ける）
- C. ADR の本文や Component の説明文から、名前の一致で推測する
- D. Archadia のローカル DB に、ユーザーが手動で対応を登録する

### ADR の検出

- **a. 慣例的なディレクトリを自動で探し、Workspace ごとの上書き設定をローカル DB に持つ**（採用）
- b. リポジトリ内の設定ファイルで指定させる
- c. リポジトリ全体から ADR らしい Markdown を探す

## Decision

**ADR と Component の結び付けは、ADR の YAML frontmatter の `components:` に書かれた AEL の component id だけで表す。推測によるリンクは作らない。**

具体的には次の通りとする。

1. **書式**: `components` は AEL の component id（snake_case のスラッグ）の配列とする。

   ```markdown
   ---
   status: accepted
   date: 2026-12-17
   components: [orpc_bridge, keychain_vault]
   ---

   # In-Memory oRPC over Electron MessagePort
   ```

2. **存在しない id**: AEL Spec に存在しない id が書かれていた場合、リンクは作らず、ADR の詳細と ADR 一覧に警告を表示する。AEL Spec が無い Workspace では、`components` は表示だけ行い、リンクはしない。
3. **AEL Decision との関係**: AEL Decision は ADR として表示しない。Inspector の「AEL」セクションで、Invariant などと同じく Spec のエンティティとして表示する。
4. **ADR の検出**: 次のディレクトリを、この順に探す。最初に見つかったものを使う。
   - `docs/adr`
   - `docs/adrs`
   - `docs/decisions`
   - `docs/architecture/decisions`
   - `adr`

   見つからない場合や別の場所にある場合は、Workspace ごとに ADR ディレクトリを指定でき、その設定はローカル DB に保存する（ADR-0002）。対象は、そのディレクトリ直下の `.md` ファイルのうち、ファイル名が `NNNN-` で始まるものとする。
5. **ADR の番号と表示 ID**: ファイル名の先頭の数字を ADR の番号とし、画面では `ADR-0012` のように表示する。
6. **書式の解釈**: MADR と Nygard 形式の見出し（Context / Decision / Consequences と、その日本語・MADR の別名）を認識し、Context・Decision・Consequences をカードとして表示する。Consequences の中の Positive / Negative（MADR の "Good, because" / "Bad, because" を含む）は、モックの Positive / Tradeoffs の表示に対応させる。status と date は frontmatter から読み、無ければ本文の "Status:" 行から読む。
7. **解釈できない ADR**: 見出しを認識できない ADR は、カード表示をせず、Markdown 全体をそのまま描画する。Mermaid のコードブロックは、どちらの場合も図として描画する。

## Consequences

### Positive

- リンクが明示的に書かれたものだけになり、影響判定と ADR の逆引きの結果を毎回同じにできる。
- ADR を書く人が、ADR のファイルだけを見てどの Component に関係するかを把握・編集できる。
- 存在しない id の警告によって、Component の名前変更や削除に ADR が追いついていないことに気付ける。
- リポジトリに Archadia 用の設定ファイルを置かずに済む。

### Tradeoffs

- 既存の ADR を Archadia でリンクさせるには、frontmatter に `components` を追記する作業が要る。frontmatter を使っていない Nygard 形式の ADR では、frontmatter を新たに足すことになる。
- `components` という frontmatter のキーは Archadia 独自の約束事であり、他のツールでは意味を持たない。
- ADR ディレクトリの指定がマシンごとになり、チームで共有されない（ADR-0002 のトレードオフと同じ）。
- 複数の ADR ディレクトリを同時に扱うことはできない。
- AEL Decision と ADR が別々に存在するため、同じ判断を両方に書くと内容がずれる可能性がある。どちらに何を書くかの運用指針は、利用者向けのドキュメントで示す。

### 不採用とした選択肢の理由

- **B（AEL Decision から参照）**: AEL に ADR ファイルとの対応付けの仕組みがなく、`impl.Bind` を文書に流用すると `docs/**` の既定の除外設定と衝突する。ADR を書く人が、リンクのために `.ael/` を編集する必要も出てくる。
- **C（推測）**: 結果が決定論的でなく、名前の表記ゆれで結果が変わる。コア価値である「決定論的な相互リンク」に反する。
- **D（手動登録）**: リンクがマシンごとになり、チームで共有できない。ADR の内容とリンクが別々の場所で管理される。
- **b（リポジトリの設定ファイル）**: ADR-0002 に反する。
- **c（全体探索）**: 何を ADR とみなすかが曖昧で、無関係な Markdown を拾う。大きなリポジトリでは走査のコストも大きい。
