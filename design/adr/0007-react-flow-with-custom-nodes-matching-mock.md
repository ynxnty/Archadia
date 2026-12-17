---
status: accepted
date: 2026-12-17
---

# 図の描画基盤に React Flow（`@xyflow/react`）を使い、ノードとエッジはモックの見た目に合わせてカスタム実装する

## Context

Archadia の中心的な画面は、Component とその関係を描いたインタラクティブな図である。図は 2 つのビュー（Spatial Canvas と Split-Pane IDE の上段）に置かれ、次の操作が必要になる。

- パンとズーム、全体表示（Fit）、ズーム率の表示
- ノードのドラッグと、その位置の保存・リセット（ADR-0002）
- ノードの選択と、Inspector・詳細ビューアとの連動
- PR Impact Overlay による、ノードとエッジの強調表示とアニメーション
- Architecture モードと Data Flow モードの切り替え

仕様書 v1.1 は、図の描画に `@xyflow/react`（React Flow）などを使うとしていた。一方デザインモックは、これらを自前で実装している。モックには、自前の `InfiniteCanvas`（パン・ズーム）、直角に曲がるエッジの経路を計算する `orthogonal-path`、ノードカード `ArchNodeCard`、エッジ上の粒子アニメーションがある。コンポーネントカタログでは、これらが FSD のレイヤー（`shared/ui/infinite-canvas`、`shared/lib/orthogonal-path`、`entities/arch-node`、`widgets/architecture-canvas`）に分けられている。

デザインモックを正とする方針なので、見た目と操作感はモックに合わせる必要がある。ただし、モックの自前実装はデモ用で、次の点が手薄である。

- キーボード操作とスクリーンリーダー対応
- ノード数が増えたときの描画の最適化（画面外のノードを描かない、など）
- タッチパッドのピンチ、慣性スクロール、OS ごとのホイールの差
- 選択、複数選択、ドラッグ中のスナップ

## Considered Options

- **A. React Flow を土台にし、ノード・エッジ・背景をカスタム実装してモックの見た目を再現する**（採用）
- B. モックの自前実装（SVG と `InfiniteCanvas`）を製品レベルまで育てる
- C. Canvas 2D / WebGL で描く（例: PixiJS、Sigma.js）
- D. AEL の `ael inspect --mermaid` の出力を Mermaid.js で描く

## Decision

**図の描画基盤には React Flow（`@xyflow/react`）を使う。ノード、エッジ、背景、コントロールはカスタム実装し、デザインモックの見た目を正として再現する。**

具体的には次の通りとする。

1. **ノード**: React Flow のカスタムノードとして `entities/arch-node` の `ArchNodeCard` を使う。サイズはモックと同じ固定サイズ（幅 250、高さ 124）とし、自動レイアウト（ADR-0008）の入力と一致させる。
2. **エッジ**: React Flow のカスタムエッジとして実装する。経路は自動レイアウトが返した直角の折れ線をそのまま使い、React Flow 標準の経路計算は使わない。ユーザーがノードをドラッグしたときは、モックの `orthogonal-path` と同じ規則で、経路をその場で計算し直す。
3. **PR Impact Overlay**: Impacted Component と強調するエッジ（ADR-0006）を、ノードとエッジのデータとして渡し、カスタムノード・エッジの側で強調表示とアニメーションを描く。モーションを切る設定（モックのアニメーションの切り替え）と、OS の「視差効果を減らす」設定の両方に従う。
4. **パン・ズーム**: React Flow のビューポート機能を使い、モックのズームボタン・全体表示・位置のリセットの UI からそれを操作する。Spatial Canvas と Split-Pane IDE は、それぞれ独立したビューポートを持つ（モックの `spatialCam` / `ideCam` に相当）。
5. **状態の持ち方**: ビューポートと選択は Zustand（純粋な UI 状態）に置く。ノードの座標の正は、ローカル DB（自動レイアウトの結果とユーザーのドラッグ位置）に置き、TanStack Query 経由で取得する。ドラッグの確定時に oRPC で保存する。
6. **背景**: モックの `AmbientMeshBackdrop` は、React Flow のキャンバスの背後に置く独立したレイヤーとして実装する。
7. **FSD での位置付け**: React Flow への依存は `widgets/architecture-canvas` とその配下に閉じ込める。`entities/arch-node` の `ArchNodeCard` は React Flow に依存しない純粋な表示コンポーネントとして保ち、カタログやテストで単独で描画できるようにする。

## Consequences

### Positive

- パン・ズーム、ドラッグ、選択、キーボード操作、画面外のノードの描画の省略といった、図の基本機能を自前で保守せずに済む。
- 見た目はカスタムノードとカスタムエッジで自由に作れるので、モックを正とする方針と両立する。
- React Flow は広く使われており、ドキュメントと事例が多い。Playwright での E2E テストでも、DOM としてノードを扱える。
- ノードが DOM 要素なので、ノードカードの中の文字の折り返しや省略、アクセシビリティの属性を、通常の React コンポーネントと同じ方法で扱える。

### Tradeoffs

- モックの `InfiniteCanvas` と `orthogonal-path` の一部は、そのままでは使えない。React Flow の上に乗せ直す作業が必要になる。
- React Flow のビューポートの挙動（ズームの中心、慣性、ホイールの感度）が、モックの自前実装と細かく異なる可能性がある。違いが目立つ場合は、React Flow の設定で合わせる。
- ノードが DOM 要素なので、数千ノード規模では Canvas / WebGL より重い。v1 の想定（1 つの Workspace で数十〜数百の Component）では問題にならないと判断した。
- 依存ライブラリが 1 つ増え、そのメジャーバージョンの更新に追従する必要がある。

### 不採用とした選択肢の理由

- **B（自前実装を育てる）**: 見た目はモックと完全に一致するが、アクセシビリティ、入力デバイスの差、最適化をすべて自前で作り、保守し続けることになる。図の基本機能は差別化の要素ではない。
- **C（Canvas 2D / WebGL）**: 大規模なグラフには強いが、ノードカードの中の文字組み、アイコン、グラデーションといったモックの表現を描き直す必要がある。DOM のアクセシビリティも失う。
- **D（Mermaid.js）**: 静的な図しか描けず、ドラッグ、PR Impact Overlay のアニメーション、Inspector との連動ができない。
