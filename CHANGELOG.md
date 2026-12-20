# Changelog

## [1.0.2](https://github.com/ynxnty/Archadia/compare/v1.0.1...v1.0.2) (2026-12-20)


### Bug Fixes

* **canvas:** nest parent components and render ELK edge routes ([4e459a1](https://github.com/ynxnty/Archadia/commit/4e459a1106c51f62f93370f54506f3b7284217c5))
* **canvas:** prevent accidental node drags and limit group hit areas ([020b1df](https://github.com/ynxnty/Archadia/commit/020b1dfc92e57f3ca45c37af052a817965f1403f))
* **canvas:** 入れ子 Component の枠描画と ELK 経路のエッジ描画 ([bcd7bb7](https://github.com/ynxnty/Archadia/commit/bcd7bb753e0b913b691f979d7826f2b3c3c6f963))
* **canvas:** 意図しないノードのドラッグを防ぎ、親ノードの掴める範囲を限定 ([945c1bd](https://github.com/ynxnty/Archadia/commit/945c1bd485beab6e229361648fc58f3b103bcd8a))

## [1.0.1](https://github.com/ynxnty/Archadia/compare/v1.0.0...v1.0.1) (2026-12-19)


### Bug Fixes

* **home:** remove emblem frame and ASCII label ([443c3b9](https://github.com/ynxnty/Archadia/commit/443c3b962572e6e626dc7ff2d5b75db6f2397ef0))
* **home:** remove emblem frame and ASCII label ([4cb3925](https://github.com/ynxnty/Archadia/commit/4cb39255448a3014ff79c9ee1b94fbea2f7f0485))

## [1.0.0](https://github.com/ynxnty/Archadia/compare/v0.1.0...v1.0.0) (2026-12-19)


### Features

* add oRPC and Zod IPC foundation ([c08ab20](https://github.com/ynxnty/Archadia/commit/c08ab20f78fdd32abb383453934851f1b110abd6))
* add oRPC and Zod IPC foundation ([95a4152](https://github.com/ynxnty/Archadia/commit/95a415287b0c334435e79a48b7a1b4d85ae12de1))
* add SQLite, Drizzle, and startup migrations ([a506316](https://github.com/ynxnty/Archadia/commit/a506316fbe69e5ec561208eea71588baadf5cf76))
* **adr:** ADR drawer, detail modal, and directory override UI ([06f560c](https://github.com/ynxnty/Archadia/commit/06f560c5a17a97a7b87b440caa6d5c99c26be5a7))
* **adr:** Component Link between ADRs and AEL components ([9340094](https://github.com/ynxnty/Archadia/commit/934009451ecaebf6363c00cbb74b6bedb0268a8c))
* **adr:** detect, parse, and serve ADR list and detail ([643bd06](https://github.com/ynxnty/Archadia/commit/643bd06eb703b77adef714904c65c8f6639f3e5d))
* **adr:** link ADR details and Inspector to Components ([16294ac](https://github.com/ynxnty/Archadia/commit/16294ac95392f503bbca92d86d670491cdf9d18d))
* **adr:** link ADRs and components with warnings for unknown ids ([d504bb3](https://github.com/ynxnty/Archadia/commit/d504bb36a2d223f74a133ac23e1b4b3e3e0b6095))
* **adr:** parse ADR Mermaid sequence diagrams ([95cf043](https://github.com/ynxnty/Archadia/commit/95cf0432bcb32eb5da2498c48814ab514a49fc62))
* **adr:** parse Mermaid sequence diagrams per ADR block ([61e527b](https://github.com/ynxnty/Archadia/commit/61e527ba71c2b350d592fe428db4fd568e83d6b5))
* **adr:** render ADR drawer, detail modal, and directory settings ([43e2d38](https://github.com/ynxnty/Archadia/commit/43e2d381867fd8d35dc9d4daecc1a9ddc071b691))
* **adr:** render sequence diagrams and Mermaid fallback ([e5727e3](https://github.com/ynxnty/Archadia/commit/e5727e3e6a0fdacc31e735b06a68d3668d0f0433))
* **adr:** render sequence diagrams and Mermaid fallback ([e7f420d](https://github.com/ynxnty/Archadia/commit/e7f420de9863c3683f86985d3d4076a214feb72d))
* **adr:** show Component Links in ADR details and Inspector ([a576861](https://github.com/ynxnty/Archadia/commit/a576861ac52aad0ea4dfe3eeb564fa99fb238489))
* **ael:** bundle pinned ael CLI and add runner ([1f68705](https://github.com/ynxnty/Archadia/commit/1f68705b81137f88d8349332d889916445f45ac0))
* **ael:** bundle pinned ael CLI and add runner ([71b9e2a](https://github.com/ynxnty/Archadia/commit/71b9e2ad7b5a25f00d37c21fffbd1430950871d7))
* **ael:** define cross-component flows and their operations ([640566e](https://github.com/ynxnty/Archadia/commit/640566e851a9039aedfe8c17ffb335af14a952cc))
* **ael:** define cross-component flows and their operations ([6eb1627](https://github.com/ynxnty/Archadia/commit/6eb1627432ce40632a8161844f65e6b2e3059a00))
* **ael:** load and persist AEL spec snapshots ([c64a99a](https://github.com/ynxnty/Archadia/commit/c64a99a8335c591959d104d19908ab4faec86125))
* **ael:** load and persist AEL spec snapshots ([b016fa0](https://github.com/ynxnty/Archadia/commit/b016fa0938c366e4bac531b76da5d74e5ef5eb2f))
* **ael:** persist and expose workspace AEL status ([d9a6aab](https://github.com/ynxnty/Archadia/commit/d9a6aab8b79007f7ccde6eb7c1546bc18533b287))
* **ael:** persist and expose workspace AEL status ([3e1b5e2](https://github.com/ynxnty/Archadia/commit/3e1b5e24943f2df4456b1cb033816e0b56f2baf3))
* **auth:** add GitHub authentication UI ([0df038e](https://github.com/ynxnty/Archadia/commit/0df038e1a1f5c69feda2ee3c259bd46ad0de4833))
* **auth:** add GitHub authentication UI and unauthenticated guidance ([2980cd9](https://github.com/ynxnty/Archadia/commit/2980cd97f884793f47c4df4c49004b3866226d89))
* **auth:** add GitHub authentication with PAT and gh CLI ([56da92f](https://github.com/ynxnty/Archadia/commit/56da92f3875779bd77f0adeff5b2cb6d8991076f))
* **github:** add ETag-based Issue/PR sync and cached queries ([83f4a40](https://github.com/ynxnty/Archadia/commit/83f4a40d51d73805c3df878c77e8485c3271409d))
* **github:** add PR and issue drawers with refresh, offline state, and home PR count ([235851a](https://github.com/ynxnty/Archadia/commit/235851a80aaceb1621d37627775009d64cfb6c09))
* **github:** fetch PR files, issue details, and safe external links ([89e04e9](https://github.com/ynxnty/Archadia/commit/89e04e929b0440eddd3a38ab8c634e03b4327693))
* **github:** PR and Issue drawers with sync refresh ([e0f697c](https://github.com/ynxnty/Archadia/commit/e0f697ca3daf310680a41e9ba1309118f02549f4))
* **github:** sync Issues/PRs with ETag and rate limits ([738050a](https://github.com/ynxnty/Archadia/commit/738050ab0bc873570794ecf39e900214532a4bf5))
* **graph:** compute and cache deterministic architecture layout ([d4851bb](https://github.com/ynxnty/Archadia/commit/d4851bbdd4f05f3b611bfb2a4b1f5062f4214aa0))
* **graph:** compute dataflow layout from AEL flows ([080340f](https://github.com/ynxnty/Archadia/commit/080340ff97811e56eec679512e27a5d6510d6ec9))
* **graph:** compute dataflow layout from AEL flows ([27c6274](https://github.com/ynxnty/Archadia/commit/27c627475c27c0bf04de89ee5a47ca33a2b21c52))
* **graph:** deterministic architecture layout with ELK cache ([f0d7ca1](https://github.com/ynxnty/Archadia/commit/f0d7ca19fc4c974ac425a930568a8a75dfe749e8))
* **graph:** persist dragged node positions and overlay them on layout ([010171b](https://github.com/ynxnty/Archadia/commit/010171baf838fd00007229c9e2cbe43bc925f32d))
* **graph:** persist dragged node positions and overlay them on layout ([7c5579f](https://github.com/ynxnty/Archadia/commit/7c5579fa04ebe0fcade1a50708c25f9256a5fd58))
* **impact:** evaluate PR changed files against AEL ownership globs ([591477d](https://github.com/ynxnty/Archadia/commit/591477da026f49d77a33f1d10628de540fbae0be))
* **impact:** PR impact evaluation with picomatch and ignore globs ([af92362](https://github.com/ynxnty/Archadia/commit/af9236287424413464583709bb727d0f0c17b4da))
* implement empty home screen with hero and version popover ([99150fc](https://github.com/ynxnty/Archadia/commit/99150fc3ffcf661f73b813019eabeee05fef3de1))
* implement empty home screen with hero and version popover ([47fb345](https://github.com/ynxnty/Archadia/commit/47fb345eca496cc160718f2bf752e30b0823015e))
* **links:** resolve deterministic PR, Issue, and ADR links ([9935bd9](https://github.com/ynxnty/Archadia/commit/9935bd93375805d81688aa03b951e9f1816571b8))
* **links:** resolve deterministic PR, Issue, and ADR links ([c6be7a1](https://github.com/ynxnty/Archadia/commit/c6be7a1ae8361a49e01fd1e2e178defafd1cfaf9))
* port shared UI components and theme ([3b8a3fe](https://github.com/ynxnty/Archadia/commit/3b8a3fedf812984769454040fad278e235d54c59))
* port shared UI components and theme ([758d25f](https://github.com/ynxnty/Archadia/commit/758d25f43c15f53de1e2aad549dca7c481e6ba44))
* **search:** add offline FTS5 search across components, ADRs, PRs, and issues ([8ba97bd](https://github.com/ynxnty/Archadia/commit/8ba97bd2bc50cc5a0e1c03c2ce743d8abf6d5ea6))
* **search:** offline FTS5 search for command palette ([40ada3a](https://github.com/ynxnty/Archadia/commit/40ada3a38db2f7775ff9b905f73614070051cb1c))
* **ui:** ⌘K command palette ([604e206](https://github.com/ynxnty/Archadia/commit/604e2066f72a7fadbc6687c9c52102243660134f))
* **ui:** add Cmd+K command palette ([f96ff18](https://github.com/ynxnty/Archadia/commit/f96ff180cce94665a784df6f382700002fa2b719))
* **ui:** add component inspector to spatial canvas ([7a78614](https://github.com/ynxnty/Archadia/commit/7a786145101898bc243c0253234e9eafb3335ce8))
* **ui:** add component inspector to spatial canvas ([1fbbd5d](https://github.com/ynxnty/Archadia/commit/1fbbd5de7935ab357579370478ccf01f0ab0cd4a))
* **ui:** add Data Flow mode switch and empty state ([eeffc11](https://github.com/ynxnty/Archadia/commit/eeffc1118ae03750947906ecff83fbb366ab7bd9))
* **ui:** add Data Flow mode switch and empty state ([8a0baa2](https://github.com/ynxnty/Archadia/commit/8a0baa2562c430a28c36d4f99b18426bbf830f73))
* **ui:** add PR and Issue detail modals with GitHub deep links ([99b2601](https://github.com/ynxnty/Archadia/commit/99b26015548716b8ca3d83fa296d2bf05c90a59b))
* **ui:** add PR and Issue detail modals with GitHub deep links ([37155ad](https://github.com/ynxnty/Archadia/commit/37155add4c229f566791fc9ab7114c025715719d))
* **ui:** add PR Impact Overlay ([66118b1](https://github.com/ynxnty/Archadia/commit/66118b1a5a129c13d148101340bde8a7e6174ed0))
* **ui:** add PR Impact Overlay to diagrams and Inspector ([23fdc92](https://github.com/ynxnty/Archadia/commit/23fdc9288ee7f2304f65dd092edd9e9c7fc3d0de))
* **ui:** build split-pane IDE workbench ([05e86a0](https://github.com/ynxnty/Archadia/commit/05e86a071a841225785448179dca1aec97051a3b))
* **ui:** Closing Reference and PR/Issue/ADR link navigation ([81d12a6](https://github.com/ynxnty/Archadia/commit/81d12a60a7cdf762448c9bf64562813a6e4f6048))
* **ui:** render architecture canvas with React Flow ([04fb9e3](https://github.com/ynxnty/Archadia/commit/04fb9e319407b843c8a87a9f5ba1437c5e0216a6))
* **ui:** render architecture canvas with React Flow ([72b429a](https://github.com/ynxnty/Archadia/commit/72b429a6c6afe0f4755fe424f4928f9a416eaa3a))
* **ui:** show AEL Status on workspace list and header ([44d4c93](https://github.com/ynxnty/Archadia/commit/44d4c93284e062c8571fa55278196bc25ec391e7))
* **ui:** show AEL Status on workspace list and header ([aac582d](https://github.com/ynxnty/Archadia/commit/aac582dab33400c5015dc956e7017021555bace1))
* **ui:** show and navigate PR, Issue, and ADR links ([4b341ed](https://github.com/ynxnty/Archadia/commit/4b341ed95f2d530bad727204b5ae10917f7d9936))
* **ui:** show PR impact in pull request detail ([06c076b](https://github.com/ynxnty/Archadia/commit/06c076bd5c7b79f9b484b686a4e7da270dd8e1db))
* **ui:** show PR impact in pull request detail ([58c53f9](https://github.com/ynxnty/Archadia/commit/58c53f9d6cbf6aa5e133ecf1b59d4b5f7697b934))
* **ui:** Split-Pane IDE workbench ([338ae1c](https://github.com/ynxnty/Archadia/commit/338ae1c84554ac4f9e3df5a3ad240b374ba38c53))
* **updates:** check GitHub Releases on startup and every 24 hours ([f195a02](https://github.com/ynxnty/Archadia/commit/f195a02a850747f6918b165bdae5f065f856b1d1))
* **update:** show release link for available updates ([cdf39c7](https://github.com/ynxnty/Archadia/commit/cdf39c7b359db3bea52c1446cda87dae66efbc12))
* **update:** show release link for available updates ([eccba68](https://github.com/ynxnty/Archadia/commit/eccba687db49864bc5d76196c03a38bf8255a9ba))
* **workspace:** add cockpit header, view switch, and watch invalidation ([f0fb58f](https://github.com/ynxnty/Archadia/commit/f0fb58f5378f07824118b6a0c2ae76e76cb6041a))
* **workspace:** add file watch stream and read-only git wrapper ([9668a60](https://github.com/ynxnty/Archadia/commit/9668a60bd401ef5c936dfc221aed893d0f67296f))
* **workspace:** add watcher stream and read-only git wrapper ([7c32fd0](https://github.com/ynxnty/Archadia/commit/7c32fd0f4664999fd67862fb6f28a940e8dec89d))
* **workspace:** add workspace registration and management UI ([603a710](https://github.com/ynxnty/Archadia/commit/603a7108914d7aa1be7b889fda222d326011caf8))
* **workspace:** add workspace registration and management UI ([272ad30](https://github.com/ynxnty/Archadia/commit/272ad30b7a32555a6cb206a0a9814d62ba501975))
* **workspace:** register, list, and remove workspaces ([12462ec](https://github.com/ynxnty/Archadia/commit/12462ecac2d13f7360c6e132080ed47868a32a2a))


### Bug Fixes

* **ci:** avoid native rebuilds on Windows E2E ([86ed268](https://github.com/ynxnty/Archadia/commit/86ed2686d64e0a01983aea67c757f9b860aa8fdb))
* **ci:** avoid native rebuilds on Windows E2E ([6a879fd](https://github.com/ynxnty/Archadia/commit/6a879fdaf923051456b611d9616a4acdf554c26a))
* **home:** remove nested main landmark ([d87a90d](https://github.com/ynxnty/Archadia/commit/d87a90d84bc0e90fd84f326ad45867bca7acfcfc))
* sync package-lock with npm 10 peer resolution ([91395b2](https://github.com/ynxnty/Archadia/commit/91395b293e0320f7fd43c12a41c5732a186e558d))
* **ui:** keep Data Flow empty state actions above the dock ([a48e688](https://github.com/ynxnty/Archadia/commit/a48e688d5f28be1013bd6ad82787fd46f773ee4a))
* **ui:** keep Data Flow empty state actions above the dock on short windows ([279b678](https://github.com/ynxnty/Archadia/commit/279b6788249053c769baca3aa5f0b5d13a950132))


### Tests

* **e2e:** complete the 3OS core journeys and release notes checks ([8153eca](https://github.com/ynxnty/Archadia/commit/8153ecaeae33b436d1cc29229ca258e961f5d22b))
