---
status: accepted
date: 2026-12-17
---

# アーキテクチャの唯一のデータソースを AEL Spec とし、同梱した `ael` CLI の JSON 出力経由で読む

## Context

Archadia のコア価値は、PR の変更ファイル・ADR・アーキテクチャ図を**決定論的に**相互リンクすることにある。そのためには「どのファイルがどの Component に属するか」を、推測なしに機械的に解決できるデータソースが必要になる。

仕様書 v1.1 では、図のデータソースとして次の 3 つを並列に挙げていた。

1. `.ael/` の仕様定義
2. Archify 互換 JSON
3. 単体の Mermaid ファイル

しかしデザインモックが扱っているのは `.ael/` だけであり、残る 2 つにはファイルパスと Component の対応付けという概念がない。複数のソースを並べると、Component ID の名前空間とパス対応の解決規則がソースごとに必要になり、コア機能である相互リンクの意味が曖昧になる。

また、AEL（ael.sh, Apache-2.0）の実体を調べたところ、モックと仕様書が想定していた形式とは大きく異なっていた（2026-12-17 時点、AEL 0.3.0）。

| モック / 仕様書の想定 | 実際の AEL |
|---|---|
| `.ael/architecture.ael`、`dataflow.json` | KCL ファイル（`.ael/system.k`、`.ael/<subsystem>/*.k`）、`kcl.mod`、`ael.pins` |
| Component が `pathGlob` を持つ | Component はパスを持たない。担当パスは別エンティティ `impl.Bind(ref.component(..)) { owns = [impl.glob(..)] }` で宣言する |
| Component が Invariant 文字列を持つ | Invariant は独立したエンティティで、`scope` で Component を参照する |
| エッジに label / protocol がある | `Component.uses`（purpose / via）、`Interface.mechanism`、`Flow.steps` で表す |
| アプリ自身が AST パースする | CLI に機械可読な出力がある（`ael map --json`、`ael inspect --all --json`、`ael check --json`、`ael dev json-schema`） |

KCL は評価が必要な設定言語で、スキーマ継承・拡張（`.ael/ext/*.k`）・生成スキーマ（`.ael/.gen/`）を持つ。AEL 本体は Rust 製で、crates.io にも npm にも公開ライブラリとしては配布されていない（配布は Homebrew、インストールスクリプト、GitHub Releases、Docker）。さらに AEL は 0.1.0（2026-12-10）から 0.3.0（2026-12-16）までの 1 週間で JSON のフィールド名を変更しており、出力形式はまだ安定していない。

## Considered Options

### データソース

- **A. AEL Spec のみ**（採用）
- B. AEL Spec、Archify 互換 JSON、Mermaid ファイルの 3 つを並列に扱う
- C. Archadia 独自の図定義形式を新たに設計する

### AEL Spec の読み方

- **1. 版を固定した `ael` CLI をアプリに同梱し、その JSON 出力を読む**（採用）
- 2. ユーザーの PATH 上にある `ael` CLI を検出して使う
- 3. KCL パーサーと AEL スキーマの解釈を TypeScript で自前実装する
- 4. AEL の Rust crate を N-API 経由でネイティブモジュールとして組み込む

## Decision

**アーキテクチャ図・データフロー図・PR 影響判定の唯一のデータソースを、Workspace の `.ael/` にある AEL Spec とする。** Archify 互換 JSON と単体の Mermaid ファイルは、図のデータソースとして扱わない（ADR 本文中の Mermaid ブロックの描画は別機能として残す）。

**AEL Spec は、アプリに同梱した版固定の `ael` CLI を子プロセスとして実行し、その JSON 出力を取り込んで読む。**

具体的には次の通りとする。

