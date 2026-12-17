---
status: accepted
date: 2026-12-17
---

# PR・Issue・ADR・Component の間のリンクは、明示された情報から機械的に導けるものだけに限る

## Context

Archadia のコア差別化機能は、「Now（Issue/PR）」「Why（ADR）」「What（Component）」を相互にリンクし、PR Impact Overlay で図の上に PR の影響を示すことである。デザインモックのサンプルデータには、次のリンクが登場する。

- PR → 影響を受ける Component（`impactedNodes`）と、変更ファイルごとの Component（`changedFiles[].componentId`）
- PR → 影響を受けるエッジ（`impactedEdges`）
- PR → 関係する ADR（`relatedAdrs`）と Issue（`relatedIssues`）
- Issue → ADR（`linkedAdr`）、PR（`linkedPr`）、Component（`impactedComponents`）
- ADR → Component（`impactedComponents`）と PR（`relatedPrs`）

モックではこれらが手で書かれた値になっており、実際に何から導くかが決まっていなかった。仕様書 v1.1 は「ファイルパスやメタデータで決定論的に相互リンクする」こと、アプリ自身で LLM による推論を行わないことを掲げている。

## Considered Options

- **A. 明示された情報（ファイルパス、AEL の所有グロブ、ADR の frontmatter、PR 本文の参照、GitHub の closing reference）から機械的に導けるリンクだけを作る**（採用）
- B. A に加えて、ラベル・タイトル・本文の文字列の類似度などからの推測でリンクを補う
- C. A に加えて、LLM による推論でリンクを補う

## Decision

**Archadia が表示するリンクは、すべて次の規則で機械的に導く。規則に当てはまらないものはリンクしない。**

### 1. PR → Component（影響判定）

- PR の変更ファイル一覧は GitHub API（`GET /repos/{owner}/{repo}/pulls/{number}/files`）から取得する。名前が変わったファイルは、変更前と変更後の両方のパスを判定に使う。
- 各変更ファイルのパスを、AEL Spec の `impl.Bind` の `owns` グロブと照合する。一致した**すべての** Component に、そのファイルの変更を数える（最も具体的なグロブだけを選ぶ、といった優先順位は付けない）。
- AEL の `kcl.mod` の `[ael] ignore` に一致するファイルは、照合の対象外とする。
- 照合に使う AEL Spec は、Workspace の現在の作業ツリーにある Spec とする（PR のブランチ上の Spec ではない）。
- どの Component にも一致しなかった変更ファイルは、**Unmapped File** として扱い、ドロワーと Inspector に「Unmapped」というグループで表示する。
- Component ごとに、変更ファイル数と追加・削除行数を集計する。
- GitHub API が返す変更ファイルは最大 3,000 件である。それを超える PR では、判定が不完全であることを表示する。

### 2. PR → エッジ

- Architecture モードでは、`uses` によるエッジの**両端**の Component がどちらも影響を受けている場合に、そのエッジを強調表示する。
- Data Flow モードでは、Flow の連続する 2 つのステップに対応する Component がどちらも影響を受けている場合に、その区間を強調表示する。

### 3. PR → ADR

次の 2 つの和集合とする。

- 影響を受けた Component のいずれかを frontmatter の `components` に含む ADR（ADR-0005）
- PR の本文に書かれた ADR への参照。`ADR-0012` のような表記（大文字・小文字と 4 桁未満のゼロ埋めの違いを許容する）と、ADR ファイルのリポジトリ内パスの 2 種類を認識する。

画面では、どちらの経路でリンクしたかを区別して表示する（「影響する Component 経由」「本文で参照」）。

### 4. PR ↔ Issue

- GitHub の closing reference（`Closes #219` などのキーワードや、GitHub の画面で手動で関連付けたもの）だけを使う。GraphQL API の `closingIssuesReferences` から取得する。
- 本文中の単なる `#219` の言及はリンクにしない。

### 5. Issue → Component / ADR

- Issue → Component は、その Issue に closing reference で紐づく PR の影響判定の和集合とする。
- Issue → ADR は、Issue の本文に書かれた ADR への参照（3 と同じ規則）と、紐づく PR を経由した ADR の和集合とする。
- ラベル、タイトル、本文の内容から Component を推測することはしない。紐づく PR の無い Issue は、Component とのリンクを持たない。

### 6. ADR → PR

- 3 の逆引きとする。つまり、その ADR にリンクする PR の一覧である。

## Consequences

### Positive

- 同じ入力（作業ツリーの AEL Spec、ADR、GitHub のデータ）からは、どのマシンでも同じリンクが得られる。テストでも結果を固定して検証できる。
- 利用者は、リンクがなぜ張られたかを規則から説明できる。表示上も経路を区別するので、リンクを信頼しやすい。
- Unmapped File の表示が、AEL Spec の所有グロブが古くなっていることに気付く手がかりになる。
- LLM の API の費用や遅延、外部へのデータ送信が発生しない。

### Tradeoffs

- 書き手が明示しない限りリンクは作られない。ADR に `components` を書かない、PR で closing reference を使わない、といった運用では、リンクがまばらになる。
- 紐づく PR が無い Issue（まだ着手されていない Issue）は、図の上に何も示せない。
- 作業ツリーの Spec を使うため、PR 自身が `.ael/` を変更している場合、その変更はその PR の影響判定に反映されない。ローカルで PR のブランチをチェックアウトすれば反映される。
- 1 つのファイルが複数の Component の `owns` に一致すると、そのファイルの変更行数は複数の Component に重複して数えられる。Component ごとの合計を足し合わせても、PR 全体の行数と一致しない。
- closing reference の取得に GraphQL API が必要になり、REST API と ETag による同期と、2 種類の API を併用することになる。

### 不採用とした選択肢の理由

- **B（文字列の類似度などによる推測）**: 結果が入力の細かな違いで変わり、リンクが誤っていても理由を説明できない。
- **C（LLM による推論）**: 仕様書 v1.1 で、アプリ自身による LLM 生成を行わないと決めている。費用、遅延、非決定性、リポジトリの情報を外部に送ることの問題がある。
