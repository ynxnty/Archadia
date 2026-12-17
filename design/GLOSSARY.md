# Archadia

ローカルに clone した Git リポジトリを束ね、「Now（Issue/PR）」「Why（ADR）」「What（アーキテクチャ）」を決定論的に相互リンクして俯瞰する開発コックピット。

## Language

### リポジトリと仕様

**Workspace**:
Archadia に登録された、ローカルの Git リポジトリのルート 1 つ。モノレポでもリポジトリ全体で 1 Workspace とする。
_Avoid_: Project, Repo（UI 表示以外）, Package

**AEL Spec**:
Workspace の `.ael/` に置かれた、AEL（ael.sh）で記述された機械検査可能な仕様一式。Archadia のアーキテクチャ図の唯一のデータソース。
_Avoid_: .ael ファイル, 仕様定義, Archify JSON

**Component**:
AEL Spec で定義されたコンポーネント。アーキテクチャ図上のノードとして描かれる。
_Avoid_: Node（図の描画要素を指す場合のみ可）, Module, Service

**ADR**:
Workspace 内の Markdown ファイルとして書かれた設計判断の記録。Archadia が「Why」として表示する対象。
_Avoid_: Decision（AEL のエンティティと混同するため）, 設計書

**AEL Decision**:
AEL Spec 内の Decision エンティティ。ADR とは別物であり、ADR として画面に表示しない。
_Avoid_: ADR

**AEL Status**:
Workspace の作業ツリーに対してアプリが `ael check` を実行した結果（違反の有無と件数）。CI での検査結果とは別物。
_Avoid_: Spec Status, Lint 結果

**Flow**:
AEL Spec で定義された、Component をまたぐ処理の流れ。Data Flow モードで描かれる。
_Avoid_: データフロー定義, dataflow.json

### リンク

**Component Link**:
ADR の frontmatter の `components:` に書かれた、ADR と Component の明示的な結び付き。
_Avoid_: 関連 ADR（推測を含意するため）

**Impacted Component**:
PR の変更ファイルのいずれかが、その Component の所有グロブに一致している Component。
_Avoid_: 影響ノード, Affected Component

**Unmapped File**:
PR の変更ファイルのうち、どの Component の所有グロブにも一致しないもの。
_Avoid_: 未分類ファイル, Orphan

**Closing Reference**:
GitHub 上で PR が Issue を閉じるものとして関連付けられた結び付き。PR と Issue のリンクはこれだけを使う。
_Avoid_: 関連 Issue, Mention

### 画面

**Spatial Canvas**:
アーキテクチャ図を全面に置き、パン・ズームで操作する無限キャンバス型のビュー。
_Avoid_: マップ, ホワイトボード

**Split-Pane IDE**:
上段に図、下段に詳細ビューアを置き、比率を変えられる分割ペイン型のビュー。
_Avoid_: IDE モード, エディタ

**Architecture モード**:
図に Component と、それらの間の利用関係（`uses`）を描く表示モード。
_Avoid_: 構成図タブ

**Data Flow モード**:
図に Flow のステップの並びを描く表示モード。
_Avoid_: データフロータブ

**PR Impact Overlay**:
選択した PR の変更ファイルが影響する Component とエッジを、図の上で強調表示する重ね合わせ表示。
_Avoid_: ハイライト, 影響表示
