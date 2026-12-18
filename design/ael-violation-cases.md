# AEL ルール違反の回帰テストケース

`.ael/` の AEL Spec が実際に違反を検出することを確かめるため、違反コードや Spec 変更を `test/ael-violations/<ケース名>/violation.patch` として保持し、CI の Stage 1 で `npm run test:ael` を実行する。

各ケースには `expected.json` を置き、検査する道具・期待する終了コード・期待するルール ID を記録する。スクリプト（`scripts/check-ael-violations.mjs`）はケースごとに次を行う。

1. 作業ツリーを一時ディレクトリへ複製し、基準状態を Git にコミットする。
2. `violation.patch` を適用する。
3. `expected.json` の各チェックを実行し、終了コードと診断のルール ID が一致するか確かめる。

違反するコードをリポジトリ本体に置くと通常の `ael check` や `steiger` が失敗するため、パッチとして保存する。

## ケース一覧と検出する道具

| ケース | 内容 | AEL | Steiger | tsc | Biome |
| --- | --- | --- | --- | --- | --- |
| `renderer-imports-main` | Renderer から `src/main/**` を import する | 検出: `arch/forbidden-dep`（終了コード 1） | — | — | — |
| `renderer-imports-worker` | Renderer から `src/worker/**` を import する | 検出: `arch/forbidden-dep`（終了コード 1） | — | — | — |
| `utility-process-imports-renderer` | UtilityProcess から Renderer のコードを import する | 検出: `arch/forbidden-dep`（終了コード 1） | — | — | — |
| `fsd-entities-imports-features` | FSD の下位レイヤー（`entities`）から上位レイヤー（`features`）を import する | 検出しない（同じ `renderer_fsd` Component 内のため。終了コード 0） | 検出: `fsd/forbidden-imports`（終了コード 1） | — | — |
| `broken-anchor-owns-glob` | `impl.Bind` の `owns` グロブ（`src/main/github/**`）がどのファイルにも一致しない | 検出: `bind/broken-anchor`（終了コード 1） | — | — | — |
| `unapproved-spec-edit` | 承認していない `.ael/system.k` の変更 | 検出: `spec/readonly`（終了コード 3） | — | — | — |
| `pinned-signature-change` | `ael pin` で固定した `createWindowConfig` のシグネチャを承認せずに変更する | 検出: `drift/signature-changed`（終了コード 1） | — | — | — |
| `workspace-write-api-import` | Workspace への書き込み用パッケージ（`write-file-atomic`）を import する | 検出: `arch/forbidden-dep`（終了コード 1） | — | — | — |
| `dynamic-import-not-detected` | 実行時に組み立てる非リテラルの動的 import（`await import(\`../../main/app/${moduleName}\`)`） | 検出しない（終了コード 0、期待どおり） | — | — | — |

- FSD のレイヤー方向は AEL の Component 境界（`renderer_fsd`）より内側の規則なので、AEL ではなく Steiger の担当とする。`expected.json` で AEL が検出せず（終了コード 0）、Steiger が `fsd/forbidden-imports` で失敗することを両方確かめる。
- `broken-anchor-owns-glob` は Spec を変更せずに `owns` グロブを空にするため、`src/main/github/` 配下のファイルを削除するパッチにしている。Spec を変更すると `spec/readonly`（終了コード 3）も同時に発生してしまうため。
- `pinned-signature-change` の対象は、`impl.Bind(ref.component("main_process")) { code = [impl.symbol("createWindowConfig", ...)] }` として `.ael/ael.pins` に固定している。
- `workspace-write-api-import` は、`impl.Bind(ref.component("workspace_write_api")) { packages = ["write-file-atomic"] }` により AEL の `forbids` で検査できる。Node の `node:fs` は読み取りと書き込みが同じ import 指定子に同居し、既存の読み取りコードと区別できないため、書き込み専用のパッケージを代表として使う。`node:fs/promises` などの関数呼び出しレベルの書き込みは AEL の import グラフでは判定できない（ADR-0002 の Invariant と E2E で補う）。
- 動的 import は AEL 0.3.0 の公式な制限の対象。ただし文字列リテラルの `import("../../main/app/csp")` は検出されるため、検出されないのは実行時に指定子を組み立てる非リテラルの動的 import とする。期待する終了コードを 0 と書いておくことで、AEL の版を上げて検出できるようになった場合（または検出できなくなった場合）にこのテストが失敗して気付ける。

### 道具の役割分担

| 道具 | 担当 |
| --- | --- |
| AEL | Component 間の禁止依存（`forbids`、外部パッケージの `packages`）、`impl.Bind.owns` の壊れたアンカー、`.ael/` の未承認変更、固定したシグネチャのドリフト |
| Steiger | Renderer 内の FSD レイヤー方向・スライスの公開 API などの FSD ルール |
| tsc | TypeScript の型エラーや存在しない export の参照 |
| Biome | フォーマット・リント |