1. **同梱**: 3OS（macOS arm64/x64、Linux x64、Windows x64）向けの `ael` バイナリを、electron-builder の `extraResources` に含める。版はリポジトリで 1 箇所に固定し、ビルド時にチェックサムを検証して取得する。
2. **実行場所**: CLI の実行と出力のパースは UtilityProcess で行い、Main プロセスと Renderer をブロックしない。
3. **使うコマンド**: Component・ownership・forbids の取得には `ael map --json` を使う。Invariant・Interface・Flow など全エンティティの取得には `ael inspect --all --json` を使う。どちらも仕様だけを読み、コードの索引は作らない。
4. **契約**: 固定した版の `ael dev json-schema --all` の出力を、リポジトリに保存する。そこから Zod スキーマを用意し、CLI の出力は必ずプロセス境界で検証してから使う。検証に失敗した場合は、図を部分的に描かずに Workspace 単位のエラー状態として表示する。
5. **再読み込み**: `@parcel/watcher` で `.ael/**` の変更（`.ael/.gen/` を除く）と `.git/HEAD` の変更を検知し、デバウンスしたうえで再実行する。
6. **パス対応の解決**: PR の変更ファイルと Component の対応は、CLI 出力に含まれる `impl.Bind` の `owns` グロブを、Archadia 側で picomatch により評価して解決する。グロブの意味（`*` は 1 セグメント、`**` は任意の深さ、リポジトリルートからの相対パス、区切りは `/`）は AEL の定義に合わせる。
7. **版の更新**: 同梱する AEL の版を上げるときは、Issue を立て、JSON Schema の差分と Zod スキーマの更新を同じ PR で行う。

```mermaid
sequenceDiagram
    participant W as Watcher (@parcel/watcher)
    participant U as UtilityProcess
    participant A as ael CLI (同梱・版固定)
    participant D as SQLite
    participant R as Renderer
    W->>U: .ael/** 変更 (デバウンス後)
    U->>A: ael map --json / ael inspect --all --json
    A-->>U: JSON (stdout)
    U->>U: Zod で検証
    alt 検証成功
        U->>D: Component / Bind / Flow のスナップショットを保存
        U-->>R: invalidateQueries(graph)
    else 検証失敗・非ゼロ終了
        U-->>R: Workspace をエラー状態にする
    end
```

## Consequences

### Positive

- 相互リンクのすべて（PR → Component、ADR → Component、図）が 1 つの名前空間（AEL の entity id）にそろい、判定規則が 1 通りで済む。
- KCL の評価や AEL スキーマの拡張機構を再実装する必要がなく、AEL 本体と同じ解釈で仕様を読める。
- アプリと CLI の版の組み合わせが固定されるので、ユーザー環境の差による表示の違いが起きない。JSON 形式の破壊的変更も、版を上げる PR の中だけで扱える。
- ユーザーは AEL を別途インストールしなくてよい。
- CI の `ael check` とアプリが同じ AEL を使うので、「CI では通るがアプリでは壊れる」といった解釈のずれが起きにくい。

### Tradeoffs

- 配布物のサイズが、`ael` バイナリ（3OS 分のうち 1 つ）の分だけ増える。
- 子プロセスの起動コストがかかる。大きな `.ael/` では、ファイル保存から図に反映されるまでの遅延が、プロセス内でパースする場合より大きくなる。
- AEL は 0.x で出力形式がまだ変わるため、版を上げる作業が定期的に発生する。逆に、版を上げないとユーザーのリポジトリが新しい AEL の構文を使ったときに読めなくなる。この場合は「サポート外の AEL バージョン」として明示的にエラー表示する。
- Windows では未署名バイナリを子プロセスとして起動するため、SmartScreen やウイルス対策ソフトの影響を受ける可能性がある。3OS の E2E テストで確認する。
- `.ael/` を持たないリポジトリでは、アーキテクチャ図と PR 影響判定が使えない。この場合、Issue/PR と ADR の閲覧だけを提供し、図の領域には AEL の導入を案内する空状態を表示する。
- Archify や Mermaid で図を管理しているチームは、そのまま取り込むことができない。

### 不採用とした選択肢の理由

- **B（3 ソース並列）**: Archify JSON と Mermaid にはファイルの所有関係がなく、PR 影響判定に使えない。表示専用のソースを足すと、同じ「Component」でも相互リンクできるものとできないものが混在する。
- **C（独自形式）**: AEL が既に Component・所有グロブ・Flow・Invariant を備えている。独自形式を作ると、利用者に 2 つの仕様を保守させることになる。
- **2（PATH 上の CLI）**: 版を固定できず、JSON 形式の違いがユーザー環境ごとの不具合になる。インストールも導入の障壁になる。
- **3（自前実装）**: KCL の評価器と AEL スキーマ（13 種のエンティティ、拡張、生成スキーマ）の再実装になり、AEL 本体の変更を追い続けることになる。AEL の解釈とずれる危険も大きい。
- **4（N-API 組み込み）**: AEL は公開ライブラリとして配布されておらず、内部 API に依存することになる。3OS 向けのネイティブビルドの負担も、CLI の同梱より大きい。
